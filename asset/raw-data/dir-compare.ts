import fs from 'fs';
import path from 'path';
import {isBoolean, isDate, toDate, set, rerequire} from '../../service/external';
import {
  AssetInfoFull,
  AssetInfoPartial,
  DirAssetTree,
  DirAssetsStateChange,
  ImportNewAssetsAction,
  ShortIdToAssetInfo,
} from '../types';
import {
  getAssetInfoByShortId,
  getRelativePathToAssetInfo,
  getShortIdToAssetInfo,
  getAssetsPartailInfoListOfDir,
  getDirAssetMetaFilePath,
  dirAssetTreeToList,
} from './dir-assets';
import {toFullAssetInfo} from './asset-info';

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

/**
 * Get asset state change from dir assets meta to dir content.
 * ONLY limited to the same rootDir, so use relativePath as id
 * @param assetInfoList1, get from dir meta file
 * @param assetInfoList2, get from lastest content
 * @returns
 */
export async function getAssetStateChange(
  assetInfoList1: AssetInfoFull[],
  assetInfoList2: AssetInfoPartial[] | AssetInfoFull[],
  config: {
    rootDir: string;
  }
): Promise<DirAssetsStateChange> {
  const {rootDir} = config;
  const pathToInfo1 = getRelativePathToAssetInfo(assetInfoList1);
  const shortIdToAssetInfo1 = getShortIdToAssetInfo(assetInfoList1);
  const pathToInfo2 = getRelativePathToAssetInfo(assetInfoList2 as AssetInfoFull[]);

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
    added: filesNew,
    copied: filesCopied,
    moved: filesMoved,
    modified: filesModified,
    deleted: filesDeleted,
  };
}

export async function getDirAssetStateChange(
  rootDir: string
): Promise<{meta: DirAssetTree; stateChange: DirAssetsStateChange}> {
  const metaFile = getDirAssetMetaFilePath(rootDir);
  if (!fs.existsSync(metaFile)) {
    throw new Error(
      `Can't found meta info of dir ${rootDir}, please generate assets meta by function getDirAssetsFullMeta`
    );
  }
  const meta = rerequire(metaFile).meta as DirAssetTree;
  const assetInfoList1 = dirAssetTreeToList(meta);
  const assetInfoList2 = await getAssetsPartailInfoListOfDir(rootDir);
  return {meta, stateChange: await getAssetStateChange(assetInfoList1, assetInfoList2, {rootDir})};
}

export function getActionByStateChange(stateChange: DirAssetsStateChange) {
  const {added = [], copied = [], moved = [], modified = [], deleted = []} = stateChange;
  const toAdd: AssetInfoPartial[] = [...added, ...copied.map(it => it.to), ...moved.map(it => it.to)];
  const toDelete: AssetInfoPartial[] = [...deleted, ...moved.map(it => it.from)];
  return {toAdd, toDelete, toModify: modified};
}

export async function applyStateChangeToDirMeta(info: {
  meta: DirAssetTree;
  stateChange: DirAssetsStateChange;
}) {
  const {meta, stateChange} = info;

  const {toAdd, toDelete, toModify} = getActionByStateChange(stateChange);
  const modifyAction = toModify.reduce<Record<string, AssetInfoPartial>>((sum, it) => {
    const {to, changed} = it;
    return {
      ...sum,
      [to.relativePath]: {...to, ...changed},
    };
  }, {});
  const dirnameToAction: {
    [dirname: string]: {
      toAdd?: AssetInfoPartial[];
      toDelete?: AssetInfoPartial[];
    };
  } = {};
  for (const it of toAdd) {
    const {relativePath} = it;
    const dirname = path.dirname(relativePath);
    if (!dirnameToAction[dirname]) {
      dirnameToAction[dirname] = {};
    }
    if (!Array.isArray(dirnameToAction[dirname]['toAdd'])) {
      dirnameToAction[dirname]['toAdd'] = [];
    }
    dirnameToAction[dirname]['toAdd'].push(it);
  }
  for (const it of toDelete) {
    const {relativePath} = it;
    const dirname = path.dirname(relativePath);
    if (!dirnameToAction[dirname]) {
      dirnameToAction[dirname] = {};
    }
    if (!Array.isArray(dirnameToAction[dirname]['toDelete'])) {
      dirnameToAction[dirname]['toDelete'] = [];
    }
    dirnameToAction[dirname]['toDelete'].push(it);
  }

  function convert(meta: DirAssetTree | AssetInfoFull) {
    if (Array.isArray((meta as DirAssetTree).children)) {
      const {rootDir, relativePath, children} = meta as DirAssetTree;
      let toAdd: AssetInfoPartial[] = [];
      let pathToDelete: string[] = [];
      if (dirnameToAction[relativePath]) {
        const {toDelete} = dirnameToAction[relativePath];
        if (Array.isArray(dirnameToAction[relativePath].toAdd)) {
          toAdd = dirnameToAction[relativePath].toAdd;
        }
        pathToDelete = Array.isArray(toDelete) ? toDelete.map(it => it.relativePath) : [];
      }
      return {
        rootDir,
        relativePath,
        children: [...children.map(convert), ...(toAdd ?? [])].filter(it => {
          if (pathToDelete.length === 0) {
            return true;
          }
          return !pathToDelete.includes(it?.relativePath);
        }),
      };
    } else {
      if (modifyAction[meta.relativePath]) {
        for (const [key, value] of Object.entries(modifyAction[meta.relativePath])) {
          meta[key] = value;
        }
      }
      return meta;
    }
  }
  return convert(meta);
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
