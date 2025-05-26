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
export type AssetInfoFull = Pick<
  InferAttributes<AssetBase<any>>,
  'sha1' | 'shortId' | 'relativePath' | 'extname' | 'size' | 'modifyDate' | 'changeDate'
>;
export type AssetInfoPartial = PickPartial<AssetInfoFull, 'sha1' | 'shortId'>;

/**
 * Describe all asset info of dir in tree format
 */
// export type AssetMeta = DirAssetMeta | AssetInfoFull;
export type DirAssetMeta = {
  rootDir?: string;
  relativePath: string;
  children: Array<DirAssetMeta | AssetInfoFull>;
};

export type ShortIdToAssetInfo = Record<string, AssetInfoFull | AssetInfoFull[]>;

/**
 * @deprecated by ShortIdToAssetInfo
 */
export type IdToAssetInfo = Record<string, AssetInfoPartial | Array<AssetInfoPartial>>;

export interface GetAssetInfoParams {
  /** try use fullPath first, if fullPath is undefined, join rootDir and relativePath */
  relativePath: string;
  rootDir: string;
  /** recalculate id or not */
  reCalcId?: boolean;
  /** append short id to filename or not */
  appendShortId?: boolean;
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

export interface NewAssetsCanAdd {
  [shortId: string]: Required<AssetInfoPartial>;
}

/** Duplicate info during process of import new assets */
export interface NewAssetDuplicated {
  [shortId: string]: {
    /** Identify whether files duplicated by db record or by other assets */
    db?: AssetBase;
    files: AssetInfoPartial[];
  };
}
export interface NewAssetDeleted {
  [shortId: string]: {
    db: AssetBase;
    files: AssetInfoPartial[];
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
    file: AssetInfoPartial;
    diff: Partial<AssetInfoPartial>;
  };
}
export interface AssetsShouldDeleted {
  [shortId: string]: InferAttributes<AssetBase>;
}
/** Structure to describ duplicated assets */
export interface AssetDuplicated {
  /** The first one of FileInfo array is the one will/already saved on db */
  [shortId: string]: AssetInfoPartial[];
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
