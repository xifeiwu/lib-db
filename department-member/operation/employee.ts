import {FindOptions} from 'sequelize';
import {Employees, Salaries, Titles, Departments} from '../models';

export async function findEmployee(cond: FindOptions<Employees>, options?: {include: boolean}) {
  const {include} = options ?? {};
  const findOptions = {
    ...(include
      ? {
          include: [
            {
              model: Salaries,
            },
            {
              model: Titles,
            },
            {
              model: Departments,
              as: 'joinedDepartments',
            },
            {
              model: Departments,
              as: 'joinedAsManagerDepartments',
            },
          ],
        }
      : {}),
    ...cond,
  };

  return await Employees.findOne(findOptions);
}
