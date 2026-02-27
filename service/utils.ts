import path from 'path';
import {CreationAttributes, InferAttributes, ModelStatic, WhereOptions} from 'sequelize';
import {Sequelize, SequelizeOptions, Model} from 'sequelize-typescript';

export const DIR_PROJECT = path.resolve(__dirname, '..');
export const DIR_MODELS = path.join(DIR_PROJECT, 'models');

/**
 * Check authentication
 */
export async function checkAuthByConfig(dbConfig: SequelizeOptions) {
  const sequelize = new Sequelize(dbConfig);
  try {
    await sequelize.authenticate();
  } catch (err) {
    return null;
  }
  return sequelize;
}

const disableForeignKeyCheckCmd: Partial<{
  [dialect in SequelizeOptions['dialect']]: string;
}> = {
  mysql: 'SET FOREIGN_KEY_CHECKS = 0',
  sqlite: 'PRAGMA foreign_keys = OFF',
};
const enableForeignKeyCheckCmd: Partial<{
  [dialect in SequelizeOptions['dialect']]: string;
}> = {
  mysql: 'SET FOREIGN_KEY_CHECKS = 1',
  sqlite: 'PRAGMA foreign_keys = ON',
};

function getQueryInterface(sequelize: Sequelize) {
  return sequelize.getQueryInterface();
}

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

/**
 * Show all the tables of db sequelize connected to
 * @param sequelize
 */
// export async function showCreateTable(sequelize: Sequelize) {
//   const queryInterface = await getQueryInterface(sequelize);
//   const allTables = await queryInterface.showAllTables();
//   for (let table of allTables) {
//     // const sql = await queryInterface.describeTable(table);
//     const sql = await sequelize.query(`show create table ${table}`, {plain: true});
//     console.log(sql);
//   }
// }

/**
 * Force sync tables without worry about foreign key dependency
 * @param sequelize
 */
export async function forceSync(sequelize: Sequelize) {
  const {dialect} = sequelize.options;
  const disableCmd = disableForeignKeyCheckCmd[dialect];
  disableCmd && (await sequelize.query(disableCmd));
  await sequelize.sync({force: true});
  const enabldCmd = enableForeignKeyCheckCmd[dialect];
  enabldCmd && (await sequelize.query(enabldCmd));
}
//
export async function createOrUpdate<M extends Model = any>(
  TheModel: ModelStatic<M>,
  value: Partial<InferAttributes<M>>,
  where: WhereOptions<Partial<InferAttributes<M>>>
) {
  const item = await TheModel.findOne({
    where,
  });
  if (item) {
    await item.update(value);
  } else {
    await TheModel.create(value as CreationAttributes<M>);
  }
}
