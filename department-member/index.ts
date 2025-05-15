// import {Departments} from './models/Departments.model';
// import {Employees} from './models/Employees.model';
// import {DepartmentEmployee} from './models/DepartmentEmployee.model';
// import {DepartmentManager} from './models/DepartmentManager.model';
// import {Salaries} from './models/Salaries.model';
// import {Titles} from './models/Titles.model';

// export {Departments, Employees, DepartmentEmployee, DepartmentManager, Salaries, Titles};
// /** Used for sequelize injection */
// export const models = [Departments, Employees, DepartmentEmployee, DepartmentManager, Salaries, Titles];

export * from './models';
export {models as departmentMemberModels, modelPath as departmentMemberModelPath} from './service';
export * from './operation';
