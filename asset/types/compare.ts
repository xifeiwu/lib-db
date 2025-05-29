import {ModelCtor} from 'sequelize-typescript';
import {PartialExcept} from '../../service/external';
import {AssetFolder, Asset} from '../models';
import {AssetInfoFull, AssetInfoPartial, ShortIdToAssetInfo} from './asset';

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
  isNeedAction: boolean;
}

export interface AssetStateChangeInfo {
  assetInfoListMeta: AssetInfoFull[];
  latestAssetInfoList: AssetInfoPartial[];
  stateChange: DirAssetsStateChange;
}

/**
 * What should do to import new assets from dir to target dir
 */
export interface ImportNewAssetsAction {
  toAdd: ShortIdToAssetInfo;
  duplcated: Record<string, {from: AssetInfoFull[]; to?: AssetInfoFull[]}>;
  deletedOnTarget: Record<string, {from: AssetInfoFull[]; to?: AssetInfoFull[]}>;
  isNeedAction: boolean;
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
  copyFiles: Array<CopyAction>;
  moveFiles: Array<CopyAction>;
  deleteFiles: Array<string>;
  isNeedAction: boolean;
}
