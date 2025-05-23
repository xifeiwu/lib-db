import fs from 'fs';
import path from 'path';
import {AssetBase} from '../models';
import {
  GetFileListOption,
  getFilePathInfo,
  hashData,
  isBoolean,
  isDate,
  toDate,
  getFileList,
  getFileInfoTree,
  GoThroughDirOptions,
  FileInfoTreeItem,
  makeSureDirExist,
} from '../../service/external';
import {SHORT_ID_LENGTH} from './constant';
import {AssetInfoPartial, AssetInfoFull, GetAssetInfoParams, IdToAssetInfo, DirAssetMeta} from '../types';
import {appendShortIdToFilePath, parseFilePath} from './short-id';

export async function getSha1AsId(fullPath: string): Promise<Pick<AssetBase<any>, 'id' | 'shortId'>> {
  if (!fs.existsSync(fullPath)) {
    throw new Error(`file not exist: ${fullPath}`);
  }
  const sha1 = await hashData(fs.createReadStream(fullPath), {algorithm: 'sha1', encode: 'base64url'});
  return {
    id: sha1,
    shortId: sha1.substring(0, SHORT_ID_LENGTH),
  };
}

/**
 * Get info from asset, try to avoid sha1 calculation as much as possible
 * @returns
 */
export async function getAssetInfo(options?: GetAssetInfoParams): Promise<AssetInfoPartial> {
  const {relativePath, rootDir, reCalcId, appendShortId} = options ?? {};
  const fullPath = path.join(rootDir, relativePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`File not exist: ${fullPath}`);
  }
  const {shortId: shortIdFromName, extname} = parseFilePath(fullPath);
  let sha1: string;
  let shortId = shortIdFromName;
  let newRelativePath = relativePath;
  if (reCalcId) {
    const sha1Info = await getSha1AsId(fullPath);
    sha1 = sha1Info.id;
    if (shortIdFromName !== sha1Info.shortId) {
      shortId = sha1Info.shortId;
      /** If shortIdFromBaseName exist and different from shortId calculated, we should update shortId on file basename */
      if (shortIdFromName || appendShortId) {
        newRelativePath = appendShortIdToFilePath(relativePath, shortIdFromName);
        if (newRelativePath !== relativePath) {
          fs.renameSync(path.resolve(rootDir, fullPath), path.resolve(rootDir, newRelativePath));
        }
      }
    }
  }
  /** file stat may be change by action of appendIdToFile */
  const newFullPath = path.resolve(rootDir, newRelativePath);
  const stat = fs.statSync(newFullPath);
  const {ctime, mtime, size: sizeInByte} = stat;
  const assetInfo: AssetInfoPartial = {
    relativePath: newRelativePath,
    changeDate: ctime,
    modifyDate: mtime,
    size: sizeInByte,
    extname,
  };
  /** add prop id only when id exist, as all props of assetInfo will be used for asset compare */
  if (sha1) {
    assetInfo.sha1 = sha1;
  }
  if (shortId) {
    assetInfo.shortId = shortId;
  }
  return assetInfo;
}

export async function getFullAssetInfo(options: GetAssetInfoParams): Promise<AssetInfoFull> {
  const assetInfo = await getAssetInfo({...options, reCalcId: true});
  return assetInfo as AssetInfoFull;
}

export async function toFullAssetInfo(
  assetInfo: AssetInfoPartial,
  rootDir: string,
  options?: Pick<GetAssetInfoParams, 'appendShortId'>
): Promise<AssetInfoFull> {
  const {sha1, shortId, relativePath} = assetInfo;
  /** id is undefined means, shortId is got from filePath, which is not correct maybe. */
  if (sha1 === undefined) {
    return getAssetInfo({
      relativePath,
      rootDir,
      ...(options ?? {}),
      reCalcId: true,
    }) as Promise<Required<AssetInfoPartial>>;
  }
  return {...assetInfo, sha1, shortId};
}

export async function getAssetInfoOfDir(
  targetDir: string,
  options?: GetAssetInfoParams & {getFileListOption?: GetFileListOption}
) {
  const {
    getFileListOption = {
      dirFilter({basename}) {
        return !basename.startsWith('.');
      },
      fileFilter({basename}) {
        return !basename.startsWith('.');
      },
    },
    ...getAssetInfoParams
  } = options ?? {};
  const idToFileInfo: IdToAssetInfo = {};
  const fileList = getFileList(targetDir, getFileListOption);
  for (const relativePath of fileList) {
    const fileAssetsInfo = await getAssetInfo({relativePath, rootDir: targetDir, ...getAssetInfoParams});
    const {shortId} = fileAssetsInfo;
    if (!idToFileInfo[shortId]) {
      idToFileInfo[shortId] = fileAssetsInfo;
    } else {
      if (!Array.isArray(idToFileInfo[shortId])) {
        idToFileInfo[shortId] = [idToFileInfo[shortId]];
      }
      idToFileInfo[shortId].push(fileAssetsInfo);
    }
  }
  return idToFileInfo;
}

async function getOneAssetMeta(
  item: FileInfoTreeItem,
  getAssetInfoParams: Omit<GetAssetInfoParams, 'relativePath'>
): Promise<DirAssetMeta | AssetInfoFull> {
  const {relativePath, children: fileList, stat} = item;
  if (stat.isDirectory()) {
    /** make sure children exist for dir path */
    const children: Array<DirAssetMeta | AssetInfoFull> = [];
    for (const file of fileList) {
      children.push(await getOneAssetMeta(file, getAssetInfoParams));
    }
    return {
      relativePath,
      children,
    };
  }
  if (Array.isArray(fileList)) {
    throw new Error(`children should not exist in file`);
  }
  return (await getAssetInfo({...getAssetInfoParams, relativePath})) as AssetInfoFull;
}

export function getDirAssetMetaFile(rootDir: string) {
  const metaDir = path.join(rootDir, '.meta');
  makeSureDirExist(metaDir, {isDir: true});
  return path.resolve(metaDir, 'index.ts');
}
export async function getDirAssetMeta(
  rootDir: string,
  options?: Pick<GetAssetInfoParams, 'reCalcId' | 'appendShortId'> & {
    goThroughDirOptions?: GoThroughDirOptions;
  }
): Promise<Required<DirAssetMeta>> {
  const {
    goThroughDirOptions = {
      dirFilter({basename}) {
        return !basename.startsWith('.');
      },
      fileFilter({basename}) {
        return !basename.startsWith('.');
      },
    },
    ...getAssetInfoParams
  } = options ?? {};
  if (!fs.existsSync(rootDir) || !fs.statSync(rootDir).isDirectory()) {
    throw new Error(`Not exist or is not directory: ${rootDir}`);
  }
  const fileTree = getFileInfoTree(rootDir, goThroughDirOptions);
  const meta = (await getOneAssetMeta(fileTree, {...getAssetInfoParams, rootDir})) as DirAssetMeta;
  meta.rootDir = rootDir;
  return meta as Required<DirAssetMeta>;
}

function relativePathToAssetInfo(meta: DirAssetMeta | AssetInfoFull): Record<string, AssetInfoFull> {
  const result: Record<string, AssetInfoFull> = {};
  const {relativePath, children} = meta as DirAssetMeta;
  // is dir
  if (Array.isArray(children)) {
    return children.reduce((sum, it) => {
      return {
        ...sum,
        ...relativePathToAssetInfo(it),
      };
    }, {});
  } else {
    result[relativePath] = meta as AssetInfoFull;
  }
  return result;
}

type ShortIdToAssetInfo = Record<string, AssetInfoFull | AssetInfoFull[]>;
function getShortIdToAssetInfo(meta: DirAssetMeta | AssetInfoFull): ShortIdToAssetInfo {
  function mergeObject(to: ShortIdToAssetInfo, from: ShortIdToAssetInfo): ShortIdToAssetInfo {
    for (const [key, value] of Object.entries(from)) {
      if (to[key]) {
        if (!Array.isArray(to[key])) {
          to[key] = [to[key]];
        }
        if (Array.isArray(value)) {
          to[key].push(...value);
        } else {
          to[key].push(value);
        }
      } else {
        to[key] = value;
      }
    }
    return to;
  }

  const result: ShortIdToAssetInfo = {};
  const {children} = meta as DirAssetMeta;
  // is dir
  if (Array.isArray(children)) {
    return children.reduce((sum, it) => {
      return mergeObject(sum, getShortIdToAssetInfo(it));
    }, {});
  } else {
    const {shortId} = meta as AssetInfoFull;
    return mergeObject(result, {[shortId]: meta} as ShortIdToAssetInfo);
  }
}
function getAssetInfoByShortId(shortIdToAssetInfo: ShortIdToAssetInfo, shortId: string): AssetInfoFull {
  const info = shortIdToAssetInfo[shortId];
  if (!info) {
    return null;
  }
  if (Array.isArray(info)) {
    if (info.length > 0) {
      return info[0];
    }
    return null;
  }
  return info;
}
export async function getDirAssetStateChange(rootDir: string) {
  const metaFile = getDirAssetMetaFile(rootDir);
  if (!fs.existsSync(metaFile)) {
    throw new Error(`metaFile not found: ${metaFile}`);
  }
  const meta1 = require(metaFile).meta as DirAssetMeta;
  const pathToInfo1 = relativePathToAssetInfo(meta1);
  const shortIdToAssetInfo1 = getShortIdToAssetInfo(meta1);
  const meta2 = await getDirAssetMeta(rootDir);
  const pathToInfo2 = relativePathToAssetInfo(meta2);

  const paths1 = Object.keys(pathToInfo1);
  const paths2 = Object.keys(pathToInfo2);
  const pathAll = Array.from(new Set([...paths1, ...paths2]));
  const pathOnlyIn2: string[] = [];
  const pathOnlyIn1: string[] = [];
  const pathCommon: string[] = [];
  for (const p of pathAll) {
    let cnt = 0;
    cnt |= pathToInfo1[p] ? 1 : 0;
    cnt |= pathToInfo2[p] ? 2 : 0;
    if (cnt === 1) {
      pathOnlyIn1.push(p);
    } else if (cnt === 2) {
      pathOnlyIn2.push(p);
    } else if (cnt === 3) {
      pathCommon.push(p);
    } else {
      throw new Error(`id should not equal to ${p}`);
    }
  }
  // const shortIdOfPathOnlyIn1 = pathOnlyIn1.map(p => pathToInfo1[p].shortId);
  // const shortIdOfPathCommon = pathCommon.map(p => pathToInfo1[p].shortId);

  const filesNew: AssetInfoFull[] = [];
  const filesCopied: {
    from: AssetInfoFull;
    to: AssetInfoFull;
  }[] = [];
  const filesMoved: {
    from: AssetInfoFull;
    to: AssetInfoFull;
  }[] = [];
  let filesDeleted: AssetInfoFull[] = [];
  const filesChanged: {
    from: AssetInfoFull;
    to: AssetInfoFull;
    changed: Partial<AssetInfoFull>;
  }[] = [];

  /**
   * All cases:
   * 1. new file
   * 2. copied from file in 1: shortId exist in file of 1
   * 3. move from file in 1:
   */
  for (const p of pathOnlyIn2) {
    const info = pathToInfo2[p];
    const newInfo = await toFullAssetInfo(info, rootDir);
    const {shortId} = newInfo;
    // const info1 = shortIdToAssetInfo1[shortId];
    const info1 = getAssetInfoByShortId(shortIdToAssetInfo1, shortId);
    if (info1 === undefined) {
      filesNew.push(newInfo);
      continue;
    }
    const {relativePath} = info1;
    if (pathCommon.includes(relativePath)) {
      filesCopied.push({
        from: info1,
        to: newInfo,
      });
    } else if (pathOnlyIn1.includes(relativePath)) {
      filesMoved.push({
        from: info1,
        to: newInfo,
      });
    }
  }
  for (const p of pathCommon) {
    const info1 = pathToInfo1[p];
    const info2 = pathToInfo2[p];
    const changed = diffAssets(info2, info1);
    if (changed) {
      filesChanged.push({
        from: info1,
        to: info2,
        changed,
      });
    }
  }

  const pathOfMovedIn1 = filesMoved.map(it => it.from.relativePath);
  filesDeleted = pathOnlyIn1.filter(p => !pathOfMovedIn1.includes(p)).map(p => pathToInfo1[p]);
  return {
    filesNew,
    filesCopied,
    filesMoved,
    filesChanged,
    filesDeleted,
  };
}

export function compareAssetProp(
  fileValue: Date | boolean | number | string,
  dbValue: Date | boolean | number | string
) {
  if (isDate(fileValue)) {
    /** accurate is millisecond */
    const fileDateInMs = toDate(fileValue as Date | string).getTime();
    const dbDateInMs = toDate(dbValue as Date | string).getTime();
    return fileDateInMs === dbDateInMs;
  } else if (isBoolean(fileValue)) {
    return fileValue == Boolean(dbValue);
  } else {
    return fileValue === dbValue;
  }
}
/**
 * Get the diff between dbAsset and fileAsset, or what should be changed if we want to update dbInfo by fileInfo
 * @param refer only compare props of refer
 * @param item asset info on db
 */
export function diffAssets(refer: AssetInfoFull, item: AssetInfoFull) {
  const diff: Partial<AssetInfoFull> = {};
  for (const [key, value] of Object.entries(refer)) {
    /** Not compare relativePath */
    // if (key === 'relativePath') {
    //   continue;
    // }
    if (!compareAssetProp(value as any, item[key])) {
      diff[key] = value;
    }
  }
  if (Object.keys(diff).length > 0) {
    return diff;
  } else {
    return null;
  }
}
