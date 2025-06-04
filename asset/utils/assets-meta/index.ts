import fs from 'fs';
import {ininAssetMetaToDb, getAssetStateChangeByDb} from './db';
import {ininAssetMetaToDir, getAssetStateChangeByDirMeta} from './dir-meta';
import {ActionToAssetsAndMeta, AssetStateChangeInfo, GetMetaHandler} from '../../types';
import {goOnOrNot, logColorful} from '../../../../node';
import {getSequelizeInstKey} from '../../../service';
import {AssetDbConfig} from '../../types/db';
import {
  doActionToAssetsAndMeta,
  getMetaFilePath,
  getMetaHandlerToDb,
  getMetaHandlerToDir,
} from '../../raw-data';

export async function initAssetMeta(rootDir: string, dbConfig?: AssetDbConfig) {
  if (dbConfig) {
    return ininAssetMetaToDb(rootDir, dbConfig);
  } else {
    return ininAssetMetaToDir(rootDir);
  }
}

export async function getAssetStateChange(rootDir: string, dbConfig?: AssetDbConfig) {
  if (dbConfig) {
    return getAssetStateChangeByDb(rootDir, dbConfig);
  } else {
    return getAssetStateChangeByDirMeta(rootDir);
  }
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

export async function syncUpAssetsChangeToMeta(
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
