import {Sequelize, SyncOptions} from 'sequelize';
import {logColorful} from '../../../node';
import {AssetParanoid} from '../models';
import {applyStateChangeToDirMeta, getAssetStateChange, getDirAssetStateChange} from '../raw-data';
import {
  dirAssetMetaToAssetInfoList,
  getAssetsPartailInfoListOfDir,
  getDirAssetsFullMeta,
  saveDirAssetsMeta,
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
  const meta = await getDirAssetsFullMeta(DATA_DIR);
  const assetInfoList = dirAssetMetaToAssetInfoList(meta);
  await syncAssetsTables();
  await AssetParanoid.bulkCreate(assetInfoList);
  // saveDirAssetsMeta(DATA_DIR, meta);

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
  const assetsInfoList1 = await AssetParanoid.findAll();
  // const {meta, stateChange} = await getDirAssetStateChange(DATA_DIR);
  const assetInfoList2 = await getAssetsPartailInfoListOfDir(DATA_DIR);
  const stateChange = await getAssetStateChange(assetsInfoList1, assetInfoList2, {rootDir: DATA_DIR});
  logColorful({}, stateChange);

  // const newMeta = await applyStateChangeToDirMeta({meta, stateChange});
  logColorful({}, newMeta);
  saveDirAssetsMeta(DATA_DIR, newMeta);
  {
    const {meta, stateChange: stateChange2} = await getDirAssetStateChange(DATA_DIR);
    logColorful({}, stateChange2);
  }
}
