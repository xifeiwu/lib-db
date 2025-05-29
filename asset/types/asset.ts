/**
 * Info that can get from asset itself
 */
// export interface AssetInfo {
// }

import {InferAttributes} from 'sequelize';
import {PartialExcept, PickPartial} from '../../service/external';
import {AssetBase} from '../models';

/**
 * shortId is from basename
 */
export type AssetInfoFull = Pick<
  InferAttributes<AssetBase<any>>,
  'sha1' | 'shortId' | 'relativePath' | 'extname' | 'size' | 'modifyDate' | 'changeDate' | 'deletedAt'
>;
export type AssetInfoPartial = PickPartial<AssetInfoFull, 'sha1' | 'shortId'>;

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
