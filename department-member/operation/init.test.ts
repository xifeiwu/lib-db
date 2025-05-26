import { getDefaultSequelize } from "../test/service";
import { syncDeptMemberTables } from "./init";

export async function initTable() {
  const sequelize = await getDefaultSequelize();
  // await sequelize.sync({force: true});
  // await DepartmentEmployee.sync({force: true});
  await syncDeptMemberTables({force: true});
  await sequelize.close();
}