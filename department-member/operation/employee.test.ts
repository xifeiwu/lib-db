import {logColorful} from '../../service/external';
import {Departments, Employees} from '../models';
import {getDefaultSequelize} from '../service';
import {findEmployee} from './employee';

export async function runFindEmployee() {
  const sequelize = await getDefaultSequelize();
  const empNo = 43624;
  const employee = await findEmployee(
    {
      where: {
        empNo,
      },
    },
    {include: true}
  );
  logColorful({}, employee.birthDate);
  logColorful({}, employee.toJSON());
}

export async function findColleague() {
  const sequelize = await getDefaultSequelize();
  const employee = await Employees.findOne({
    where: {
      empNo: 43624,
    },
    include: [
      {
        model: Departments,
        as: 'joinedDepartments',
        // include: [
        //   {
        //     model: Employees,
        //     as: 'employees',
        //   },
        // ],
      },
    ],
  });
  const {joinedDepartments} = employee;
  for (const department of joinedDepartments) {
    console.log(department.toJSON());
  }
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
