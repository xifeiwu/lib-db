import {Sequelize, SequelizeOptions} from 'sequelize-typescript';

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
