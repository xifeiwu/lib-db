import fs from 'fs';
import {getSequelizeInstKey, getSequelizeOptionsKey} from '../../service';
import {AssetFolder} from '../models';
import {AssetDbConfig} from './types';
import {
  getAssetFullInfoListOfDir,
  AssetInfoFull,
  GetMetaHandlers,
  GetDirAssetOptions,
} from '../../service/external';

export const getDbMetaHandler = (dbConfig: AssetDbConfig) => {
  const getMetaHandler: GetMetaHandlers = async (rootDir: string, globalOptions) => {
    if (!fs.existsSync(rootDir)) {
      throw new Error(`rootDir not exist: ${rootDir}`);
    }
    const {initMetaIfNotExist, getAssetInfoParams, goThroughDirOptions} = globalOptions ?? {};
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
        await resetMeta({getAssetInfoParams, goThroughDirOptions});
      }
    }

    function haveMeta() {
      return Boolean(folder);
    }
    function getKey() {
      return getSequelizeOptionsKey(sequelize.options);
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
      const assetInfoList = await getAssetFullInfoListOfDir(rootDir, options ?? globalOptions);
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
          folderId: folder.id,
        },
        paranoid: false,
      });
      if (!item) {
        item = await Asset.create({
          ...assetInfo,
          folderId: folder.id,
        });
      } else {
        if (item.deletedAt) {
          await item.restore();
        }
        await item.update({
          ...assetInfo,
          folderId: folder.id,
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
          folderId: folder.id,
        },
        paranoid,
        raw: true,
      });
    }

    async function removeItem(relativePath: string) {
      checkMeta();
      const asset = await Asset.findOne({
        where: {relativePath, folderId: folder.id},
      });
      await asset.destroy();
      return asset.toJSON();
    }

    async function saveState() {
      checkMeta();
      return await getAllItems();
    }
    return {
      rootDir,
      getKey,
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
