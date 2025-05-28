import fs from 'fs';
import path from 'path';
import {
  getFileInfoList,
  getRandomBase64String,
  getSequentialBase64String,
  recursiveDeleteFile,
  selectOption,
  writeFileSync,
} from '../../../service/external';

interface FileOperationResult {
  fullPath;
  relativePath;
  size;
}

export const DATA_DIR = path.resolve(__dirname, '../data/initial');

/**
 * folder used for:
 * 1. from which import new asset
 * 2. backup and sync up with initial data
 */
export const DATA_DIR_2 = path.resolve(__dirname, '../data/more');

export type Folder = 'a' | 'b';
const STEP = 10;
// 10, 20, 30, 40,
const SIZE_LIST = new Array(60).fill('').map((_, index) => (index + 1) * STEP);

function getRelativePath(folder: Folder, size: number) {
  const relativePath = `${folder}/${size}.txt`;
  return relativePath;
}
const existingFiles: {
  [tag in Folder]: number[];
} = {
  a: [],
  b: [],
};

function getIndex(size: number) {
  return Math.floor(size / STEP) * STEP;
}

export function removeDataDir() {
  if (fs.existsSync(DATA_DIR)) {
    recursiveDeleteFile(DATA_DIR);
  }
}

const REG_RELATIVE_PATH = /^([ab])\/([0-9]+).txt$/;
export function syncUpExistingFiles() {
  const fileInfoList = getFileInfoList(DATA_DIR);
  for (const fileInfo of fileInfoList) {
    const {relativePath} = fileInfo;
    const execResult = REG_RELATIVE_PATH.exec(relativePath);
    if (!execResult) {
      throw new Error(`Not match relativePath reg: ${relativePath}`);
    }
    const [_, folder, size] = execResult;
    existingFiles[folder].push(parseInt(size, 10));
  }
  return existingFiles;
}

function createFile(folder: Folder, size: number, content?: string) {
  const relativePath = getRelativePath(folder, size);
  const fullPath = path.join(DATA_DIR, relativePath);
  if (fs.existsSync(fullPath)) {
    throw new Error(`file already exist: ${fullPath}`);
  }
  // 10, 11 have the same content
  const realSize = Math.floor(size / STEP) * STEP;
  content = content ?? getSequentialBase64String(realSize);
  writeFileSync(fullPath, content);
  existingFiles[folder].push(size);
  existingFiles[folder].sort();
  return {fullPath, relativePath, size};
}

export function deleteFile(folder: Folder, size: number) {
  const relativePath = getRelativePath(folder, size);
  const fullPath = path.join(DATA_DIR, relativePath);
  if (!fs.existsSync(fullPath)) {
    return null;
  }
  fs.unlinkSync(fullPath);
  existingFiles[folder] = existingFiles[folder].filter(it => it !== size);
  return {fullPath, relativePath, size};
}

function getNameForCreatingDuplicateFile(folder: Folder, referIndex: number) {
  const sizeList = existingFiles[folder];
  const duplicateInfo = sizeList.reduce<Record<string, number>>((sum, size) => {
    const index = getIndex(size);
    if (sum[index] === undefined) {
      sum[index] = 0;
    }
    sum[index]++;
    return sum;
  }, {});
  const info = Object.entries(duplicateInfo);
  if (info.length === 0) {
    throw new Error(`File count of folder ${folder} is empty`);
  }
  // if (referIndex !== undefined) {
  if (
    !info.find(([index]) => {
      return parseInt(index) === referIndex;
    })
  ) {
    throw new Error(`Can't found refer to index: ${referIndex}`);
  }
  // } else {
  //   const {value} = await selectOption<{label: string; value: number}>(
  //     info.map(([index, count]) => {
  //       return {
  //         label: `${index} [${count}]`,
  //         value: count,
  //       };
  //     }),
  //     {
  //       tip: 'Select the file want to duplicate',
  //     }
  //   );
  //   referIndex = value;
  // }
  let step = 1;
  while (sizeList.includes(referIndex + step) && step < 10) {
    step++;
  }
  if (step >= 10) {
    throw new Error(`not found duplicate file name for referIndex: ${referIndex}`);
  }
  return referIndex + step;
}

export function createNewFile(folder: Folder, size?: number, content?: string) {
  const sizeList = existingFiles[folder];
  if (size !== undefined) {
    if (sizeList.includes(size)) {
      throw new Error(`Can't createNewFile: ${size} as it already exist`);
    }
  } else {
    size = SIZE_LIST.find(it => !sizeList.includes(it));
  }
  return createFile(folder, size, content);
}

export function createNewFiles(folder: Folder, count: number = 1) {
  let i = 0;
  const results: FileOperationResult[] = [];
  while (i++ < count) {
    results.push(createNewFile(folder));
  }
  return results;
}

export function createDuplicateFile(folder: Folder, index: number) {
  const size = getNameForCreatingDuplicateFile(folder, index);
  return createFile(folder, size);
}

export function updateFile(folder: Folder, size: number) {
  const relativePath = getRelativePath(folder, size);
  const fullPath = path.join(DATA_DIR, relativePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`file to update not exist: ${fullPath}`);
  }
  const content = getRandomBase64String(size);
  fs.writeFileSync(fullPath, content);
  return {fullPath, relativePath, size};
}
