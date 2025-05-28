import {AssetStateChangeInfo} from '../../types';
import {
  getAssetsPartailInfoListOfDir,
  getActionByStateChange,
  diffAssetInfoList,
  getAssetFullInfoListOfDir,
} from '../../raw-data';
import {AssetFolderBase, AssetParanoid} from '../../models';
import {ModelCtor} from 'sequelize-typescript';

export async function getAndSaveMetaToDb(
  rootDir: string,
  dbConfig: {
    Asset: ModelCtor<AssetParanoid>;
    AssetFolder: ModelCtor<AssetFolderBase>;
  }
) {
  const {Asset, AssetFolder} = dbConfig;
  const assetInfoList = await getAssetFullInfoListOfDir(rootDir);
  const [folder] = await AssetFolder.findOrCreate({where: {dirname: rootDir}, defaults: {dirname: rootDir}});
  await Asset.bulkCreate(assetInfoList.map(it => ({...it, folderId: folder.id})));
}

export async function getAssetStateChangeByDb(
  rootDir: string,
  dbConfig: {
    Asset: ModelCtor<AssetParanoid>;
    AssetFolder: ModelCtor<AssetFolderBase>;
  }
): Promise<AssetStateChangeInfo> {
  const {AssetFolder, Asset} = dbConfig;
  const folder = AssetFolder.findOne({where: {dirname: rootDir}});
  if (!folder) {
    throw new Error(`Can't found folder instance by dirname: ${rootDir}`);
  }
  const initialAssetInfoList = await Asset.findAll({raw: true});
  const latestAssetInfoList = await getAssetsPartailInfoListOfDir(rootDir);
  return {
    initialAssetInfoList,
    latestAssetInfoList,
    stateChange: await diffAssetInfoList(initialAssetInfoList, latestAssetInfoList, {rootDir}),
  };
}

export async function applyStateChangeToDb(
  rootDir: string,
  stateChangeInfo: AssetStateChangeInfo,
  dbConfig: {
    Asset: ModelCtor<AssetParanoid>;
    AssetFolder: ModelCtor<AssetFolderBase>;
  }
) {
  const {Asset, AssetFolder: AssetFolder} = dbConfig;
  const {stateChange} = stateChangeInfo;
  const folder = await AssetFolder.findOne({where: {dirname: rootDir}});
  if (!folder) {
    throw new Error(`Can't found folder instance by dirname: ${rootDir}`);
  }
  const folderId = folder.id;
  const {toAdd, toDelete, toModify} = getActionByStateChange(stateChange);
  if (toAdd.length + toDelete.length + toModify.length === 0) {
    return false;
  }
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
