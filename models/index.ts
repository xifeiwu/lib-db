import {Sequelize} from 'sequelize-typescript';

export {Session} from './auth/session.model';
export {Asset} from './asset/asset.model';
export {Level, LevelBase} from './level/level.model';
export {DataTypeExploreOnMysql, DataTypeExploreOnSqlite} from './data-type-explore.model';

export {Bookmark} from './bookmark/bookmark.model';
export {BookmarkTagValue} from './bookmark/bookmark-tag-value.model';
export {BookmarkTag} from './bookmark/bookmark-tag.model';
export {BookmarkSummary} from './bookmark/bookmark-summary.model';

export function getModel(sequelize: Sequelize) {
  // const {dia} = sequelize;
}
