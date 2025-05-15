import {Model, SyncOptions} from 'sequelize';
import {DepartmentEmployee} from '../../models/department-member/DepartmentEmployee.model';
import {DepartmentManager} from '../../models/department-member/DepartmentManager.model';
import {Departments} from '../../models/department-member/Departments.model';
import {Employees} from '../../models/department-member/Employees.model';
import {Salaries} from '../../models/department-member/Salaries.model';
import {Titles} from '../../models/department-member/Titles.model';

export async function syncDeptTables(options?: SyncOptions) {
  const models = [Departments, Employees, DepartmentEmployee, DepartmentManager, Salaries, Titles];
  const results: Model[] = [];
  for (const model of models) {
    results.push(await model.sync(options));
  }
  return results;
}
