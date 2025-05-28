import {ModelCtor} from 'sequelize-typescript';
import {PartialExcept} from '../../service/external';
import {AssetFolderBase, AssetParanoid} from '../models';
import {AssetInfoFull, AssetInfoPartial, ShortIdToAssetInfo} from './asset';

export interface DBConfig {
  Asset: ModelCtor<AssetParanoid>;
  AssetFolder: ModelCtor<AssetFolderBase>;
}

export interface DirAssetsStateChange {
  added: AssetInfoFull[];
  copied: {
    from: AssetInfoFull;
    to: AssetInfoFull;
  }[];
  moved: {
    from: AssetInfoFull;
    to: AssetInfoFull;
  }[];
  modified: {
    from: AssetInfoFull;
    to: AssetInfoFull;
    changed: Partial<AssetInfoFull>;
  }[];
  deleted: AssetInfoFull[];
}

export interface AssetStateChangeInfo {
  initialAssetInfoList: AssetInfoFull[];
  latestAssetInfoList: AssetInfoPartial[];
  stateChange: DirAssetsStateChange;
}

/**
 * What should do to import new assets from dir to target dir
 */
export interface ImportNewAssetsAction {
  canAdd: ShortIdToAssetInfo;
  duplcated: Record<string, {from: AssetInfoFull[]; to?: AssetInfoFull[]}>;
  deletedOnTarget: Record<string, {from: AssetInfoFull[]; to?: AssetInfoFull[]}>;
}

type AssetInfoGetFromCopy = PartialExcept<Partial<AssetInfoFull>, 'sha1' | 'shortId' | 'relativePath'>;
export interface CopyAction {
  from: {
    rootDir: string;
    asset: AssetInfoFull;
  };
  to: {
    rootDir: string;
    asset: AssetInfoGetFromCopy;
  };
}

export interface SyncUpAssetAction {
  copyFile: Array<CopyAction>;
  moveFile: Array<CopyAction>;
  deleteFile: Array<string>;
}
