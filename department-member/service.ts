import path from 'path';

import {Departments, Employees, DepartmentEmployee, DepartmentManager, Salaries, Titles} from './models';
import {getInstanceByShortCut} from '../service';
import {Sequelize} from 'sequelize';
/** Used for sequelize Model injection */
export const models = [Departments, Employees, DepartmentEmployee, DepartmentManager, Salaries, Titles];
export const modelPath = path.resolve(__dirname, 'models');

let inst: Sequelize;
export async function getDefaultSequelize() {
  if (inst) {
    return inst;
  }
  inst = await getInstanceByShortCut({
    models,
  });
  return inst;
}
