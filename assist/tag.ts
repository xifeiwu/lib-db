import {SyncOptions} from 'sequelize';
import {Tag} from '../models';

export function syncTableTag(options?: SyncOptions) {
  return Tag.sync(options);
}
