import {logColorful} from '../../../node';
import {applyStateChangeToDirMeta, getAssetStateChange} from '../raw-data';
import {
  dirAssetTreeToList,
  getAssetsPartailInfoListOfDir,
  getDirAssetFullInfoTree,
} from '../raw-data/dir-assets';
import {
  AssetFolder,
  Asset,
  createDuplicateFile,
  createNewFile,
  createNewFiles,
  DATA_DIR,
  deleteFile,
  getDefaultSequelize,
  removeDataDir,
  syncAssetsTables,
  syncUpExistingFiles,
  updateFile,
} from './service';
import {applyStateChangeToDb} from '../raw-data/compare/db';
import {getRandomBase64String} from '../../service/external';

export async function generateDirMetaAndUpdateFile() {
  const sequelize = await getDefaultSequelize();
  removeDataDir();
  const existingFiles = syncUpExistingFiles();
  //a10, a20, a30, a40
  createNewFiles('a', 4);
  // a11
  await createDuplicateFile('a', 10);
  // b10, b20
  createNewFiles('b', 2);
  const meta = await getDirAssetFullInfoTree(DATA_DIR);
  const assetInfoList = dirAssetTreeToList(meta);
  await syncAssetsTables({force: true});
  const folder = await AssetFolder.create({dirname: DATA_DIR});
  await Asset.bulkCreate(assetInfoList.map(it => ({...it, folderId: folder.id})));
  // create a40
  const {relativePath: fileCreated} = createNewFile('a');
  // modify a20
  const {relativePath: fileUpdated} = updateFile('a', 20);
  // delete a40
  const {relativePath: fileADeleted} = deleteFile('a', 40);
  // delete b10
  const {relativePath: fileDeleted} = deleteFile('b', 10);
  // moved
  deleteFile('a', 30);
  createNewFile('b', 30);
  await sequelize.close();
}

export async function getAndApplyDirAssetStateChange() {
  const sequelize = await getDefaultSequelize();
  const assetsInfoListOfDir = await getAssetsPartailInfoListOfDir(DATA_DIR);

  const assetInfoInDb = await Asset.findAll({raw: true});
  const stateChange = await getAssetStateChange(assetInfoInDb, assetsInfoListOfDir, {rootDir: DATA_DIR});
  logColorful({}, stateChange);
  await applyStateChangeToDb(stateChange, {
    Asset: Asset,
    folder: await AssetFolder.findOne({where: {dirname: DATA_DIR}}),
  });

  {
    const assetInfoInDb = await Asset.findAll({raw: true});
    const stateChange = await getAssetStateChange(assetInfoInDb, assetsInfoListOfDir, {rootDir: DATA_DIR});
    logColorful({}, stateChange);
  }
  await sequelize.close();
}

export async function updateAssets() {
  // getRandomBase64String(10)
  createNewFile('a', 40,);
}
