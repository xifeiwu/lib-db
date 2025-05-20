/**
 * Info that can get from asset itself
 */
// export interface AssetInfo {
// }

import {InferAttributes} from 'sequelize';
import {Asset} from '../models';
import {PickPartial} from '../../service/external';

export type AssetInfo = PickPartial<
  Pick<
    InferAttributes<Asset<any>>,
    'id' | 'shortId' | 'relativePath' | 'extname' | 'size' | 'modifyDate' | 'changeDate'
  >,
  'id'
>;

export type IdToAssetInfo = Record<string, AssetInfo | Array<AssetInfo>>;

export interface GetAssetInfoOptions {
  /** recalculate id or not */
  reCalcId?: boolean;
  /** append short id to filename or not */
  appendIdToFile?: boolean;
}
