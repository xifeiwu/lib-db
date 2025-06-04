import {
  diffAssets,
  getAssetInfoByShortId,
  getRelativePathToAssetInfo,
  getShortIdToAssetInfo,
  toAssetInfoArray,
  toFullAssetInfo,
} from '../../raw-data';
import {AssetInfoFull, AssetInfoPartial, DirAssetsStateChange, ImportNewAssetsAction, ShortIdToAssetInfo, SyncUpAssetAction} from '../../types';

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
  const copyFiles: SyncUpAssetAction['copyFiles'] = [];
  const moveFiles: SyncUpAssetAction['moveFiles'] = [];

  for (const [relativePath, assetInfo1] of Object.entries(pathToInfo1)) {
    const assetInfo2 = pathToInfo2[relativePath];
    if (assetInfo2) {
      if (assetInfo2.shortId === assetInfo1.shortId) {
        continue;
      }
    }
    // try to find same file in target dir to avoid cost by lookup idToInfo2
    const result = getCopyActionInfo(assetInfo1);
    const {sourceCanDelete, action} = result;
    (sourceCanDelete ? moveFiles : copyFiles).push(action);
  }

  const filesToMove = moveFiles.map(it => it.from.asset.relativePath);
  // Not delete files that will be moved to another space
  const deleteFiles: Array<string> = pathOnlyIn2.filter(it => !filesToMove.includes(it));
  const isNeedAction =
    [copyFiles, deleteFiles, moveFiles].reduce<number>((sum, it) => {
      return sum + it.length;
    }, 0) > 0;

  return {copyFiles, deleteFiles, moveFiles, isNeedAction};
}
