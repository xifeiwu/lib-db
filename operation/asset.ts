import {SyncOptions} from 'sequelize';
import {Asset} from '../models';

export function syncTableAsset(options?: SyncOptions) {
  return Asset.sync(options);
}
