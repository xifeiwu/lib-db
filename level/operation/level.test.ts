import path from 'path';
import {FileInfoTreeItem, getFileInfoTree} from '../../service/external';
import {Level, LevelBase} from '../models';
import {assert} from 'console';
import {HasMany, Table, BelongsTo} from 'sequelize-typescript';
import {Sequelize, SyncOptions} from 'sequelize';
import {getInstanceByShortCut} from '../../service';
import {LevelItemInfoForAdd} from '../types';
import {generateLevelByDbData, insertLevelItem} from '../raw-data';

@Table({
  tableName: 'file_structure',
  timestamps: true,
  paranoid: true,
})
class FileStructure extends LevelBase<FileStructure> {
  @HasMany(() => FileStructure, {
    foreignKey: 'pid',
    onDelete: 'SET NULL',
    onUpdate: 'CASCADE',
  })
  declare children: FileStructure[];
  @BelongsTo(() => FileStructure, {
    foreignKey: 'pid',
  })
  declare parent: FileStructure;
}

const models = [LevelBase, Level, FileStructure];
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

function convertFileTreeToLevelItem(fileItem: FileInfoTreeItem): LevelItemInfoForAdd {
  const {basename: name, children} = fileItem;
  const levelItem: LevelItemInfoForAdd = {name};
  if (Array.isArray(children)) {
    levelItem.children = children.map(convertFileTreeToLevelItem);
  }
  return levelItem;
}

export async function reInitData() {
  const sequelize = await getDefaultSequelize();
  await syncLevelTables({force: true});
  const fileLevel = getFileLevelOfDir();
  const levelItem = convertFileTreeToLevelItem(fileLevel);
  await insertLevelItem(Level, levelItem);
  await insertLevelItem(FileStructure, levelItem);
  await sequelize.close();
}

function theSame(p1: LevelBase, p2: FileInfoTreeItem) {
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

export async function runGenerateLevelByDbData() {
  const sequelize = await getDefaultSequelize();
  const levelInfo = await generateLevelByDbData(FileStructure);
  const levelInfo2 = await generateLevelByDbData(Level);
  assert(levelInfo.length === 1);
  const fileLevel = getFileLevelOfDir();
  assert(theSame(levelInfo[0], fileLevel));
  assert(theSame(levelInfo2[0], fileLevel));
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

/**
 * sqlite is case sensitive
 */
export async function findTreeByName() {
  const sequelize = await getDefaultSequelize();
  const level = await FileStructure.findOne({
    where: {
      name: 'Zoom',
      // name: 'zoom',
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
