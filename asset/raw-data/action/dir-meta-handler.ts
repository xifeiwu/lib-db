import fs from 'fs';
import {getSequelizeInstKey} from '../../../service';
import {AssetFolder} from '../../models';
import {AssetInfoFull, GetMetaHandlers, AssetDbConfig, GetDirAssetOptions} from '../../types';
import {
  assetInfoTreeToList,
  getAssetFullInfoListOfDir,
  getMetaDir,
  getMetaFilePath,
  getMetaOfDir,
  saveDirMetaToFile,
} from '../dir-assets';
import {recursiveDeleteFile} from '../../../service/external';

export const getMetaHandlerToDb = (dbConfig: AssetDbConfig) => {
  const getMetaHandler: GetMetaHandlers = async (rootDir: string, options) => {
    const {initMetaIfNotExist} = options ?? {};
    const {AssetFolder, Asset, sequelize} = dbConfig;
    let folder: AssetFolder;
    try {
      let [theFolder] = await AssetFolder.findOrCreate({
        where: {dirname: rootDir},
        defaults: {dirname: rootDir},
      });
      folder = theFolder;
    } catch (err) {
      /** Table not exist or db connection is lost */
      console.error(err);
      if (initMetaIfNotExist) {
        await resetMeta();
      }
    }
    const folderId = folder.id;

    function haveMeta() {
      return Boolean(folder);
    }
    function checkMeta() {
      if (!haveMeta()) {
        throw new Error(`Not found meta, please init it first`);
      }
    }
    function getMetaLocation() {
      return getSequelizeInstKey(sequelize);
    }
    async function resetMeta(options?: GetDirAssetOptions) {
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
    async function cleanUpMeta() {
      for (const Ctor of [Asset, AssetFolder]) {
        await Ctor.sync({force: true});
      }
      return true;
    }
    async function insertOrUpdateItem(assetInfo: AssetInfoFull) {
      checkMeta();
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
      checkMeta();
      return await Asset.findAll({where: filter, raw: true});
    }

    async function getAllItems(options?: {paranoid?: boolean}) {
      checkMeta();
      const {paranoid = true} = options ?? {};
      return Asset.findAll({
        where: {
          folderId,
        },
        paranoid,
        raw: true,
      });
    }

    async function removeItem(relativePath: string) {
      checkMeta();
      const asset = await Asset.findOne({
        where: {relativePath, folderId},
      });
      await asset.destroy();
      return asset.toJSON();
    }

    async function saveState() {
      checkMeta();
      return await getAllItems();
    }
    return {
      getMetaLocation,
      haveMeta,
      resetMeta,
      cleanUpMeta,
      insertOrUpdateItem,
      findItems,
      getAllItems,
      removeItem,
      saveState,
    };
  };
  return getMetaHandler;
};

export const getMetaHandlerToDir: GetMetaHandlers = async (rootDir: string, options) => {
  const {initMetaIfNotExist} = options ?? {};
  let assetInfoList: AssetInfoFull[];

  try {
    const meta = getMetaOfDir(rootDir);
    assetInfoList = assetInfoTreeToList(meta);
  } catch (err) {
    console.error(err);

    if (initMetaIfNotExist) {
      await resetMeta();
    }
  }
  function haveMeta() {
    return Array.isArray(assetInfoList);
  }
  function checkMeta() {
    if (!haveMeta()) {
      throw new Error(`Not found meta, please init it first`);
    }
  }

  function getMetaLocation() {
    return getMetaFilePath(rootDir);
  }

  async function resetMeta(options?: GetDirAssetOptions) {
    assetInfoList = await getAssetFullInfoListOfDir(rootDir, options);
    saveDirMetaToFile(rootDir, assetInfoList, {toNewFile: true});
    return assetInfoList;
  }
  async function cleanUpMeta() {
    assetInfoList = [];
    const metaDir = getMetaDir(rootDir);
    if (fs.existsSync(metaDir)) {
      recursiveDeleteFile(metaDir);
    }
    return true;
  }

  async function insertOrUpdateItem(assetInfo: AssetInfoFull) {
    checkMeta();
    let target = assetInfoList.find(it => it.relativePath === assetInfo.relativePath);
    if (target) {
      Object.entries(assetInfo).forEach(([key, value]) => {
        target[key] = value;
      });
    } else {
      assetInfoList.push(assetInfo);
      target = assetInfo;
    }
    saveState();
    return target;
  }

  async function findItems(filter: Partial<AssetInfoFull>) {
    checkMeta();
    const match = (item: AssetInfoFull) => {
      return Object.entries(filter).every(([key, value]) => {
        return value === item[key];
      });
    };
    return assetInfoList.filter(match);
  }

  async function removeItem(relativePath: string) {
    checkMeta();
    const index = assetInfoList.findIndex(it => it.relativePath === relativePath);
    const item = assetInfoList[index];
    assetInfoList.splice(index, 1);
    saveState();
    return item;
  }

  async function getAllItems(options: {paranoid?: boolean}) {
    checkMeta();
    return assetInfoList;
  }
  async function saveState() {
    checkMeta();
    saveDirMetaToFile(rootDir, assetInfoList);
    return assetInfoList;
  }
  return {
    getMetaLocation,
    haveMeta,
    resetMeta,
    cleanUpMeta,
    insertOrUpdateItem,
    findItems,
    removeItem,
    getAllItems,
    saveState,
  };
};
