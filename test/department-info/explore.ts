import {getInstanceByShortCut} from '../../service';
import {logColorful} from '../../service/external';
import {Departments, Employees, DepartmentEmployee, DepartmentManager, Salaries, Titles} from '../../models';
import {getModelsByFeature} from '../../models';

export async function getEmployeeInfoWithMaxSalary() {
  const sequelize = await getInstanceByShortCut({
    models: getModelsByFeature(['department-member']),
  });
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
    // raw: true,
    // nest: true,
  });
  console.log(salary.employee.toJSON());
  console.log(salary.employee.joinedDepartments);
  sequelize.close();
}

export async function getEmployeeInfo() {
  const sequelize = await getInstanceByShortCut({
    models: getModelsByFeature(['department-member']),
  });
  const employee = await Employees.findOne({
    where: {
      empNo: 43624,
    },
    include: [
      {
        model: Titles,
      },
      {
        model: Salaries,
      },
      {
        model: Departments,
        as: 'joinedDepartments',
        include: [
          {
            model: Employees,
            as: 'employees',
          },
        ],
      },
      {
        model: Departments,
        as: 'joinedAsManagerDepartments',
      },
    ],
  });
  console.log(employee.toJSON());
  sequelize.close();
}

/**
 * 在getEmployeeInfo中findColleague会花很多时间，但单独的findColleague，则非常快。
 */
export async function findColleague() {
  const sequelize = await getInstanceByShortCut({
    models: getModelsByFeature(['department-member']),
  });
  const employee = await Employees.findOne({
    where: {
      empNo: 43624,
    },
    include: [
      {
        model: Departments,
        as: 'joinedDepartments',
        include: [
          {
            model: Employees,
            as: 'employees',
          },
        ],
      },
    ],
  });
  const {joinedDepartments} = employee;
  for (const department of joinedDepartments) {
    console.log(department.toJSON());
  }
  // console.log(employee.joinedDepartments);
  sequelize.close();
}

/**
 * get department count each employee used to join
 */
export async function getDepartmentCountPerEmployee() {
  const sequelize = await getInstanceByShortCut({
    models: getModelsByFeature(['department-member']),
  });
  const results = await DepartmentEmployee.findAll({
    group: ['empNo'],
    attributes: ['empNo', [sequelize.fn('count', sequelize.col('dept_no')), 'departmentCount']],
    order: [[sequelize.col('departmentCount'), 'desc']],
  });
  logColorful({}, 'employee count', results.length);
  logColorful(
    {},
    results.map(it => it.toJSON())
  );
  sequelize.close();
}
/**
SELECT
	dept_emp.emp_no,
	max(
	IF
		(
			dept_emp.to_date = '9999-01-01',
			CURRENT_TIMESTAMP (),
			dept_emp.to_date 
		) - dept_emp.from_date 
	) as max,
	min(
	IF
		(
			dept_emp.to_date = '9999-01-01',
			CURRENT_TIMESTAMP (),
			dept_emp.to_date 
		) - dept_emp.from_date 
	) as min
FROM
	dept_emp 
GROUP BY
	dept_emp.emp_no;
*/
