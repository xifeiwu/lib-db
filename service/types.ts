/** config for mysql */
export type MysqlDbSource = 'local_explorer_explore' | 'local_project_assist';
export type SqliteDbSource = 'explore' | 'assist';
export type DbSource = MysqlDbSource | SqliteDbSource;
export interface SequelizeCustomizedConfig {
  dbSource?: DbSource;
  modelDir?: string;
}
