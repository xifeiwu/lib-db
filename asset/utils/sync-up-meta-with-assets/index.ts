import {applyStateChangeToDb, getAndSaveMetaToDb, getAssetStateChangeByDb} from './db';
import {applyStateChangeToDirMeta, getAndSaveMetaToDir, getAssetStateChangeByDirMeta} from './dir-meta';
import {AssetStateChangeInfo, DBConfig} from '../../types';

export async function getAndSaveMeta(rootDir: string, dbConfig?: DBConfig) {
  if (dbConfig) {
    return getAndSaveMetaToDb(rootDir, dbConfig);
  } else {
    return getAndSaveMetaToDir(rootDir);
  }
}

export async function getAssetStateChange(rootDir: string, dbConfig?: DBConfig) {
  if (dbConfig) {
    return getAssetStateChangeByDb(rootDir, dbConfig);
  } else {
    return getAssetStateChangeByDirMeta(rootDir);
  }
}

export async function applyStateChange(
  rootDir: string,
  stateChangeInfo: AssetStateChangeInfo,
  dbConfig?: DBConfig
) {
  if (dbConfig) {
    return applyStateChangeToDb(rootDir, stateChangeInfo, dbConfig);
  } else {
    return applyStateChangeToDirMeta(rootDir, stateChangeInfo);
  }
}
