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
  const {shortId, extname} = parseFilePath(fullPath);
  let sha1: string;
  let finalShortId = shortId;
  let newRelativePath = relativePath;
  if (reCalcId || !shortId) {
    const sha1Info = await getSha1AsId(fullPath);
    sha1 = sha1Info.id;
    if (shortId !== sha1Info.shortId) {
      finalShortId = sha1Info.shortId;
      /** If shortIdFromBaseName exist and different from shortId calculated, we should update shortId on file basename */
      if (shortId || appendShortId) {
        newRelativePath = appendShortIdToFilePath(relativePath, shortId);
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
    shortId: finalShortId,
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
  const {sha1, relativePath} = assetInfo;
  /** id is undefined means, shortId is got from filePath, which is not correct maybe. */
  if (sha1 === undefined) {
    return getAssetInfo({
      relativePath,
      rootDir,
      ...(options ?? {}),
      reCalcId: true,
    }) as Promise<Required<AssetInfoPartial>>;
  }
  return {...assetInfo, sha1};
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
    ...getAssetInfoOptions
  } = options ?? {};
  const idToFileInfo: IdToAssetInfo = {};
  const fileList = getFileList(targetDir, getFileListOption);
  for (const relativePath of fileList) {
    const fileAssetsInfo = await getAssetInfo({relativePath, rootDir: targetDir, ...getAssetInfoOptions});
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

export async function getDirAssetMeta(
  rootDir: string,
  options?: GetAssetInfoParams & {goThroughDirOptions?: GoThroughDirOptions}
): Promise<DirAssetMeta> {
  const {
    goThroughDirOptions = {
      dirFilter({basename}) {
        return !basename.startsWith('.');
      },
      fileFilter({basename}) {
        return !basename.startsWith('.');
      },
    },
  } = options ?? {};
  if (!fs.existsSync(rootDir) || !fs.statSync(rootDir).isDirectory()) {
    throw new Error(`Not exist or is not directory: ${rootDir}`);
  }
  const fileTree = getFileInfoTree(rootDir, goThroughDirOptions);
  async function getAssetInfo(item: FileInfoTreeItem): Promise<DirAssetMeta | AssetInfoFull> {
    const {relativePath, children, stat} = item;
    if (stat.isDirectory()) {
      /** make sure children exist for dir path */
      return {relativePath, children: await Promise.all((children ?? []).map(getAssetInfo))};
    }
    if (Array.isArray(children)) {
      throw new Error(`children should not exist in file`);
    }
    return await getFullAssetInfo({rootDir, relativePath});
  }
  const meta = (await getAssetInfo(fileTree)) as DirAssetMeta;
  meta.rootDir = rootDir;
  return meta;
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
