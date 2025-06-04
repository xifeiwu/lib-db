import {AssetInfoFull, CopyAction, GetMetaHandler, SyncUpAssetAction} from '../../../types';
import {assetInfoTreeToList, getMetaOfDir, getPartialAssetInfo, saveDirMetaToFile} from '../../../raw-data';
import {AssetDbConfig} from '../../../types';

export const getMetaHandlerToDb = (dbConfig: AssetDbConfig) => {
  const getMetaHandler: GetMetaHandler = async (rootDir: string) => {
    const {AssetFolder, Asset} = dbConfig;
    const folder = await AssetFolder.findOne({where: {dirname: rootDir}});
    if (!folder) {
      throw new Error(`Can't found folder instance by dirname: ${rootDir}`);
    }
    const folderId = folder.id;
    async function insertOrUpdateItem(assetInfo: AssetInfoFull) {
      const item = await Asset.findOne({
        where: {
          relativePath: assetInfo.relativePath,
          folderId,
        },
      });
      if (item) {
        await item.update({
          ...assetInfo,
          folderId,
        });
        return item.toJSON();
      } else {
        const asset = await Asset.create({
          ...assetInfo,
          folderId,
        });
        return asset.toJSON();
      }
    }
    async function removeItem(relativePath: string) {
      const asset = await Asset.findOne({
        where: {relativePath, folderId},
      });
      await asset.destroy();
      return asset.toJSON();
    }
    async function getItems() {
      return Asset.findAll({
        where: {
          folderId,
        },
      });
    }
    async function saveState() {
      return await getItems();
    }
    return {insertOrUpdateItem, removeItem, getItems, saveState};
  };
  return getMetaHandler;
};

export const getMetaHandlerToDir: GetMetaHandler = async (rootDir: string) => {
  const meta = getMetaOfDir(rootDir);
  const assetInfoList = assetInfoTreeToList(meta);

  async function insertOrUpdateItem(assetInfo: AssetInfoFull) {
    const item = assetInfoList.find(it => it.relativePath === assetInfo.relativePath);
    if (item) {
      Object.entries(assetInfo).forEach(([key, value]) => {
        item[key] = value;
      });
      return item;
    } else {
      assetInfoList.push(assetInfo);
      return assetInfo;
    }
  }
  async function removeItem(relativePath: string) {
    const index = assetInfoList.findIndex(it => it.relativePath === relativePath);
    const item = assetInfoList[index];
    assetInfoList.splice(index, 1);
    return item;
  }
  async function getItems() {
    return assetInfoList;
  }
  async function saveState() {
    saveDirMetaToFile(rootDir, assetInfoList);
    return assetInfoList;
  }
  return {insertOrUpdateItem, removeItem, getItems, saveState};
};
