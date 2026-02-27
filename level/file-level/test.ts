import assert from 'assert';
import {generateLevelItemFromDb, insertLevelItem} from '../operation';
import {FileLevel} from './file-level.model';
import {convertFileTreeToLevelItem, isSame} from './operation';
import {Sequelize} from 'sequelize-typescript';
import {getInstanceByShortCutAsync} from '../../service';
import {SyncOptions} from 'sequelize';
import path from 'path';
import {getFileInfoTree, logColorful} from '../../service/external';

const models = [FileLevel];
async function syncLevelTables(options?: SyncOptions) {
  return Promise.all(models.map(it => it.sync(options)));
}
let inst: Sequelize;
async function getDefaultSequelize() {
  if (inst) {
    return inst;
  }
  inst = await getInstanceByShortCutAsync({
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

export async function reInitDbData() {
  const sequelize = await getDefaultSequelize();
  await syncLevelTables({force: true});
  const fileLevel = getFileLevelOfDir();
  const levelItem = convertFileTreeToLevelItem(fileLevel);
  await insertLevelItem(FileLevel, levelItem);
  await sequelize.close();
}

export async function runGenerateLevelByDbData() {
  const sequelize = await getDefaultSequelize();
  const levelInfo = await generateLevelItemFromDb(FileLevel);
  assert(levelInfo.length === 1);
  const fileLevel = getFileLevelOfDir();
  assert(isSame(levelInfo[0], fileLevel));
  await sequelize.close();
}
