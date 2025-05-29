import {applyStateChangeToDb, getAndSaveMetaToDb, getAssetStateChangeByDb} from './db';
import {applyStateChangeToDirMeta, getAndSaveMetaToDir, getAssetStateChangeByDirMeta} from './dir-meta';
import {AssetStateChangeInfo} from '../../types';
import {goOnOrNot, logColorful} from '../../../../node';
import {getSequelizeInstKey} from '../../../service';
import {Sequelize} from 'sequelize-typescript';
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
    // sequelize: Sequelize;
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
