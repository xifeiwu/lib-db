import fs from 'fs';
import path from 'path';
import {rerequire} from '../../../service/external';
import {AssetInfoFull, AssetInfoPartial, DirAssetTree, DirAssetsStateChange} from '../../types';
import {getAssetsPartailInfoListOfDir, getDirAssetMetaFilePath, dirAssetTreeToList} from '../dir-assets';
import {getActionByStateChange, getAssetStateChange} from './common';
import {AssetParanoid} from '../../models';
import {ModelCtor} from 'sequelize-typescript';
import {Op} from 'sequelize';

export async function getAssetStateChangeByDb(rootDir: string): Promise<{
  dbInfoList: AssetParanoid[];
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
  const assetInfoList1 = await AssetParanoid.findAll();
  const assetInfoList2 = await getAssetsPartailInfoListOfDir(rootDir);
  return {
    dbInfoList: assetInfoList1,
    dirInfoList: assetInfoList2,
    stateChange: await getAssetStateChange(assetInfoList1, assetInfoList2, {rootDir}),
  };
}

export async function applyStateChangeToDb(
  stateChange: DirAssetsStateChange,
  Asset: ModelCtor<AssetParanoid>
) {
  const {toAdd, toDelete, toModify} = getActionByStateChange(stateChange);
  await Asset.bulkCreate(toAdd);
  await Asset.destroy({
    where: {
      relativePath: {
        [Op.in]: toDelete.map(it => it.relativePath),
      },
    },
  });
  for (const it of toModify) {
    const {
      to: {relativePath},
      changed,
    } = it;
    await Asset.update(changed, {
      where: {relativePath},
    });
  }
}
