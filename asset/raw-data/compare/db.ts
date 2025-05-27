import {AssetInfoPartial, DirAssetsStateChange} from '../../types';
import {getAssetsPartailInfoListOfDir} from '../dir-assets';
import {getActionByStateChange, getAssetStateChange} from './common';
import {AssetBase, AssetFolderBase, AssetParanoid} from '../../models';
import {ModelCtor} from 'sequelize-typescript';

export async function getAssetStateChangeByDb(rootDir: string): Promise<{
  dbInfoList: AssetBase[];
  dirInfoList: AssetInfoPartial[];
  stateChange: DirAssetsStateChange;
}> {
  // const metaFile = getDirAssetMetaFilePath(rootDir);
  // if (!fs.existsSync(metaFile)) {
  //   throw new Error(
  //     `Can't found meta info of dir ${rootDir}, please generate assets meta by function getDirAssetsFullMeta`
  //   );
  // }
  // const meta = rerequire(metaFile).meta as DirAssetTree;
  // const assetInfoList1 = dirAssetTreeToList(meta);
  const assetInfoList1 = await AssetBase.findAll();
  const assetInfoList2 = await getAssetsPartailInfoListOfDir(rootDir);
  return {
    dbInfoList: assetInfoList1,
    dirInfoList: assetInfoList2,
    stateChange: await getAssetStateChange(assetInfoList1, assetInfoList2, {rootDir}),
  };
}

export async function applyStateChangeToDb(
  stateChange: DirAssetsStateChange,
  dbInfo: {
    Asset: ModelCtor<AssetParanoid>;
    folder: AssetFolderBase;
  }
) {
  const {Asset, folder} = dbInfo;
  const folderId = folder.id;
  const {toAdd, toDelete, toModify} = getActionByStateChange(stateChange);
  // do delete action first
  for (const item of toDelete) {
    const {shortId, relativePath} = item;
    await Asset.destroy({
      where: {
        shortId,
        relativePath,
        folderId,
      },
    });
  }
  for (const item of toAdd) {
    const {shortId, relativePath} = item;
    const inst = await Asset.findOne({
      where: {
        shortId,
        relativePath,
        folderId,
      },
      paranoid: false,
    });
    if (!inst) {
      await Asset.create({...item, folderId});
    } else {
      await inst.restore();
      await inst.update(item);
    }
  }
  for (const it of toModify) {
    const {
      from: {shortId, relativePath},
      changed,
    } = it;
    await Asset.update(changed, {
      where: {shortId, relativePath, folderId},
    });
  }
}
