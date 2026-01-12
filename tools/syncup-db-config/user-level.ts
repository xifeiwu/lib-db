import {SequelizeOptions} from 'sequelize-typescript';
import {
  getDbConfig,
  getDbConfigListOfService,
  getUserInfoOfDbService,
  goOnOrNot,
  logColorful,
  MysqlConfig,
} from '../../service/external';
import {Sequelize} from 'sequelize';
import {DEFAULT_HOST, getInstOfRootUser} from './service';

/**
 * Check user level authentication
 */
async function checkUserAuth(dbConfig: SequelizeOptions) {
  const sequelize = new Sequelize(dbConfig);
  try {
    await sequelize.authenticate();
  } catch (err) {
    return false;
  }
  return true;
}

/**
 * Create user if not exist
 * Update user password if auth is fail
 * @param configList
 */
export async function fixUserAuthIssues(configList: MysqlConfig[]) {
  const rootInst = await getInstOfRootUser();
  for (const config of configList) {
    const {username, password} = config;
    const sql = `SELECT EXISTS (
SELECT 1
FROM mysql.user
WHERE user = '${username}'
  AND host = '${DEFAULT_HOST}'
) AS user_exists;`;
    const [result] = await rootInst.query(sql);
    const userExist = Boolean(result?.[0]['user_exists']);
    /**
     * Create user with password if not exist
     * Else update password of the user
     */
    let sqlForFix: string;
    if (userExist) {
      sqlForFix = `ALTER USER '${username}'@'${DEFAULT_HOST}' IDENTIFIED BY '${password}';`;
    } else {
      sqlForFix = `CREATE USER IF NOT EXISTS '${username}'@'${DEFAULT_HOST}' IDENTIFIED BY '${password}';`;
    }
    const results = await rootInst.query(sqlForFix);
    logColorful({}, results);
  }
}
