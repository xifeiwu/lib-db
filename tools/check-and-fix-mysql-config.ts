import {SequelizeOptions} from 'sequelize-typescript';
import {
  getDbConfig,
  getDbConfigListOfService,
  getUserInfoOfDbService,
  goOnOrNot,
  logColorful,
  MysqlConfig,
} from '../service/external';
import {QueryTypes, Sequelize} from 'sequelize';

let instOfRoot: Sequelize;
async function getInstOfRoot() {
  if (instOfRoot) {
    return instOfRoot;
  }
  const dbConfig = getDbConfig({service: 'local', username: 'root'});
  instOfRoot = new Sequelize(dbConfig);
  /** make sure connection of root user is ok */
  try {
    await instOfRoot.authenticate();
  } catch (err) {
    logColorful({color: 'red'}, `connection using root user is fail`);
    throw err;
  }
  return instOfRoot;
}

async function checkUser(dbConfig: SequelizeOptions) {
  const sequelize = new Sequelize(dbConfig);
  try {
    await sequelize.authenticate();
  } catch (err) {
    return false;
  }
  return true;
}
async function fixUserIssue(configList: MysqlConfig[]) {
  const rootInst = await getInstOfRoot();
  for (const config of configList) {
    const {username, password} = config;
    const sql = `SELECT EXISTS (
		SELECT 1
		FROM mysql.user
		WHERE user = '${username}'
			AND host = '%'
	) AS user_exists;`;
    const result = await rootInst.query(sql, {type: QueryTypes.SELECT});
    const userExist = Boolean(result?.[0]['user_exists']);
    let sqlForFix: string;
    if (userExist) {
      sqlForFix = `ALTER USER '${username}'@'%' IDENTIFIED BY '${password}';`;
    } else {
      sqlForFix = `CREATE USER IF NOT EXISTS '${username}'@'%' IDENTIFIED BY '${password}';`;
    }
    const fixResult = await rootInst.query(sqlForFix);
    logColorful({}, result);
  }
}

export async function checkAndFix() {
  const userIssues: MysqlConfig[] = [];
  const dbConfigPerUser = getDbConfigListOfService({service: 'local', level: 'user'});
  for (const dbConfig of dbConfigPerUser) {
    const success = await checkUser(dbConfig);
    if (!success) {
      userIssues.push(dbConfig);
    }
  }
  if (userIssues.length > 0) {
    logColorful({color: 'red'}, userIssues);
    if (
      !(await goOnOrNot({
        tips: ['do you want to fix user issues above?'],
        defaultValue: true,
      }))
    ) {
      return;
    }
    await fixUserIssue(userIssues);
  }

  const uerInfoOfServcie = getUserInfoOfDbService({service: 'local'});
  logColorful({}, dbConfigPerUser);
}

// export async function checkAndFix() {
//   const issue = await check();
//   logColorful({color: 'red'}, issue);
// }
