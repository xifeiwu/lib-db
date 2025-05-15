import {Model} from 'sequelize-typescript';
export {Session} from './auth/session.model';
export {Asset} from './asset/asset.model';
export {Level, LevelBase} from './level/level.model';
export {DataTypeExploreOnMysql, DataTypeExploreOnSqlite} from './data-type-explore.model';

export {Bookmark} from './bookmark/bookmark.model';
export {BookmarkTagValue} from './bookmark/bookmark-tag-value.model';
export {BookmarkTag} from './bookmark/bookmark-tag.model';
export {BookmarkSummary} from './bookmark/bookmark-summary.model';

import {Departments} from './department-member/Departments.model';
import {Employees} from './department-member/Employees.model';
import {DepartmentEmployee} from './department-member/DepartmentEmployee.model';
import {DepartmentManager} from './department-member/DepartmentManager.model';
import {Salaries} from './department-member/Salaries.model';
import {Titles} from './department-member/Titles.model';

export {Departments, Employees, DepartmentEmployee, DepartmentManager, Salaries, Titles};

// 'asset' | 'bookmark' |
type Feature = 'department-member';

const featureToModels: {
  [feature in Feature]: any[];
} = {
  'department-member': [Departments, Employees, DepartmentEmployee, DepartmentManager, Salaries, Titles],
};
export function getModelsByFeature(features: Feature[]) {
  const results: any[] = [];
  for (const feature of features) {
    const models = featureToModels[feature];
    if (Array.isArray(models)) {
      results.push(...models);
    }
  }
  return results;
}
