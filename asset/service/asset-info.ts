import fs from 'fs';
import path from 'path';
import {Asset} from '../models';
import {
  GetFileListOption,
  getFilePathInfo,
  hashData,
  isBoolean,
  isDate,
  toDate,
  getFileList,
} from '../../service/external';
import {SHORT_ID_LENGTH} from './constant';
import {AssetInfo, GetAssetInfoOptions, IdToAssetInfo} from './types';
import {appendShortIdToFilePath, getShortIdInfoFromBasename} from './short-id';

export async function getSha1AsId(fullPath: string): Promise<Pick<Asset<any>, 'id' | 'shortId'>> {
  if (!fs.existsSync(fullPath)) {
    throw new Error(`file not exist: ${fullPath}`);
  }
  const sha1 = await hashData(fs.createReadStream(fullPath), {algorithm: 'sha1', encode: 'base64url'});
  return {
    id: sha1,
    shortId: sha1.substring(0, SHORT_ID_LENGTH),
  };
}

export async function getAssetInfo(
  relativePath: string,
  rootDir: string,
  options?: GetAssetInfoOptions
): Promise<AssetInfo> {
  const {reCalcId, appendIdToFile} = options ?? {};
  const fullPath = path.join(rootDir, relativePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`File not exist: ${fullPath}`);
  }
  const {basename, extname} = getFilePathInfo(fullPath);
  const {shortId} = getShortIdInfoFromBasename(basename);
  let id = null;
  let finalShortId = shortId;
  let newRelativePath = relativePath;
  if (reCalcId || !shortId) {
    const sha1Info = await getSha1AsId(fullPath);
    id = sha1Info.id;
    if (shortId !== sha1Info.shortId) {
      finalShortId = sha1Info.shortId;
      /** If shortIdFromBaseName exist and different from shortId calculated, we should update shortId on file basename */
      if (shortId || appendIdToFile) {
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
  const assetInfo: AssetInfo = {
    shortId,
    relativePath: newRelativePath,
    changeDate: ctime,
    modifyDate: mtime,
    size: sizeInByte,
    extname,
  };
  /** add prop id only when id exist, as all props of assetInfo will be used for asset compare */
  if (id) {
    assetInfo.id = id;
  }
  return assetInfo;
}

export async function getFullAssetInfo(assetInfo: AssetInfo, rootDir: string): Promise<Required<AssetInfo>> {
  const {id: fileId, relativePath} = assetInfo;
  /** id is undefined means, shortId is got from filePath, which is not correct maybe. */
  if (!fileId) {
    return getAssetInfo(relativePath, rootDir, {
      reCalcId: true,
      appendIdToFile: true,
    }) as Promise<Required<AssetInfo>>;
  }
  return {...assetInfo, id: fileId};
}

export async function getAssetInfoOfDir(
  targetDir: string,
  options?: GetAssetInfoOptions & {getFileListOption?: GetFileListOption}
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
    const fileAssetsInfo = await getAssetInfo(relativePath, targetDir, getAssetInfoOptions);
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
export function diffAssets(record: AssetInfo, asset: AssetInfo) {
  const diff: Partial<AssetInfo> = {};
  for (const [key, value] of Object.entries(asset)) {
    /** Not compare relativePath */
    // if (key === 'relativePath') {
    //   continue;
    // }
    if (!compareAssetProp(value, record[key])) {
      diff[key] = value;
    }
  }
  if (Object.keys(diff).length > 0) {
    return diff;
  } else {
    return null;
  }
}
