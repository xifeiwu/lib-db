import {Model, SyncOptions} from 'sequelize';
import {DepartmentEmployee} from '../../models/department-info/DepartmentEmployee.model';
import {DepartmentManager} from '../../models/department-info/DepartmentManager.model';
import {Departments} from '../../models/department-info/Departments.model';
import {Employees} from '../../models/department-info/Employees.model';
import {Salaries} from '../../models/department-info/Salaries.model';
import {Titles} from '../../models/department-info/Titles.model';

export async function syncDeptTables(options?: SyncOptions) {
  const models = [Departments, Employees, DepartmentEmployee, DepartmentManager, Salaries, Titles];
  const results: Model[] = [];
  for (const model of models) {
    results.push(await model.sync(options));
  }
  return results;
}
