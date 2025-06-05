import {AssetFolder} from '../../models';
import {AssetInfoFull, GetMetaHandler, AssetDbConfig, GetDirAssetOptions} from '../../types';
import {assetInfoTreeToList, getAssetFullInfoListOfDir, getMetaOfDir, saveDirMetaToFile} from '../dir-assets';

export const getMetaHandlerToDb = (dbConfig: AssetDbConfig) => {
  const getMetaHandler: GetMetaHandler = async (rootDir: string) => {
    const {AssetFolder, Asset} = dbConfig;
    let folder: AssetFolder;
    try {
      let [theFolder] = await AssetFolder.findOrCreate({
        where: {dirname: rootDir},
        defaults: {dirname: rootDir},
      });
      folder = theFolder;
    } catch (err) {
      console.error(err);
      await reInitMeta();
    }
    const folderId = folder.id;

    async function reInitMeta(options?: GetDirAssetOptions) {
      const assetInfoList = await getAssetFullInfoListOfDir(rootDir, options);
      for (const Ctor of [AssetFolder, Asset]) {
        await Ctor.sync();
      }
      const [theFolder] = await AssetFolder.findOrCreate({
        where: {dirname: rootDir},
        defaults: {dirname: rootDir},
      });
      folder = theFolder;
      await Asset.destroy({
        where: {
          folderId: folder.id,
        },
        force: true,
      });
      await Asset.bulkCreate(assetInfoList.map(it => ({...it, folderId: folder.id})));
      return assetInfoList;
    }
    async function insertOrUpdateItem(assetInfo: AssetInfoFull) {
      let item = await Asset.findOne({
        where: {
          relativePath: assetInfo.relativePath,
          folderId,
        },
        paranoid: false,
      });
      if (!item) {
        item = await Asset.create({
          ...assetInfo,
          folderId,
        });
      } else {
        if (item.deletedAt) {
          await item.restore();
        }
        await item.update({
          ...assetInfo,
          folderId,
        });
      }

      return item.toJSON();
    }

    async function findItems(filter: Partial<AssetInfoFull>) {
      return await Asset.findAll({where: filter});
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
    return {reInitMeta, insertOrUpdateItem, findItems, removeItem, getItems, saveState};
  };
  return getMetaHandler;
};

export const getMetaHandlerToDir: GetMetaHandler = async (rootDir: string) => {
  let assetInfoList: AssetInfoFull[] = [];

  try {
    const meta = getMetaOfDir(rootDir);
    assetInfoList = assetInfoTreeToList(meta);
  } catch (err) {
    console.error(err);
    await reInitMeta();
  }

  async function reInitMeta(options?: GetDirAssetOptions) {
    assetInfoList = await getAssetFullInfoListOfDir(rootDir, options);
    saveDirMetaToFile(rootDir, assetInfoList, {toNewFile: true});
    return assetInfoList;
  }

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

  async function findItems(filter: Partial<AssetInfoFull>) {
    const match = (item: AssetInfoFull) => {
      return Object.entries(filter).every(([key, value]) => {
        return value === item[key];
      });
    };
    return assetInfoList.filter(match);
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
  return {reInitMeta, insertOrUpdateItem, findItems, removeItem, getItems, saveState};
};
