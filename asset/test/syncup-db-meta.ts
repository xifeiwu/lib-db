import {Sequelize, SyncOptions} from 'sequelize';
import {logColorful} from '../../../node';
import {AssetParanoid} from '../models';
import {applyStateChangeToDirMeta, getAssetStateChange, getAssetStateChangeByDirMeta} from '../raw-data';
import {
  dirAssetTreeToList,
  getAssetsPartailInfoListOfDir,
  getDirAssetFullInfoTree,
  saveDirAssetTree,
} from '../raw-data/dir-assets';
import {
  createDuplicateFile,
  createNewFile,
  createNewFiles,
  DATA_DIR,
  deleteFile,
  removeDataDir,
  syncUpExistingFiles,
  updateFile,
} from './service';
import {getInstanceByShortCut} from '../../service';
import {applyStateChangeToDb} from '../raw-data/compare/db';

const models = [AssetParanoid];
async function syncAssetsTables(options?: SyncOptions) {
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

export async function generateDirMetaAndUpdateFile() {
  const sequelize = await getDefaultSequelize();
  removeDataDir();
  const existingFiles = syncUpExistingFiles();
  createNewFiles('a', 3);
  await createDuplicateFile('a', 10);
  createNewFiles('b', 2);
  const meta = await getDirAssetFullInfoTree(DATA_DIR);
  const assetInfoList = dirAssetTreeToList(meta);
  await syncAssetsTables({force: true});
  await AssetParanoid.bulkCreate(assetInfoList);
  // new
  const {relativePath: fileCreated} = createNewFile('a');
  // modified
  const {relativePath: fileUpdated} = updateFile('a', 20);
  // deleted
  const {relativePath: fileDeleted} = deleteFile('b', 10);
  // moved
  deleteFile('a', 30);
  createNewFile('b', 30);
  await sequelize.close();
}

export async function getAndApplyDirAssetStateChange() {
  const sequelize = await getDefaultSequelize();
  const assetsInfoList1 = await AssetParanoid.findAll({raw: true});
  // const {meta, stateChange} = await getDirAssetStateChange(DATA_DIR);
  const assetsInfoList2 = await getAssetsPartailInfoListOfDir(DATA_DIR);
  const stateChange = await getAssetStateChange(assetsInfoList1, assetsInfoList2, {rootDir: DATA_DIR});
  logColorful({}, stateChange);
  await applyStateChangeToDb(stateChange, AssetParanoid);

  // const newMeta = await applyStateChangeToDirMeta({meta, stateChange});
  // logColorful({}, newMeta);
  // saveDirAssetTree(DATA_DIR, newMeta);
  {
    const assetsInfoList1 = await AssetParanoid.findAll({raw: true});
    const assetsInfoList2 = await getAssetsPartailInfoListOfDir(DATA_DIR);
    const stateChange = await getAssetStateChange(assetsInfoList1, assetsInfoList2, {rootDir: DATA_DIR});
    // const {meta, stateChange: stateChange2} = await getAssetStateChangeByDirMeta(DATA_DIR);
    logColorful({}, stateChange);
  }
}
