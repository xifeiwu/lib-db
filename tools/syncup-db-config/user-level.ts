import {goOnOrNot, logColorful, MysqlConfig} from '../../service/external';
import {DEFAULT_HOST, getInstOfRootUser} from './service';
import {checkAuthByConfig, getUserList} from '../../service';

/**
 * Create user if not exist
 * Update user password if auth is fail
 * @param configList
 */
export async function fixUserAuthIssues(
  configList: MysqlConfig[],
  options?: {
    dropUserNotExistedInConfigList?: boolean;
  }
) {
  const {dropUserNotExistedInConfigList} = options ?? {};
  const rootInst = await getInstOfRootUser();
  const userList = await getUserList(rootInst);
  /** exclude system user */
  const createdUser = userList.filter(it => {
    const {user} = it;
    return user.startsWith('mysql.') && user !== 'root';
  });
  const userHandledList: string[]= [];
  for (const config of configList) {
    const {username, password} = config;
    /** avoid duplicate check for user */
    if (userHandledList.includes(username)) {
      continue;
    }
    /** user level check */
    if (config.database) {
      delete config.database
    }
    const user = createdUser.find(it => {
      const {user, host} = it;
      return user === username && host === DEFAULT_HOST;
    });
    const userExist = Boolean(user);
    /**
     * Create user with password if not exist
     * Else update password of the user
     */
    let sqlForFix: string;
    if (userExist) {
      const inst = await checkAuthByConfig(config);
      if (inst) {
        await inst.close();
      } else {
        sqlForFix = `ALTER USER '${username}'@'${DEFAULT_HOST}' IDENTIFIED BY '${password}';`;
      }
    } else {
      sqlForFix = `CREATE USER IF NOT EXISTS '${username}'@'${DEFAULT_HOST}' IDENTIFIED BY '${password}';`;
    }
    const results = await rootInst.query(sqlForFix);
    userHandledList.push(username);
    logColorful({}, results);
  }
  const userNotInConfigList = createdUser.filter(it => {
    const {user, host} = it;
    if (host !== DEFAULT_HOST) {
      return false;
    }
    return Boolean(configList.find(it => it.username === user));
  });
  if (userNotInConfigList.length > 0) {
    const userListStr = userNotInConfigList.map(it => `${it.user}@${it.host}`).join(', ');
    if (
      dropUserNotExistedInConfigList ||
      (await goOnOrNot({
        tips: [`Do you want to drop users not include in configList: ${userListStr}}?`],
        defaultValue: false,
      }))
    ) {
      await rootInst.query(`DROP USER IF EXISTS ${userListStr}`);
    }
  }
}
