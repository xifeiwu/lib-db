import fs from 'fs';
import path from 'path';
import {formatDate, getPathWithBasenaneSuffix, rerequire} from '../../../service/external';
import {
  AssetInfoFull,
  AssetInfoPartial,
  AssetStateChangeInfo,
  DirAssetTree,
  DirAssetsStateChange,
} from '../../types';
import {
  getAssetsPartailInfoListOfDir,
  getDirAssetMetaFilePath,
  assetInfoTreeToList,
  getActionByStateChange,
  diffAssetInfoList,
  assetInfoListToTree,
  saveDirAssetTree,
  getAssetFullInfoTreeOfDir,
} from '../../raw-data';

export async function getAndSaveMetaToDir(rootDir: string) {
  const infoTree = await getAssetFullInfoTreeOfDir(rootDir);
  saveDirAssetTree(rootDir, infoTree);
}

export async function getAssetStateChangeByDirMeta(rootDir: string): Promise<AssetStateChangeInfo> {
  const metaFile = getDirAssetMetaFilePath(rootDir);
  if (!fs.existsSync(metaFile)) {
    throw new Error(
      `Can't found meta info of dir ${rootDir}, please generate assets meta by function getDirAssetsFullMeta`
    );
  }
  const meta = rerequire(metaFile).meta as DirAssetTree;
  const initialAssetInfoList = assetInfoTreeToList(meta);
  const latestAssetInfoList = await getAssetsPartailInfoListOfDir(rootDir);
  return {
    initialAssetInfoList,
    latestAssetInfoList,
    stateChange: await diffAssetInfoList(initialAssetInfoList, latestAssetInfoList, {rootDir}),
  };
}

export async function applyStateChangeToDirMeta(rootDir: string, stateChangeInfo: AssetStateChangeInfo) {
  const {initialAssetInfoList, stateChange} = stateChangeInfo;
  const {toAdd, toDelete, toModify} = getActionByStateChange(stateChange);
  if (toAdd.length + toDelete.length + toModify.length === 0) {
    return false;
  }
  const pathToDeleteItem = toDelete.reduce<Record<string, AssetInfoPartial>>((sum, it) => {
    return {
      ...sum,
      [it.relativePath]: it,
    };
  }, {});
  const pathToModifyItem = toModify.reduce<Record<string, DirAssetsStateChange['modified'][0]>>((sum, it) => {
    return {
      ...sum,
      [it.from.relativePath]: it,
    };
  }, {});
  const results: AssetInfoFull[] = [];
  for (const info of initialAssetInfoList) {
    const {relativePath} = info;
    if (pathToDeleteItem[relativePath]) {
      continue;
    }
    if (pathToModifyItem[relativePath]) {
      results.push({
        ...info,
        ...pathToModifyItem[relativePath].changed,
      });
      continue;
    }
    results.push(info);
  }
  results.push(...toAdd);
  const infoTree = assetInfoListToTree(results, rootDir);
  const metaFile = getDirAssetMetaFilePath(rootDir);
  if (fs.existsSync(metaFile)) {
    fs.renameSync(
      metaFile,
      getPathWithBasenaneSuffix(metaFile, formatDate(new Date(), '-yyyy-MM-dd-hh:mm:ss'))
    );
  }
  saveDirAssetTree(rootDir, infoTree);
}

/**]
 * @deprecated by applyStateChangeToDirMeta, as it's logic is more common
 */
export async function applyStateChangeToDirMeta2(stateChange: DirAssetsStateChange, meta: DirAssetTree) {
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
