import {ModelCtor} from 'sequelize-typescript';
import {AssetFolderBase, AssetParanoid} from '../../models';
import {applyStateChangeToDb, getAndSaveMetaToDb, getAssetStateChangeByDb} from './db';
import {applyStateChangeToDirMeta, getAndSaveMetaToDir, getAssetStateChangeByDirMeta} from './dir-meta';
import {AssetStateChangeInfo} from '../../types';

export async function getAndSaveMeta(
  rootDir: string,
  dbConfig?: {
    Asset: ModelCtor<AssetParanoid>;
    AssetFolder: ModelCtor<AssetFolderBase>;
  }
) {
  if (dbConfig) {
    return getAndSaveMetaToDb(rootDir, dbConfig);
  } else {
    return getAndSaveMetaToDir(rootDir);
  }
}

export async function getAssetStateChange(
  rootDir: string,
  dbConfig?: {
    Asset: ModelCtor<AssetParanoid>;
    AssetFolder: ModelCtor<AssetFolderBase>;
  }
) {
  if (dbConfig) {
    return getAssetStateChangeByDb(rootDir, dbConfig);
  } else {
    return getAssetStateChangeByDirMeta(rootDir);
  }
}

export async function applyStateChange(
  rootDir: string,
  stateChangeInfo: AssetStateChangeInfo,
  dbConfig?: {
    Asset: ModelCtor<AssetParanoid>;
    AssetFolder: ModelCtor<AssetFolderBase>;
  }
) {
  if (dbConfig) {
    return applyStateChangeToDb(rootDir, stateChangeInfo, dbConfig);
  } else {
    return applyStateChangeToDirMeta(rootDir, stateChangeInfo);
  }
}
