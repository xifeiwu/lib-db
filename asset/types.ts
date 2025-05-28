/**
 * Info that can get from asset itself
 */
// export interface AssetInfo {
// }

import {InferAttributes} from 'sequelize';
import {PartialExcept, PickPartial} from '../service/external';
import {AssetBase} from './models';

/**
 * shortId is from basename
 */
export type AssetInfoFull = Pick<
  InferAttributes<AssetBase<any>>,
  'sha1' | 'shortId' | 'relativePath' | 'extname' | 'size' | 'modifyDate' | 'changeDate' | 'deletedAt'
>;
export type AssetInfoPartial = PickPartial<AssetInfoFull, 'sha1' | 'shortId'>;

/**
 * Describe all asset info of dir in tree format
 */
// export type AssetMeta = DirAssetMeta | AssetInfoFull;
export type DirAssetTree = {
  rootDir?: string;
  relativePath: string;
  children?: Array<DirAssetTree | AssetInfoFull>;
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
export interface AssetStateChangeInfo {
  initialAssetInfoList: AssetInfoFull[];
  latestAssetInfoList: AssetInfoPartial[];
  stateChange: DirAssetsStateChange;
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
