import path from 'path';
import {FileInfoTreeItem, getFileInfoTree, logColorful} from '../../service/external';
import {Level as LevelBase} from '../models';
import {assert} from 'console';
import {ModelCtor, Table} from 'sequelize-typescript';
import {Sequelize, SyncOptions} from 'sequelize';
import {getInstanceByShortCut} from '../../service';

@Table({
  tableName: 'file_structure',
  timestamps: true,
  paranoid: true,
})
class FileStructure extends LevelBase<FileStructure> {}
const models = [LevelBase, FileStructure];
async function syncLevelTables(options?: SyncOptions) {
  return Promise.all(models.map(it => it.sync(options)));
}
let inst: Sequelize;
async function getDefaultSequelize() {
  if (inst) {
    return inst;
  }
  inst = await getInstanceByShortCut({
    models,
  });
  return inst;
}

function getFileLevelOfDir() {
  const TAEGET_DIR = path.resolve(process.env.HOME, 'Documents');
  const fileTree = getFileInfoTree(TAEGET_DIR, {
    maxDepth: 3,
    fileFilter({basename}) {
      return !basename.startsWith('.');
    },
    dirFilter({basename}) {
      return !basename.startsWith('.');
    },
  });
  return fileTree;
}

async function insertItem(item: FileInfoTreeItem, Level: ModelCtor<LevelBase>, pid?: number) {
  const {basename, children} = item;
  const tag = await Level.create({name: basename, pid});
  if (!Array.isArray(children)) {
    return tag;
  }
  for (const child of children) {
    const subTag = await insertItem(child, Level, tag.id);
    console.log(subTag.toJSON());
  }
  return tag;
}

export async function reInitData() {
  const sequelize = await getDefaultSequelize();
  await syncLevelTables({force: true});
  const fileLevel = getFileLevelOfDir();
  await insertItem(fileLevel, LevelBase);
  await insertItem(fileLevel, FileStructure);
  await sequelize.close();
}

interface LevelItem {
  id: number;
  pid?: number;
  name: string;
  children?: LevelItem[];
}
function theSame(p1: LevelItem, p2: FileInfoTreeItem) {
  if (p1.name !== p2.basename) {
    throw new Error(`basename not equal: ${p1.name}, ${p2.basename}`);
  }
  const {children: p1child} = p1;
  const {children: p2child} = p2;
  // For some case, p1Child is undefined, but p2Child is empty array
  const checkChild =
    Number(Array.isArray(p1child) && p1child.length > 0) ^
    Number(Array.isArray(p2child) && p2child.length > 0);
  if (checkChild !== 0) {
    throw new Error(`One have child, but another not have`);
  }
  if (!Array.isArray(p1child)) {
    return true;
  }

  if (p1child.length !== p2child.length) {
    throw new Error(`children length not the same`);
  }
  return p1child.every((c1, index) => {
    const c2 = p2child[index];
    return theSame(c1, c2);
  });
}
export async function generateLevelByDbData() {
  const sequelize = await getDefaultSequelize();
  const levelList = await FileStructure.findAll({
    attributes: ['id', 'pid', 'name'],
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
    const {pid} = tagItem;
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

  const fileLevel = getFileLevelOfDir();
  assert(theSame(root, fileLevel));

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
export async function findTreeByName() {
  const sequelize = await getDefaultSequelize();
  // const sequelize = await getCurrentInstance();
  const level = await FileStructure.findOne({
    where: {
      name: 'node',
    },
    include: [
      {
        model: FileStructure,
        as: 'children',
      },
      {
        model: FileStructure,
        as: 'parent',
      },
    ],
  });
  console.log(level.toJSON());
  await sequelize.close();
}
