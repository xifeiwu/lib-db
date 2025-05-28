import fs from 'fs';
import path from 'path';
import {formatDate, getPathWithBasenaneSuffix, rerequire} from '../../../service/external';
import {AssetInfoFull, AssetInfoPartial, DirAssetTree, DirAssetsStateChange} from '../../types';
import {
  getAssetsPartailInfoListOfDir,
  getDirAssetMetaFilePath,
  assetInfoTreeToList,
  getActionByStateChange,
  getAssetStateChange,
  assetInfoListToTree,
  saveDirAssetTree,
} from '../../raw-data';

export async function getAssetStateChangeByDirMeta(
  rootDir: string
): Promise<{meta: DirAssetTree; stateChange: DirAssetsStateChange}> {
  const metaFile = getDirAssetMetaFilePath(rootDir);
  if (!fs.existsSync(metaFile)) {
    throw new Error(
      `Can't found meta info of dir ${rootDir}, please generate assets meta by function getDirAssetsFullMeta`
    );
  }
  const meta = rerequire(metaFile).meta as DirAssetTree;
  const assetInfoList1 = assetInfoTreeToList(meta);
  const assetInfoList2 = await getAssetsPartailInfoListOfDir(rootDir);
  return {meta, stateChange: await getAssetStateChange(assetInfoList1, assetInfoList2, {rootDir})};
}

export async function applyStateChangeToDirMeta(stateChange: DirAssetsStateChange, meta: DirAssetTree) {
  const {rootDir} = meta;
  const assetInfoList = assetInfoTreeToList(meta);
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
  const result: AssetInfoFull[] = [];
  for (const info of assetInfoList) {
    const {relativePath} = info;
    if (pathToDeleteItem[relativePath]) {
      continue;
    }
    if (pathToModifyItem[relativePath]) {
      result.push({
        ...info,
        ...pathToModifyItem[relativePath].changed,
      });
      continue;
    }
    result.push(info);
  }
  result.push(...toAdd);
  const infoTree = assetInfoListToTree(result, rootDir);
  // return infoTree;
  const metaFile = getDirAssetMetaFilePath(rootDir);
  if (fs.existsSync(metaFile)) {
    fs.renameSync(
      metaFile,
      getPathWithBasenaneSuffix(metaFile, formatDate(new Date(), '-yyyy-MM-dd-hh:mm:ss'))
    );
  }
  saveDirAssetTree(rootDir, infoTree);
  return infoTree;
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
