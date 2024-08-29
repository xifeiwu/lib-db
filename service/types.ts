/** config for mysql */
export type MysqlDbSource = 'local_explorer_explore';
export type SqliteDbSource = 'explore';
export type DbSource = MysqlDbSource | SqliteDbSource;
export interface SequelizeCustomizedConfig {
  dbSource?: DbSource;
  modelDir?: string;
}
