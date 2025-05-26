import fs from 'fs';
import path from 'path';
import {rerequire} from '../../../service/external';
import {AssetInfoFull, AssetInfoPartial, DirAssetTree, DirAssetsStateChange} from '../../types';
import {getAssetsPartailInfoListOfDir, getDirAssetMetaFilePath, dirAssetTreeToList} from '../dir-assets';
import {getActionByStateChange, getAssetStateChange} from './common';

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
