import {Sequelize} from 'sequelize';
import {Salaries} from '../models/Salaries.model';
import {Employees} from '../models/Employees.model';
import {Titles} from '../models/Titles.model';
import {Departments} from '../models/Departments.model';

export async function findMaxSalary(sequelize: Sequelize) {
  const salary = await Salaries.findOne({
    group: ['empNo', 'fromDate'],
    attributes: ['empNo', 'fromDate', [sequelize.fn('max', sequelize.col('salary')), 'maxSalary']],
    order: [[sequelize.col('maxSalary'), 'desc']],
    // limit: 1,
    include: [
      {
        model: Employees,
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
      },
    ],
  });
  return salary;
}
