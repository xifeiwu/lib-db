import path from 'path';
import {FileInfoTreeItem, getFileInfoTree, logColorful} from '../../service/external';
import {forceSync, getInstance} from '../../service';
import {Tag} from '../tag/tag.model';

async function getCurrentInstance() {
  return await getInstance({models: [Tag]}, {dbSource: 'local_explorer_explore'});
}
async function insertItem(item: FileInfoTreeItem, pid?: number) {
  const {relativePath, children} = item;
  const tag = await Tag.create({name: relativePath, pid});
  if (!Array.isArray(children)) {
    return tag;
  }
  for (const child of children) {
    const subTag = await insertItem(child, tag.id);
    console.log(subTag.toJSON());
  }
  return tag;
}

export async function insertData() {
  const sequelize = await getCurrentInstance();
  await forceSync(sequelize);
  const codeDir = path.resolve(process.env.HOME, 'code');
  const fileTree = getFileInfoTree(codeDir, {
    maxDepth: 2,
    fileFilter({basename}) {
      return !basename.startsWith('.');
    },
  });
  console.log(fileTree);
  await insertItem(fileTree);
  await sequelize.close();
}

interface TagItem {
  id: number;
  pid?: number;
  name: string;
  children?: TagItem[];
}
export async function getTagTree() {
  const sequelize = await getCurrentInstance();
  const tagList = await Tag.findAll();
  const idToItem = tagList.reduce<{[id: number]: TagItem}>((sum, it) => {
    const {id, name, pid} = it;
    return {
      ...sum,
      [it.id]: {id, pid, name},
    };
  }, {});

  let rootTag: TagItem;
  for (const tagItem of Object.values(idToItem)) {
    const {id, pid} = tagItem;
    if (pid === null) {
      if (rootTag !== undefined) {
        throw new Error(`there are multiple root tag: [${rootTag.id}, ${pid}]`);
      }
      rootTag = tagItem;
    } else {
      const parent = idToItem[pid];
      if (!parent) {
        throw new Error(`tag item with parent id ${pid} not exist`);
      }
      if (!Array.isArray(parent.children)) {
        parent.children = [];
      }
      parent.children.push(tagItem);
    }
  }
  logColorful({}, rootTag);
  await sequelize.close();
}

// Related sql command:
/**
SELECT
	`Tag`.*,
	`childTags`.`id` AS `childTags.id`,
	`childTags`.`name` AS `childTags.name`,
	`childTags`.`order` AS `childTags.order`,
	`childTags`.`comment` AS `childTags.comment`,
	`childTags`.`p_id` AS `childTags.pid`,
	`childTags`.`createdAt` AS `childTags.createdAt`,
	`childTags`.`updatedAt` AS `childTags.updatedAt`,
	`parentTag`.`id` AS `parentTag.id`,
	`parentTag`.`name` AS `parentTag.name`,
	`parentTag`.`order` AS `parentTag.order`,
	`parentTag`.`comment` AS `parentTag.comment`,
	`parentTag`.`p_id` AS `parentTag.pid`,
	`parentTag`.`createdAt` AS `parentTag.createdAt`,
	`parentTag`.`updatedAt` AS `parentTag.updatedAt` 
FROM
	(
	SELECT
		`Tag`.`id`,
		`Tag`.`name`,
		`Tag`.`order`,
		`Tag`.`comment`,
		`Tag`.`p_id` AS `pid`,
		`Tag`.`createdAt`,
		`Tag`.`updatedAt` 
	FROM
		`tag` AS `Tag` 
	WHERE
		`Tag`.`name` = 'node' 
		LIMIT 1 
	) AS `Tag`
	LEFT OUTER JOIN `tag` AS `childTags` ON `Tag`.`id` = `childTags`.`p_id`
	LEFT OUTER JOIN `tag` AS `parentTag` ON `Tag`.`pid` = `parentTag`.`id`;
 */
export async function getTreeByName() {
  const sequelize = await getCurrentInstance();
  const tag = await Tag.findOne({
    where: {
      name: 'node',
    },
    include: [
      {
        model: Tag,
        as: 'childTags',
      },
      {
        model: Tag,
        as: 'parentTag',
      },
    ],
  });
  console.log(tag.toJSON());
  await sequelize.close();
}

export async function reCreateTable() {
  const sequelize = await getCurrentInstance();
  await forceSync(sequelize);
  await sequelize.close();
}
