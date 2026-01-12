import {
  getDbConfig,
  goOnOrNot,
  logColorful,
} from '../../service/external';
import {Sequelize} from 'sequelize';

export const DEFAULT_HOST = '%';

/**
 * Instance of root user is used for database handling
 */
let instOfRootUser: Sequelize;
export async function getInstOfRootUser() {
  if (instOfRootUser) {
    return instOfRootUser;
  }
  const dbConfig = getDbConfig({service: 'local', username: 'root'});
  instOfRootUser = new Sequelize(dbConfig);
  /** make sure connection of root user is ok */
  try {
    await instOfRootUser.authenticate();
  } catch (err) {
    logColorful({color: 'red'}, `connection using root user is fail`);
    throw err;
  }
  return instOfRootUser;
}