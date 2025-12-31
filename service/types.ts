import {SequelizeOptions} from 'sequelize-typescript';

/** config for mysql */
export type MysqlDbSource = 'local_explorer_explore' | 'local_explorer_employees' | 'local_project_assist' | 'local_portaldb_lion';
export type SqliteDbSource = 'explore' | 'asset' | 'assist';
export type DbSource = MysqlDbSource | SqliteDbSource;
/**
 * Shortcut for Sequelize Options
 */
export interface SequelizeOptionsShortCut {
  /** dbSource will override db source related info */
  dbSource?: DbSource;
  /**
   * models will append to models of sequelize options
   * if the type is string, will append glob as suffix.
   */
  models?: SequelizeOptions['models'];
}
