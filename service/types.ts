import {SequelizeOptions} from 'sequelize-typescript';

/** config for mysql */
export type MysqlDbKey = 'local_explore_explore' | 'local_explore_employees' | 'local_project_assist';
export type SqliteDbKey = 'explore' | 'asset' | 'assist';
export type DbKey = MysqlDbKey | SqliteDbKey;
/**
 * Shortcut for Sequelize Options
 */
export interface SequelizeOptionsShortCut {
  /** dbSource will override db source related info */
  dbKey?: DbKey;
  /**
   * models will append to models of sequelize options
   * if the type is string, will append glob as suffix.
   */
  models?: SequelizeOptions['models'];
}
