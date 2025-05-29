import {isBoolean, isDate, toDate} from '../../service/external';
import {
  AssetInfoFull,
  AssetInfoPartial,
  DirAssetsStateChange,
  ImportNewAssetsAction,
  ShortIdToAssetInfo,
  SyncUpAssetAction,
} from '../types';
import {getAssetInfoByShortId, getRelativePathToAssetInfo, getShortIdToAssetInfo} from './dir-assets';
import {toFullAssetInfo} from './asset-info';
import {toAssetInfoArray} from './service';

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
 * Get asset state changed by compare file meta with exsiting files of target dir.
 * ONLY limited to the same rootDir, so use relativePath as id
 * @param referAssetInfoList, get from dir meta file
 * @param currentAssetInfoList, get from lastest content, use AssetInfoPartial here can reduce cost.
 * @returns
 */
export async function diffAssetInfoList(
  referAssetInfoList: AssetInfoFull[],
  currentAssetInfoList: AssetInfoPartial[],
  config: {
    rootDir: string;
  }
): Promise<DirAssetsStateChange> {
  const {rootDir} = config;
  const pathToInfo1 = getRelativePathToAssetInfo(referAssetInfoList);
  const shortIdToAssetInfo1 = getShortIdToAssetInfo(referAssetInfoList);
  const pathToInfo2 = getRelativePathToAssetInfo(currentAssetInfoList as AssetInfoFull[]);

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

  const added: AssetInfoFull[] = [];
  const copied: {
    from: AssetInfoFull;
    to: AssetInfoFull;
  }[] = [];
  const moved: {
    from: AssetInfoFull;
    to: AssetInfoFull;
  }[] = [];
  const modified: {
    from: AssetInfoFull;
    to: AssetInfoFull;
    changed: Partial<AssetInfoFull>;
  }[] = [];
  let deleted: AssetInfoFull[] = [];

  /**
   * All cases:
   * 1. new file
   * 2. copied from file in 1: shortId exist in file of 1
   * 3. move from file in 1:
   */
  for (const p of pathOnlyIn2) {
    const info = pathToInfo2[p];
    const fullInfo = await toFullAssetInfo(info, rootDir);
    const {shortId} = fullInfo;
    const info1 = getAssetInfoByShortId(shortIdToAssetInfo1, shortId);
    if (!info1) {
      added.push(fullInfo);
      continue;
    }
    const {relativePath} = info1;
    if (pathCommon.includes(relativePath)) {
      copied.push({
        from: info1,
        to: fullInfo,
      });
    } else if (pathOnlyIn1.includes(relativePath)) {
      moved.push({
        from: info1,
        to: fullInfo,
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
      modified.push({
        from: info1,
        to: newInfo2,
        changed: diffAssets(newInfo2, info1),
      });
    }
  }

  const pathOfMovedIn1 = moved.map(it => it.from.relativePath);
  deleted = pathOnlyIn1.filter(p => !pathOfMovedIn1.includes(p)).map(p => pathToInfo1[p]);

  const isNeedAction =
    [added, copied, moved, modified, deleted].reduce<number>((sum, it) => {
      return sum + it.length;
    }, 0) > 0;
  return {
    added,
    copied,
    moved,
    modified,
    deleted,
    isNeedAction,
  };
}

export function getActionToMetaByStateChange(stateChange: DirAssetsStateChange) {
  const {added = [], copied = [], moved = [], modified = [], deleted = []} = stateChange;
  const toAdd: AssetInfoFull[] = [...added, ...copied.map(it => it.to), ...moved.map(it => it.to)];
  const toDelete: AssetInfoFull[] = [...deleted, ...moved.map(it => it.from)];
  const toModify = modified;
  const isNeedAction = toAdd.length + toDelete.length + toModify.length > 0;
  return {toAdd, toDelete, toModify, isNeedAction};
}

/**
 * What should do to import new assets from dir to target dir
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
  const toAdd: ShortIdToAssetInfo = {};
  const duplcated: Record<string, {from: AssetInfoFull[]; to?: AssetInfoFull[]}> = {};
  const deletedOnTarget: Record<string, {from: AssetInfoFull[]; to?: AssetInfoFull[]}> = {};
  /** Handle asset in files but not in db */
  for (const shortId of id1Only) {
    const assetInfo = idToInfo1[shortId];
    if (Array.isArray(assetInfo)) {
      if (assetInfo.length === 1) {
        throw new Error(`length should not equal 1`);
      }
      // Only add first one when there are duplicated files
      toAdd[shortId] = assetInfo[0];
      duplcated[shortId] = {from: assetInfo};
    } else {
      toAdd[shortId] = assetInfo;
    }
  }
  /** Handle common assets */
  for (const shortId of idCommon) {
    const info1 = idToInfo1[shortId];
    const info2 = idToInfo2[shortId];
    const infoArray = toAssetInfoArray(info2);
    const isDeleted = infoArray.some(it => it.deletedAt);
    (isDeleted ? deletedOnTarget : duplcated)[shortId] = {
      from: toAssetInfoArray(info1),
      to: toAssetInfoArray(info2),
    };
  }
  const isNeedAction =
    [toAdd, duplcated, deletedOnTarget].reduce<number>((sum, it) => {
      return sum + Object.keys(it ?? {}).length;
    }, 0) > 0;
  return {toAdd, duplcated, deletedOnTarget, isNeedAction};
}

/**
 * Make sure file content of dir `to` the same as dir `from`.
 * As the compare cross different dirs, only use relativePath, shortId during comparison
 */
export async function syncUpFilesByMeta(
  from: {assetInfoList: AssetInfoFull[]; rootDir: string},
  to: {assetInfoList: AssetInfoFull[]; rootDir: string}
): Promise<SyncUpAssetAction> {
  // const idToInfo1 = getShortIdToAssetInfo(from.assetInfoList);
  const pathToInfo1 = getRelativePathToAssetInfo(from.assetInfoList);
  const idToInfo2 = getShortIdToAssetInfo(to.assetInfoList);
  const pathToInfo2 = getRelativePathToAssetInfo(to.assetInfoList);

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

  /**
   * try to find same file in target dir to avoid cost by lookup idToInfo2
   */
  function getCopyActionInfo(assetInfo: AssetInfoFull) {
    const {relativePath} = assetInfo;
    const infoList2 = toAssetInfoArray(idToInfo2[assetInfo.shortId] ?? []);
    if (infoList2.length > 0) {
      /** try to recover the file by move aciton in rootDir2 to reduce resource cost */
      const deleted = infoList2.find(it => pathOnlyIn2.includes(it.relativePath));
      const asset = deleted ?? infoList2[0];
      const {sha1, shortId} = asset;
      return {
        sourceCanDelete: Boolean(deleted),
        action: {
          from: {
            rootDir: to.rootDir,
            asset: asset,
          },
          to: {
            rootDir: to.rootDir,
            asset: {
              sha1,
              shortId,
              relativePath,
            },
          },
        },
      };
    }
    return {
      sourceCanDelete: false,
      action: {
        from: {
          rootDir: from.rootDir,
          asset: assetInfo,
        },
        to: {
          rootDir: to.rootDir,
          asset: {
            sha1: assetInfo.sha1,
            shortId: assetInfo.shortId,
            relativePath,
          },
        },
      },
    };
  }
  const copyFile: SyncUpAssetAction['copyFile'] = [];
  const moveFile: SyncUpAssetAction['moveFile'] = [];
  const deleteFile: Array<string> = pathOnlyIn2;

  for (const [relativePath, assetInfo1] of Object.entries(pathToInfo1)) {
    const assetInfo2 = pathToInfo2[relativePath];
    if (assetInfo2) {
      if (assetInfo2.shortId === assetInfo1.shortId) {
        continue;
      }
      // try to find same file in target dir to avoid cost by lookup idToInfo2
      const result = getCopyActionInfo(assetInfo1);
      const {sourceCanDelete, action} = result;
      (sourceCanDelete ? moveFile : copyFile).push(action);
    }
  }

  // for (const [relativePath, assetInfo1] of Object.entries(pathToInfo1)) {
  //   const assetInfo2 = pathToInfo2[relativePath];
  //   if (assetInfo1.shortId === assetInfo2.shortId) {
  //     continue;
  //   }
  //   const result = getCopyActionInfo(assetInfo1);
  //   const {sourceCanDelete, action} = result;
  //   (sourceCanDelete ? moveFile : copyFile).push(action);
  // }

  const isNeedAction =
    [copyFile, deleteFile, moveFile].reduce<number>((sum, it) => {
      return sum + it.length;
    }, 0) > 0;

  return {copyFile, deleteFile, moveFile, isNeedAction};
}
