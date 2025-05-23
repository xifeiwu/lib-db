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
import {
  getAssetInfoByShortId,
  getDirAssetInfoList,
  getDirAssetMeta,
  getRelativePathToAssetInfo,
  getShortIdToAssetInfo,
  toFullAssetInfo,
} from './asset-info';

export async function getDirAssetStateChange(rootDir: string, originAssetInfoList: AssetInfoFull[]) {
  const pathToInfo1 = getRelativePathToAssetInfo(originAssetInfoList);
  const shortIdToAssetInfo1 = getShortIdToAssetInfo(originAssetInfoList);
  const assetInfoList = await getDirAssetInfoList(rootDir);
  const pathToInfo2 = getRelativePathToAssetInfo(assetInfoList);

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

  const filesNew: AssetInfoFull[] = [];
  const filesCopied: {
    from: AssetInfoFull;
    to: AssetInfoFull;
  }[] = [];
  const filesMoved: {
    from: AssetInfoFull;
    to: AssetInfoFull;
  }[] = [];
  const filesModified: {
    from: AssetInfoFull;
    to: AssetInfoFull;
    changed: Partial<AssetInfoFull>;
  }[] = [];
  let filesDeleted: AssetInfoFull[] = [];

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
    if (!info1) {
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
      filesModified.push({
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
    filesModified,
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
