import 'reflect-metadata';
import {getInstanceByShortCut} from '../../service';
import {DepartmentEmployee} from '../../models/department-info/DepartmentEmployee.model';
import {Departments} from '../../models/department-info/Departments.model';
import {Employees} from '../../models/department-info/Employees.model';
import {Salaries} from '../../models/department-info/Salaries.model';
import {Titles} from '../../models/department-info/Titles.model';

export async function getEmployeeInfoWithMaxSalary() {
  const sequelize = await getInstanceByShortCut();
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
  const sequelize = await getInstanceByShortCut();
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
  const sequelize = await getInstanceByShortCut();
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

export async function getDepartmentCountPerEmployee() {
  const sequelize = await getInstanceByShortCut();
  const employeesInfo = await DepartmentEmployee.findAll({
    group: ['empNo'],
    attributes: ['empNo', [sequelize.fn('count', sequelize.col('dept_no')), 'departmentCount']],
    order: [[sequelize.col('departmentCount'), 'desc']],
  });
  console.log(employeesInfo[0].toJSON());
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
