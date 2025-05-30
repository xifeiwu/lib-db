import {applyStateChangeToDb, getAndSaveMetaToDb, getAssetStateChangeByDb} from './db';
import {applyStateChangeToDirMeta, getAndSaveMetaToDir, getAssetStateChangeByDirMeta} from './dir-meta';
import {AssetStateChangeInfo} from '../../types';
import {goOnOrNot, logColorful} from '../../../../node';
import {getSequelizeInstKey} from '../../../service';
import {DbConfig} from '../../types/db';

export async function getAndSaveMeta(rootDir: string, dbConfig?: DbConfig) {
  if (dbConfig) {
    return getAndSaveMetaToDb(rootDir, dbConfig);
  } else {
    return getAndSaveMetaToDir(rootDir);
  }
}

export async function getAssetStateChange(rootDir: string, dbConfig?: DbConfig) {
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
    dbConfig?: DbConfig;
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
  if (dbConfig) {
    return applyStateChangeToDb(rootDir, stateChangeInfo, dbConfig);
  } else {
    return applyStateChangeToDirMeta(rootDir, stateChangeInfo);
  }
}

export async function syncUpAssetsChangeToMeta(
  rootDir: string,
  options?: {
    dbConfig?: DbConfig;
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
}
