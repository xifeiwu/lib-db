import {Sequelize} from 'sequelize-typescript';

export async function getDbTableList(sequelize: Sequelize) {
  const qi = sequelize.getQueryInterface();
  const tables = await qi.showAllTables(); // array of table names
  return tables;
}
export async function showCreateTable(sequelize: Sequelize, tableName: string) {
  // const qi = sequelize.getQueryInterface();
  // const desc = await qi.describeTable('file_level');
  const [rows] = await sequelize.query(`SHOW CREATE TABLE \`${tableName}\``);
  return rows[0]['Create Table'];
}
