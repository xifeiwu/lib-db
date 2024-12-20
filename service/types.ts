/** config for mysql */
export type MysqlDbSource = 'local_explorer_explore' | 'local_project_assist';
export type SqliteDbSource = 'explore' | 'assist';
export type DbSource = MysqlDbSource | SqliteDbSource;
/**
 * Shortcut for Sequelize Options
 */
export interface SequelizeOptionsShortCut {
  /** dbSource will override db source related info */
  dbSource?: DbSource;
  /** modelDir will append to models of sequelize options */
  modelDir?: string[];
}
