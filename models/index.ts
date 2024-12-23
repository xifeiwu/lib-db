import { Sequelize } from 'sequelize-typescript';

export {Session} from './auth/session.model';
export {Asset} from './asset/asset.model';
export {Tag} from './tag/tag.model';
export {DataTypeExploreOnMysql, DataTypeExploreOnSqlite} from './data-type-explore.model';

export function getModel(sequelize: Sequelize) {
  // const {dia} = sequelize;
}