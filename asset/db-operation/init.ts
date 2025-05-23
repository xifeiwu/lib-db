import {SyncOptions} from 'sequelize';
import {AssetBase} from '../models';

export function syncAssetsTables(options?: SyncOptions) {
  return AssetBase.sync(options);
}
