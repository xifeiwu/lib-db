import {applyStateChangeToDb, getAndSaveMetaToDb, getAssetStateChangeByDb} from './db';
import {applyStateChangeToDirMeta, getAndSaveMetaToDir, getAssetStateChangeByDirMeta} from './dir-meta';
import {AssetStateChangeInfo} from '../../types';
import {Sequelize} from 'sequelize';

export async function getAndSaveMeta(rootDir: string, options?: {sequelize: Sequelize}) {
  if (options?.sequelize) {
    return getAndSaveMetaToDb(rootDir, options?.sequelize);
  } else {
    return getAndSaveMetaToDir(rootDir);
  }
}

export async function getAssetStateChange(rootDir: string, options?: {sequelize: Sequelize}) {
  if (options?.sequelize) {
    return getAssetStateChangeByDb(rootDir, options?.sequelize);
  } else {
    return getAssetStateChangeByDirMeta(rootDir);
  }
}

export async function applyStateChange(
  rootDir: string,
  stateChangeInfo: AssetStateChangeInfo,
  options?: {sequelize: Sequelize}
) {
  if (options?.sequelize) {
    return applyStateChangeToDb(rootDir, stateChangeInfo, options?.sequelize);
  } else {
    return applyStateChangeToDirMeta(rootDir, stateChangeInfo);
  }
}
