import {SyncOptions} from 'sequelize';
import {DataTypeExploreOnMysql, DataTypeExploreOnSqlite} from '../models';

export function syncTableDataTypeExploreOnMysql(options?: SyncOptions) {
  return DataTypeExploreOnMysql.sync(options);
}
export function syncTableDataTypeExploreOnSqlite(options?: SyncOptions) {
  return DataTypeExploreOnSqlite.sync(options);
}
