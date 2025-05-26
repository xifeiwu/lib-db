import {Departments} from './Departments.model';
import {Employees} from './Employees.model';
import {DepartmentEmployee} from './DepartmentEmployee.model';
import {DepartmentManager} from './DepartmentManager.model';
import {Salaries} from './Salaries.model';
import {Titles} from './Titles.model';
import path from 'path';

export {Departments, Employees, DepartmentEmployee, DepartmentManager, Salaries, Titles};

export const deptMemberModels = [Departments, Employees, DepartmentEmployee, DepartmentManager, Salaries, Titles];
export const deptMemberModelPath = path.resolve(__dirname, 'models');
