import {logColorful} from '../../../node';
import {applyStateChangeToDirMeta, getAssetStateChangeByDirMeta} from '../raw-data';
import {getAssetFullInfoTreeOfDir, saveDirAssetTree} from '../raw-data/dir-assets';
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
  const meta = await getAssetFullInfoTreeOfDir(DATA_DIR);
  saveDirAssetTree(DATA_DIR, meta);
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
  const {meta, stateChange} = await getAssetStateChangeByDirMeta(DATA_DIR);
  logColorful({}, stateChange);
  const newMeta = await applyStateChangeToDirMeta(stateChange, meta);
  logColorful({}, newMeta);
  saveDirAssetTree(DATA_DIR, newMeta);
  {
    const {meta, stateChange: stateChange2} = await getAssetStateChangeByDirMeta(DATA_DIR);
    logColorful({}, stateChange2);
  }
}
