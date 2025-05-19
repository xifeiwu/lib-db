import {SyncOptions} from 'sequelize';
import {Level} from '../models';

export function syncLevelTables(options?: SyncOptions) {
  return Level.sync(options);
}
