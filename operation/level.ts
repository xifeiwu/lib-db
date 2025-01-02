import {SyncOptions} from 'sequelize';
import {Level} from '../models';

export function syncTableLevel(options?: SyncOptions) {
  return Level.sync(options);
}
