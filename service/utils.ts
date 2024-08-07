import {Sequelize} from 'sequelize-typescript';
/**
 * Force sync tables without worry about foreign key dependency
 * @param sequelize
 */
export async function forceSync(sequelize: Sequelize) {
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
  await sequelize.sync({force: true});
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
}
