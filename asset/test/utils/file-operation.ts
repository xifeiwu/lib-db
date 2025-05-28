import {
  createDuplicateFile,
  createNewFile,
  createNewFiles,
  deleteFile,
  removeDataDir,
  syncUpExistingFiles,
  updateFile,
} from '../service';

export async function initAsset() {
  removeDataDir();
  const existingFiles = syncUpExistingFiles();
  //a10, a20, a30, a40, a50
  createNewFiles('a', 5);
  // a11
  createDuplicateFile('a', 10);
  // b10, b20
  createNewFiles('b', 2);
}

export async function updateAssetsForAllCases() {
  // create new file a60
  const {relativePath: fileCreated} = createNewFile('a', 60);
  // delete a20
  const {relativePath: fileDeleted} = deleteFile('a', 20);
  // modify a40
  const {relativePath: fileUpdated} = updateFile('a', 30);
  // moved a40 to b40
  deleteFile('a', 40);
  createNewFile('b', 40);
  // copy a50 to b50
  createNewFile('b', 50);
}

// create a new file that deleted
export async function createNewFileThatDeleted() {
  createNewFile('a', 20);
}
