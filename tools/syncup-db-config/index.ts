import {checkAuthByConfig, getUserListWithPrivilege} from '../../service';
import {
  getDbConfigListOfService,
  goOnOrNot,
  logColorful,
  getUserInfoOfDbService,
  MysqlConfig,
} from '../../service/external';
import {UserPrivilegeInfo} from '../../types';
import {DEFAULT_HOST, getInstOfRootUser} from './service';

function handleUserPrivilegeInfo(infoList: UserPrivilegeInfo[]) {
  const filtered: UserPrivilegeInfo[] = [];
  for (const info of infoList) {
    const {user, databaseList, ...rest} = info;
    if (user.startsWith('mysql.') || user === 'root') {
      continue;
    }
    const db = databaseList?.filter(it => {
      const {privileges} = it;
      const mustHavePrivileges = ['CREATE', 'UPDATE', 'SELECT', 'DELETE'];
      return mustHavePrivileges.every(it => privileges.includes(it));
    });
    filtered.push({
      user,
      databaseList: db,
      ...rest,
    });
  }
  return filtered;
}

export async function checkAndFix(options?: {dropUserNotExistedInConfigList?: boolean}) {
  const {dropUserNotExistedInConfigList} = options ?? {};
  const rootInst = await getInstOfRootUser();
  const allUserListFromDb = await getUserListWithPrivilege(rootInst);
  const userListFromDb = handleUserPrivilegeInfo(allUserListFromDb as UserPrivilegeInfo[]);
  /** Igore root user */
  const dbUserConfigList = getDbConfigListOfService({service: 'local', level: 'user'}).filter(
    it => it.username !== 'root'
  );
  const dbUserInfoMap = getUserInfoOfDbService({service: 'local'});
  for (const dbConfig of dbUserConfigList) {
    const {username, password} = dbConfig;
    const dbUserInfo = dbUserInfoMap[username];
    if (!dbUserInfo) {
      throw new Error(`Can't found user info of user ${username}`);
    }
    logColorful({color: 'magenta'}, `start handling user ${username}`);
    const user = userListFromDb.find(it => {
      const {user, host} = it;
      return user === username && host === DEFAULT_HOST;
    });
    const userExist = Boolean(user);
    /**
     * Create user with password if not exist
     * Else update password of the user
     */
    let sqlForFixUser: string;
    if (userExist) {
      const inst = await checkAuthByConfig(dbConfig);
      if (inst) {
        await inst.close();
      } else {
        sqlForFixUser = `ALTER USER '${username}'@'${DEFAULT_HOST}' IDENTIFIED BY '${password}';`;
      }
    } else {
      sqlForFixUser = `CREATE USER IF NOT EXISTS '${username}'@'${DEFAULT_HOST}' IDENTIFIED BY '${password}';`;
    }
    if (sqlForFixUser) {
      await rootInst.query(sqlForFixUser);
    }
    // userHandledList.push(username);
    const {databaseList} = dbUserInfo;
    const dbHavePrivileges = (user?.databaseList ?? []).map(it => it.name);
    const dbShouldHavePermission = (databaseList as string[]).filter(it => !dbHavePrivileges.includes(it));
    const dbNotInConfig = dbHavePrivileges.filter(it => !databaseList.includes(it));
    if (dbShouldHavePermission.length > 0) {
      for (const dbName of dbShouldHavePermission) {
        await rootInst.query(
          `GRANT all PRIVILEGES on ${dbName}.* to '${username}'@'${DEFAULT_HOST}' with GRANT OPTION;`
        );
      }
    }
    if (dbNotInConfig.length > 0) {
      if (
        await goOnOrNot({
          tips: [
            `Do you want to revoke permssion of database(${dbNotInConfig.join(', ')}) for user(${username})?`,
          ],
          defaultValue: false,
        })
      ) {
        for (const dbName of dbNotInConfig) {
          await rootInst.query(`REVOKE all PRIVILEGES on ${dbName}.* from '${username}'@'${DEFAULT_HOST}';`);
        }
      }
    }
  }
  const userNotInConfigList = userListFromDb.filter(it => {
    const {user, host} = it;
    if (host !== DEFAULT_HOST) {
      return false;
    }
    return !Boolean(dbUserConfigList.find(it => it.username === user));
  });
  if (userNotInConfigList.length > 0) {
    const userListStr = userNotInConfigList.map(it => `'${it.user}'@'${it.host}'`).join(', ');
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
