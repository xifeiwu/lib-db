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
 * @param record asset info on db
 * @param asset asset info get from file
 */
export function diffAssets(record: AssetInfoPartial, asset: AssetInfoPartial) {
  const diff: Partial<AssetInfoPartial> = {};
  for (const [key, value] of Object.entries(asset)) {
    /** Not compare relativePath */
    // if (key === 'relativePath') {
    //   continue;
    // }
    if (!compareAssetProp(value as any, record[key])) {
      diff[key] = value;
    }
  }
  if (Object.keys(diff).length > 0) {
    return diff;
  } else {
    return null;
  }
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
