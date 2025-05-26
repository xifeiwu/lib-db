import {logColorful} from '../../service/external';
import {DepartmentEmployee, Departments, Employees} from '../models';
import {getDefaultSequelize} from '../service';

/**
 * Get all department employee belongs to
 */
export async function getDepartmentCountPerEmployee() {
  const sequelize = await getDefaultSequelize();
  const results = await DepartmentEmployee.findAll({
    group: ['empNo'],
    attributes: [
      'empNo',
      [sequelize.fn('count', sequelize.col('DepartmentEmployee.dept_no')), 'departmentCount'],
    ],
    order: [[sequelize.col('departmentCount'), 'desc']],
    include: [
      {
        model: Employees,
      },
      // {
      //   model: Departments,
      // },
    ],
  });
  logColorful({}, 'employee count', results.length);
  logColorful(
    {},
    results.map(it => {
      const departmentCount = it.get('departmentCount');
      const {empNo, firstName, lastName} = it?.employee ?? {};
      return [empNo, firstName, lastName, departmentCount].join(', ');
    })
  );
  sequelize.close();
}

/**
 * Get all employees department have to
 */
export async function getEmployeeCountPerDepartment() {
  const sequelize = await getDefaultSequelize();
  const results = await DepartmentEmployee.findAll({
    group: ['deptNo'],
    attributes: [
      'deptNo',
      [sequelize.fn('count', sequelize.col('DepartmentEmployee.emp_no')), 'employeeCount'],
    ],
    order: [[sequelize.col('employeeCount'), 'desc']],
    include: [
      // {
      //   model: Employees,
      // },
      {
        model: Departments,
      },
    ],
  });
  logColorful({}, 'department count', results.length);
  logColorful(
    {},
    results.map(it => {
      const employeeCount = it.get('employeeCount');
      const {deptNo, deptName} = it?.department ?? {};
      return [deptNo, deptName, employeeCount].join(', ');
    })
  );
  sequelize.close();
}
