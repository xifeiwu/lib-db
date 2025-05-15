import {logColorful} from '../../service/external';
import {getDefaultSequelize, models} from '../service';
import {findMaxSalary} from './salary';

export async function runFindMaxSalary() {
  const sequelize = await getDefaultSequelize()
  const salary = await findMaxSalary(sequelize);
  logColorful({}, salary.employee.toJSON());
  logColorful({}, salary.employee.joinedDepartments);
  await sequelize.close();
}
