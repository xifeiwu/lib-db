import {SyncOptions} from 'sequelize';
import {Asset} from '../models';

export function syncAssetsTables(options?: SyncOptions) {
  return Asset.sync(options);
}
