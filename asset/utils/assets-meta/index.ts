import fs from 'fs';
import {ActionToAssetsAndMeta, AssetInfoFull, AssetStateChangeInfo, GetMetaHandler} from '../../types';
import {goOnOrNot, logColorful} from '../../../../node';
import {getSequelizeInstKey} from '../../../service';
import {AssetDbConfig} from '../../types/db';
import {
  assetInfoTreeToList,
  doActionToAssetsAndMeta,
  getAssetFullInfoListOfDir,
  getAssetFullInfoTreeOfDir,
  getAssetsPartailInfoListOfDir,
  getMetaFilePath,
  getMetaHandlerToDb,
  getMetaHandlerToDir,
  getMetaOfDir,
  saveDirMetaToFile,
} from '../../raw-data';
import {diffAssetInfoList} from './service';

export async function initAssetMeta(rootDir: string, dbConfig?: AssetDbConfig) {
  if (dbConfig) {
    const {AssetFolder, Asset} = dbConfig;
    const assetInfoList = await getAssetFullInfoListOfDir(rootDir);
    for (const Ctor of [AssetFolder, Asset]) {
      await Ctor.sync();
    }
    const [folder] = await AssetFolder.findOrCreate({
      where: {dirname: rootDir},
      defaults: {dirname: rootDir},
    });
    await Asset.bulkCreate(assetInfoList.map(it => ({...it, folderId: folder.id})));
  } else {
    const infoTree = await getAssetFullInfoTreeOfDir(rootDir);
    saveDirMetaToFile(rootDir, infoTree);
  }
}

export async function getAssetStateChange(rootDir: string, dbConfig?: AssetDbConfig) {
  let assetInfoListMeta: AssetInfoFull[] = [];
  let latestAssetInfoList: AssetInfoFull[] = await getAssetsPartailInfoListOfDir(rootDir);
  if (dbConfig) {
    const {AssetFolder, Asset} = dbConfig;
    const folder = await AssetFolder.findOne({where: {dirname: rootDir}});
    if (!folder) {
      throw new Error(`Can't found folder instance by dirname: ${rootDir}`);
    }
    const folderId = folder.id;
    assetInfoListMeta = await Asset.findAll({where: {folderId}, raw: true});
  } else {
    const meta = getMetaOfDir(rootDir);
    assetInfoListMeta = assetInfoTreeToList(meta);
  }
  return {
    assetInfoListMeta,
    latestAssetInfoList,
    stateChange: await diffAssetInfoList(assetInfoListMeta, latestAssetInfoList, {rootDir}),
  };
}

export async function applyStateChange(
  rootDir: string,
  stateChangeInfo: AssetStateChangeInfo,
  options?: {
    dbConfig?: AssetDbConfig;
    needConfirm?: boolean;
  }
) {
  const {dbConfig, needConfirm = true} = options ?? {};
  const {stateChange} = stateChangeInfo;
  if (needConfirm) {
    logColorful({}, stateChange);
    await goOnOrNot({
      tips: [
        `Will apply these state change to asset meta(${
          dbConfig?.sequelize ? getSequelizeInstKey(dbConfig.sequelize) : rootDir
        })`,
      ],
      style: {color: 'red'},
      defaultValue: true,
    });
  }
  if (!stateChange.isNeedAction) {
    return false;
  }
  const {added = [], copied = [], moved = [], modified = [], deleted = []} = stateChange;
  const allActions: ActionToAssetsAndMeta = {copyFiles: [], moveFiles: [], deleteFiles: []};
  allActions.copyFiles.push(
    ...added.map(it => {
      return {
        from: {
          rootDir,
          asset: it,
        },
        to: {
          rootDir,
          asset: it,
        },
      };
    }),
    ...[...copied, ...modified].map(it => {
      const {from, to} = it;
      return {
        from: {
          rootDir,
          asset: from,
        },
        to: {
          rootDir,
          asset: to,
        },
      };
    })
  );
  allActions.moveFiles.push(
    ...moved.map(it => {
      const {from, to} = it;
      return {
        from: {
          rootDir,
          asset: from,
        },
        to: {
          rootDir,
          asset: to,
        },
      };
    })
  );
  allActions.deleteFiles.push(...deleted.map(it => it.relativePath));

  const getMetaHandler: GetMetaHandler = dbConfig ? getMetaHandlerToDb(dbConfig) : getMetaHandlerToDir;
  await doActionToAssetsAndMeta(rootDir, {allActions, getMetaHandler, notChangeAsset: true});
}

async function syncUpAssetsChangeToMeta(
  rootDir: string,
  options?: {
    dbConfig?: AssetDbConfig;
    needConfirm?: boolean;
  }
) {
  const {dbConfig, needConfirm} = options ?? {};
  const stateChangeInfo = await getAssetStateChange(rootDir, dbConfig);
  if (!stateChangeInfo.stateChange.isNeedAction) {
    return false;
  }
  if (needConfirm) {
    logColorful({}, stateChangeInfo.stateChange);
    await goOnOrNot({
      tips: [`Are you sure to apply state change above?`],
      style: {color: 'red'},
      defaultValue: true,
    });
  }
  await applyStateChange(rootDir, stateChangeInfo, options);
  return true;
}

export async function makeSureMetaIsUptodate(
  rootDir: string,
  options?: {
    dbConfig?: AssetDbConfig;
    needConfirm?: boolean;
  }
) {
  let initMeta = false;
  if (options?.dbConfig) {
    const {AssetFolder} = options.dbConfig;
    const folder = await AssetFolder.findOne({where: {dirname: rootDir}});
    if (!folder) {
      initMeta = true;
    }
  } else {
    const metaFile = getMetaFilePath(rootDir);
    if (!fs.existsSync(metaFile)) {
      initMeta = true;
    }
  }
  if (initMeta) {
    return await initAssetMeta(rootDir, options?.dbConfig);
  } else {
    await syncUpAssetsChangeToMeta(rootDir, options);
  }
}
