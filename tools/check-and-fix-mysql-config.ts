import {SequelizeOptions} from 'sequelize-typescript';
import {
  getDbConfig,
  getDbConfigListOfService,
  getUserInfoOfDbService,
  goOnOrNot,
  logColorful,
  MysqlConfig,
} from '../service/external';
import {Sequelize} from 'sequelize';

const DEFAULT_HOST = '%';

/**
 * Instance of root user is used for database handling
 */
let instOfRootUser: Sequelize;
async function getInstOfRootUser() {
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
async function fixUserAuthIssues(configList: MysqlConfig[]) {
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

export async function checkAndFix() {
  const userIssues: MysqlConfig[] = [];
  const dbConfigPerUser = getDbConfigListOfService({service: 'local', level: 'user'});
  for (const dbConfig of dbConfigPerUser) {
    const success = await checkUserAuth(dbConfig);
    if (!success) {
      userIssues.push(dbConfig);
    }
  }
  if (userIssues.length > 0) {
    logColorful({color: 'red'}, userIssues);
    if (
      !(await goOnOrNot({
        tips: ['do you want to fix user auth issues above?'],
        defaultValue: true,
      }))
    ) {
      return;
    }
    await fixUserAuthIssues(userIssues);
  }

  const uerInfoOfServcie = getUserInfoOfDbService({service: 'local'});
  logColorful({}, dbConfigPerUser);
}

// export async function testQuery() {
//   const rootInst = await getInstOfRootUser();
//   try {
//     const result = await rootInst.query(`CREATE USER 'test2'@'%' IDENTIFIED BY 'test';`);
//     logColorful({}, result);
//   } catch (err) {
//     console.log(err);
//   }
// }
