/**
 * Info that can get from asset itself
 */
// export interface AssetInfo {
// }

import {InferAttributes} from 'sequelize';
import {PickPartial} from '../service/external';
import {AssetBase} from './models';

/**
 * shortId is from basename
 */
export type FullAssetInfo = Pick<
  InferAttributes<AssetBase<any>>,
  'id' | 'shortId' | 'relativePath' | 'extname' | 'size' | 'modifyDate' | 'changeDate'
>;
export type AssetInfo = PickPartial<FullAssetInfo, 'id'>;

export type IdToAssetInfo = Record<string, AssetInfo | Array<AssetInfo>>;

export interface GetAssetInfoParams {
  /** try use fullPath first, if fullPath is undefined, join rootDir and relativePath */
  fullPath?: string;
  relativePath?: string;
  rootDir?: string;
  /** recalculate id or not */
  reCalcId?: boolean;
  /** append short id to filename or not */
  appendShortId?: boolean;
}

export interface NewAssetsCanAdd {
  [shortId: string]: Required<AssetInfo>;
}

/** Duplicate info during process of import new assets */
export interface NewAssetDuplicated {
  [shortId: string]: {
    /** Identify whether files duplicated by db record or by other assets */
    db?: AssetBase;
    files: AssetInfo[];
  };
}
export interface NewAssetDeleted {
  [shortId: string]: {
    db: AssetBase;
    files: AssetInfo[];
  };
}

export interface ImportNewAssetsAnalysis {
  canAdd: NewAssetsCanAdd;
  duplcated: NewAssetDuplicated;
  // Deleted on db
  deletedOnDb: NewAssetDeleted;
}

export type GetFileIdOptions = GetAssetInfoParams;

export interface AssetsShouldUpdate {
  [shortId: string]: {
    db: InferAttributes<AssetBase>;
    file: AssetInfo;
    diff: Partial<AssetInfo>;
  };
}
export interface AssetsShouldDeleted {
  [shortId: string]: InferAttributes<AssetBase>;
}
/** Structure to describ duplicated assets */
export interface AssetDuplicated {
  /** The first one of FileInfo array is the one will/already saved on db */
  [shortId: string]: AssetInfo[];
}
/**
 * What action shold be done on db for syncup
 */
export interface SyncUpAnalysis {
  shouldAdd: NewAssetsCanAdd;
  shouldUpdate: AssetsShouldUpdate;
  shouldDeleted: AssetsShouldDeleted;
  duplcated: AssetDuplicated;
}
