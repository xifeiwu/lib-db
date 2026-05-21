import fs from 'fs';
import {getSequelizeOptionsKey} from '../../service';
import {DbMetaHandlerConfig} from './types';
import {
  getAssetFullInfoListOfDir,
  AssetInfoFull,
  GetMetaHandlers,
  goOnOrNot,
  GetDirAssetOptions,
} from '../../service/external';
import {CreateOrUpdateItemOptions} from '../../../node/lib/assets-management';
import type {AssetFolderBase} from '../service';

export const getDbMetaHandler = (dbConfig: DbMetaHandlerConfig) => {
  const {reset, runDirectly, initMetaOptions} = dbConfig;
  const getMetaHandler: GetMetaHandlers = async (rootDir: string) => {
    if (!fs.existsSync(rootDir)) {
      throw new Error(`rootDir not exist: ${rootDir}`);
    }
    const {Folder, Asset, sequelize} = dbConfig;
    let folder: AssetFolderBase;

    function getKey() {
      return getSequelizeOptionsKey(sequelize.options);
    }
    async function resetMeta(options?: GetDirAssetOptions) {
      const assetInfoList = await getAssetFullInfoListOfDir(rootDir, options);
      for (const Ctor of [Folder, Asset]) {
        /** Create table if not exist */
        await Ctor.sync();
      }
      const [theFolder] = await Folder.findOrCreate({
        where: {fullpath: rootDir},
        defaults: {fullpath: rootDir},
      });
      folder = theFolder;
      await Asset.destroy({
        where: {
          folderId: folder.id,
        },
        force: true,
      });
      await Asset.bulkCreate(assetInfoList.map(it => ({...it, folderId: folder.id})));
      return {assetInfoList, rootDir};
    }

    async function initMeta(options?: GetDirAssetOptions) {
      try {
        let [theFolder] = await Folder.findOrCreate({
          where: {fullpath: rootDir},
          defaults: {fullpath: rootDir},
        });
        folder = theFolder;
      } catch (err) {
        /** Ignore error */
      }
      if (!folder) {
        if (
          runDirectly !== true &&
          !(await goOnOrNot({
            tips: [`Meta not found for dir: ${rootDir}, do you want to create it now?`],
            style: {color: 'red'},
            defaultValue: true,
          }))
        ) {
          throw new Error(`Meta not found, and user not want to create it`);
        }
        await resetMeta(options);
      }
    }
    async function initOrResetMeta(options?: GetDirAssetOptions) {
      if (reset) {
        await resetMeta(options ?? initMetaOptions);
      } else {
        await initMeta(options ?? initMetaOptions);
      }
    }

    async function getMeta(options?: GetDirAssetOptions) {
      return {
        rootDir,
        assetInfoList: await getItemList(),
      };
    }

    async function cleanUpMeta() {
      for (const Ctor of [Asset, Folder]) {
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

    // TODO: optimize this function
    async function createOrUpdateItems(items: CreateOrUpdateItemOptions[]) {
      const results: AssetInfoFull[] = [];
      for (const item of items) {
        const result = await createOrUpdateItem(item);
        results.push(result);
      }
      return results;
    }

    async function createItem(info: AssetInfoFull) {
      const item = await Asset.create({...info, folderId: folder.id});
      return item.toJSON() as AssetInfoFull;
    }
    async function createItems(infoList: AssetInfoFull[]) {
      const results: AssetInfoFull[] = [];
      const items = await Asset.bulkCreate(infoList.map(it => ({...it, folderId: folder.id})));
      return items.map(it => it.toJSON() as AssetInfoFull);
    }
    async function updateItem(options: CreateOrUpdateItemOptions) {
      const result = await createOrUpdateItem(options);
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

    async function findItems(filter: Partial<AssetInfoFull>) {
      return await Asset.findAll({where: filter, raw: true});
    }

    async function getItemList(options?: {paranoid?: boolean}) {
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
      const asset = await Asset.findOne({
        where: {relativePath, folderId: folder.id},
      });
      await asset.destroy();
      return asset.toJSON();
    }

    async function removeItems(relativePathList: string[]) {
      const results: AssetInfoFull[] = [];
      for (const relativePath of relativePathList) {
        const result = await removeItem(relativePath);
        results.push(result);
      }
      return results;
    }

    await initOrResetMeta();
    return {
      rootDir,
      getKey,
      getMeta,
      cleanUpMeta,
      createOrUpdateItem,
      createOrUpdateItems,
      createItem,
      createItems,
      updateItem,
      updateItems,
      findItems,
      getItemList,
      removeItem,
      removeItems,
    };
  };
  return getMetaHandler;
};
