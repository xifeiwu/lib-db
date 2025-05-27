import fs from 'fs';
import path from 'path';
import {isBoolean, isDate, toDate, set, rerequire} from '../../../service/external';
import {
  AssetInfoFull,
  AssetInfoPartial,
  DirAssetTree,
  DirAssetsStateChange,
  ImportNewAssetsAction,
  ShortIdToAssetInfo,
} from '../../types';
import {
  getAssetInfoByShortId,
  getRelativePathToAssetInfo,
  getShortIdToAssetInfo,
  getAssetsPartailInfoListOfDir,
  getDirAssetMetaFilePath,
  dirAssetTreeToList,
} from '../dir-assets';
import {toFullAssetInfo} from '../asset-info';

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
 * Get the diff between these two assetInfo, to get what should be changed if we want make properties of item the same as properties of refer
 * @param refer only compare props of refer
 * @param item asset info on db
 */
export function diffAssets(refer: AssetInfoFull, item: AssetInfoFull) {
  const diff: Partial<AssetInfoFull> = {};
  for (const key of ['sha1', 'shortId', 'relativePath', 'extname', 'size', 'modifyDate', 'changeDate']) {
    if (refer[key] !== undefined && !compareAssetProp(refer[key], item[key])) {
      diff[key] = refer[key];
    }
  }
  if (Object.keys(diff).length > 0) {
    return diff;
  } else {
    return null;
  }
}

/**
 * Get asset state changed from fromAssetInfoList to toAssetInfoList
 * ONLY limited to the same rootDir, so use relativePath as id
 * @param fromAssetInfoList, get from dir meta file
 * @param toAssetInfoList, get from lastest content
 * @returns
 */
export async function getAssetStateChange(
  fromAssetInfoList: AssetInfoFull[],
  toAssetInfoList: AssetInfoPartial[] | AssetInfoFull[],
  config: {
    rootDir: string;
  }
): Promise<DirAssetsStateChange> {
  const {rootDir} = config;
  const pathToInfo1 = getRelativePathToAssetInfo(fromAssetInfoList);
  const shortIdToAssetInfo1 = getShortIdToAssetInfo(fromAssetInfoList);
  const pathToInfo2 = getRelativePathToAssetInfo(toAssetInfoList as AssetInfoFull[]);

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
      /** Once there are asset props change, should recalculate assets sha1 */
      const newInfo2 = await toFullAssetInfo(info2, rootDir);
      filesModified.push({
        from: info1,
        to: newInfo2,
        changed: diffAssets(newInfo2, info1),
      });
    }
  }

  const pathOfMovedIn1 = filesMoved.map(it => it.from.relativePath);
  filesDeleted = pathOnlyIn1.filter(p => !pathOfMovedIn1.includes(p)).map(p => pathToInfo1[p]);
  return {
    added: filesNew,
    copied: filesCopied,
    moved: filesMoved,
    modified: filesModified,
    deleted: filesDeleted,
  };
}
export function getActionByStateChange(stateChange: DirAssetsStateChange) {
  const {added = [], copied = [], moved = [], modified = [], deleted = []} = stateChange;
  const toAdd: AssetInfoPartial[] = [...added, ...copied.map(it => it.to), ...moved.map(it => it.to)];
  const toDelete: AssetInfoPartial[] = [...deleted, ...moved.map(it => it.from)];
  return {toAdd, toDelete, toModify: modified};
}

/**
 * What should do to import assets from rootDir1
 * NOTICE:
 * 1. This happened cross different dirs, so use shortId as id
 * 2. Make sure assets meta is sync up with assets in dir
 * @param from
 * @param to
 */
export async function getActionForImportNewAssets(
  from: {assetInfoList: AssetInfoFull[]; rootDir: string},
  to: {assetInfoList: AssetInfoFull[]; rootDir: string}
): Promise<ImportNewAssetsAction> {
  const idToInfo1 = getShortIdToAssetInfo(from.assetInfoList);
  const idToInfo2 = getShortIdToAssetInfo(to.assetInfoList);
  const idAll = Array.from(new Set([...Object.keys(idToInfo1), ...Object.keys(idToInfo2)]));
  const id1Only: string[] = [];
  const id2Only: string[] = [];
  const idCommon: string[] = [];
  for (const id of idAll) {
    let cnt = 0;
    cnt |= idToInfo1[id] ? 1 : 0;
    cnt |= idToInfo2[id] ? 2 : 0;
    if (cnt === 1) {
      id1Only.push(id);
    } else if (cnt === 2) {
      id2Only.push(id);
    } else if (cnt === 3) {
      idCommon.push(id);
    } else {
      throw new Error(`id should not equal to ${id}`);
    }
  }
  const canAdd: ShortIdToAssetInfo = {};
  const duplcated: Record<string, {from: AssetInfoFull[]; to?: AssetInfoFull[]}> = {};
  /** Handle asset in files but not in db */
  for (const shortId of id1Only) {
    const assetInfo = idToInfo1[shortId];
    if (Array.isArray(assetInfo)) {
      if (assetInfo.length === 1) {
        throw new Error(`length should not equal 1`);
      }
      // Only add first one when there are duplicated files
      canAdd[shortId] = assetInfo[0];
      duplcated[shortId] = {from: assetInfo};
    } else {
      canAdd[shortId] = assetInfo;
    }
  }
  function toArray(info: AssetInfoFull[] | AssetInfoFull) {
    if (Array.isArray(info)) {
      return info;
    }
    return [info];
  }
  /** Handle common assets */
  for (const shortId of idCommon) {
    const info1 = idToInfo1[shortId];
    const info2 = idToInfo2[shortId];
    duplcated[shortId] = {from: toArray(info1), to: toArray(info2)};
  }
  return {canAdd, duplcated};
}
