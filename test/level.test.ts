import path from 'path';
import {FileInfoTreeItem, getFileInfoTree, logColorful} from '../service/external';
import {forceSync, getInstanceByShortCut} from '../service';
import {Level} from '../models';
import {syncTableLevel} from '../operation';

async function insertItem(item: FileInfoTreeItem, pid?: number) {
  const {relativePath, children} = item;
  const tag = await Level.create({name: relativePath, pid});
  if (!Array.isArray(children)) {
    return tag;
  }
  for (const child of children) {
    const subTag = await insertItem(child, tag.id);
    console.log(subTag.toJSON());
  }
  return tag;
}

export async function reInsertData() {
  const sequelize = await getInstanceByShortCut({models: [Level]});
  // await forceSync(sequelize);
  await syncTableLevel({force: true});
  const codeDir = path.resolve(process.env.HOME, 'code');
  const fileTree = getFileInfoTree(codeDir, {
    maxDepth: 3,
    fileFilter({basename}) {
      return !basename.startsWith('.');
    },
  });
  // console.log(fileTree);
  await insertItem(fileTree);
  await sequelize.close();
}

interface LevelItem {
  id: number;
  pid?: number;
  name: string;
  children?: LevelItem[];
}
export async function getLevelTree() {
  const sequelize = await getInstanceByShortCut({models: [Level]});
  const levelList = await Level.findAll({
    attributes: ['id', 'pid', 'name']
  });
  const idToItem = levelList.reduce<{[id: number]: LevelItem}>((sum, it) => {
    const {id, name, pid} = it;
    return {
      ...sum,
      [it.id]: {id, pid, name},
    };
  }, {});

  let root: LevelItem;
  for (const tagItem of Object.values(idToItem)) {
    const {id, pid} = tagItem;
    if (pid === null) {
      if (root !== undefined) {
        throw new Error(`there are multiple root level: [${root.id}, ${pid}]`);
      }
      root = tagItem;
    } else {
      const parent = idToItem[pid];
      if (!parent) {
        throw new Error(`level item with parent id ${pid} not exist`);
      }
      if (!Array.isArray(parent.children)) {
        parent.children = [];
      }
      parent.children.push(tagItem);
    }
  }
  logColorful({}, root);
  await sequelize.close();
}

// Related sql command:
/**
SELECT
	`Level`.*,
	`children`.`id` AS `children.id`,
	`children`.`name` AS `children.name`,
	`children`.`description` AS `children.description`,
	`children`.`order` AS `children.order`,
	`children`.`pid` AS `children.pid`,
	`children`.`createdAt` AS `children.createdAt`,
	`children`.`updatedAt` AS `children.updatedAt`,
	`parent`.`id` AS `parent.id`,
	`parent`.`name` AS `parent.name`,
	`parent`.`description` AS `parent.description`,
	`parent`.`order` AS `parent.order`,
	`parent`.`pid` AS `parent.pid`,
	`parent`.`createdAt` AS `parent.createdAt`,
	`parent`.`updatedAt` AS `parent.updatedAt` 
FROM
	(
	SELECT
		`Level`.`id`,
		`Level`.`name`,
		`Level`.`description`,
		`Level`.`order`,
		`Level`.`pid`,
		`Level`.`createdAt`,
		`Level`.`updatedAt` 
	FROM
		`level` AS `Level` 
	WHERE
		`Level`.`name` = 'node' 
		LIMIT 1 
	) AS `Level`
	LEFT OUTER JOIN `level` AS `children` ON `Level`.`id` = `children`.`pid`
	LEFT OUTER JOIN `level` AS `parent` ON `Level`.`pid` = `parent`.`id`;
 */
export async function getTreeByName() {
  const sequelize = await getInstanceByShortCut({models: [Level]});
  // const sequelize = await getCurrentInstance();
  const level = await Level.findOne({
    where: {
      name: 'node',
    },
    include: [
      {
        model: Level,
        as: 'children',
      },
      {
        model: Level,
        as: 'parent',
      },
    ],
  });
  console.log(level.toJSON());
  await sequelize.close();
}
