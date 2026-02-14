import fs from 'fs';
import {getSequelizeInstKey, getSequelizeOptionsKey} from '../../service';
import {AssetFolder} from '../models';
import {AssetDbConfig} from './types';
import {
  getAssetFullInfoListOfDir,
  AssetInfoFull,
  GetMetaHandlers,
  GetDirAssetOptions,
  goOnOrNot,
} from '../../service/external';
import {
  AssetListMeta,
  CreateOrUpdateItemOptions,
  assetInfoTreeToList,
  getAssetFullInfoTreeMeta,
} from '../../../node/lib/assets-manage';

export const getDbMetaHandler = (dbConfig: AssetDbConfig) => {
  const getMetaHandler: GetMetaHandlers = async (rootDir: string, globalOptions) => {
    if (!fs.existsSync(rootDir)) {
      throw new Error(`rootDir not exist: ${rootDir}`);
    }
    const {getAssetInfoParams, goThroughDirOptions} = globalOptions ?? {};
    const {AssetFolder, Asset, sequelize} = dbConfig;
    let folder: AssetFolder;
    let meta: AssetListMeta;

    // function haveMeta() {
    //   return Boolean(folder);
    // }
    function getKey() {
      return getSequelizeOptionsKey(sequelize.options);
    }
    async function getMeta() {
      try {
        let [theFolder] = await AssetFolder.findOrCreate({
          where: {dirname: rootDir},
          defaults: {dirname: rootDir},
        });
        folder = theFolder;
      } catch (err) {
        /** Ignore error */
      }
      if (!folder) {
        if (
          !(await goOnOrNot({
            tips: [`Meta not found for dir: ${rootDir}, do you want to create it now?`],
            style: {color: 'red'},
            defaultValue: true,
          }))
        ) {
          throw new Error(`Meta not found, and user not want to create it`);
        }
        // meta.assetInfoList = await resetMeta({getAssetInfoParams, goThroughDirOptions});
      }
      // updateMeta({newValue: result});
      return meta;
      // if (!haveMeta()) {
      //   throw new Error(`Not found meta, please init it first`);
      // }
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
      meta = {
        rootDir,
        assetInfoList,
      };
      // const results = await Asset.bulkCreate(assetInfoList.map(it => ({...it, folderId: folder.id})));
      return meta;
    }
    async function cleanUpMeta() {
      for (const Ctor of [Asset, AssetFolder]) {
        await Ctor.sync({force: true});
      }
      return true;
    }
    async function createOrUpdateItem(options: CreateOrUpdateItemOptions) {
      const {info, prevInfo} = options;
      const relativePath = prevInfo?.relativePath ?? info.relativePath;
      const where = {
        relativePath,
        folderId: folder.id,
      };
      // checkMeta();
      let item = await Asset.findOne({where, paranoid: false});
      if (!item) {
        item = await Asset.create({...info, folderId: folder.id});
      } else {
        if (item.deletedAt) {
          await item.restore();
        }
        await item.update({...info, folderId: folder.id});
      }

      return item.toJSON() as AssetInfoFull;
    }
    async function createItem(info: AssetInfoFull) {
      const item = await Asset.create({...info, folderId: folder.id});
      return item.toJSON() as AssetInfoFull;
    }
    async function createItems(infoList: AssetInfoFull[]) {
      const results: AssetInfoFull[] = [];
      for (const info of infoList) {
        const result = await createItem(info);
        results.push(result);
      }
      return results;
    }
    async function updateItem(item: CreateOrUpdateItemOptions) {
      const {info, prevInfo} = item;
      const relativePath = prevInfo?.relativePath ?? info.relativePath;
      const where = {
        relativePath,
        folderId: folder.id,
      };
      const result = await createOrUpdateItem(item);
      return result;
    }
    async function updateItems(items: CreateOrUpdateItemOptions[]) {
      const results: AssetInfoFull[] = [];
      for (const item of items) {
        const result = await updateItem(item);
        results.push(result);
      }
      return results;
    }

    // TODO: optimize this function
    async function createOrUpdateItems(items: CreateOrUpdateItemOptions[]) {
      // checkMeta();
      const results: AssetInfoFull[] = [];
      for (const item of items) {
        const result = await createOrUpdateItem(item);
        results.push(result);
      }
      return results;
    }

    async function findItems(filter: Partial<AssetInfoFull>) {
      getMeta();
      return await Asset.findAll({where: filter, raw: true});
    }

    async function getAllItems(options?: {paranoid?: boolean}) {
      getMeta();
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
      getMeta();
      const asset = await Asset.findOne({
        where: {relativePath, folderId: folder.id},
      });
      await asset.destroy();
      return asset.toJSON();
    }

    async function removeItems(relativePathList: string[]) {
      getMeta();
      const results: AssetInfoFull[] = [];
      for (const relativePath of relativePathList) {
        const result = await removeItem(relativePath);
        results.push(result);
      }
      return results;
    }

    async function saveState() {
      getMeta();
      return await getAllItems();
    }
    return {
      rootDir,
      getKey,
      getMeta,
      getMetaLocation,
      resetMeta,
      cleanUpMeta,
      createOrUpdateItem,
      createOrUpdateItems,
      createItem,
      createItems,
      updateItem,
      updateItems,
      findItems,
      getAllItems,
      removeItem,
      removeItems,
      saveState,
    };
  };
  return getMetaHandler;
};
