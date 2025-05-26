import {logColorful} from '../../../node';
import {applyStateChangeToDirMeta, getDirAssetStateChange, syncUpDirAssetsMetaWithContent} from '../raw-data';
import {
  dirAssetMetaToAssetInfoList,
  getAssetInfoByShortId,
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

export async function generateDirMetaAndUpdateFile() {
  removeDataDir();
  const existingFiles = syncUpExistingFiles();
  createNewFiles('a', 3);
  await createDuplicateFile('a', 10);
  createNewFiles('b', 2);
  const meta = await getDirAssetsFullMeta(DATA_DIR);
  saveDirAssetsMeta(DATA_DIR, meta);
  // new
  const {relativePath: fileCreated} = createNewFile('a');
  // modified
  const {relativePath: fileUpdated} = updateFile('a', 20);
  // deleted
  const {relativePath: fileDeleted} = deleteFile('b', 10);
  // moved
  deleteFile('a', 30);
  createNewFile('b', 30);
}

export async function getAndApplyDirAssetStateChange() {
  const {meta, stateChange} = await getDirAssetStateChange(DATA_DIR);
  logColorful({}, stateChange);
  const newMeta = await applyStateChangeToDirMeta({meta, stateChange});
  logColorful({}, newMeta);
  saveDirAssetsMeta(DATA_DIR, newMeta);
  {
    const {meta, stateChange: stateChange2} = await getDirAssetStateChange(DATA_DIR);
    logColorful({}, stateChange2);
  }
}
