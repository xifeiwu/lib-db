import {Sequelize} from 'sequelize';
import {PartialExcept, PickPartial} from './external';
import {DbUserInfo, UserPrivilegeInfo} from '../types';

const getUserListSql = `SELECT user, host
FROM mysql.user
ORDER BY user, host;`;

export async function getUserList(inst: Sequelize): Promise<DbUserInfo[]> {
  const resp = await inst.query(getUserListSql);
  const queryResult = resp[0] as Array<Omit<DbUserInfo, 'key'>>;
  return queryResult.map(it => {
    const {user, host} = it;
    const key = `${user}@${host ?? '%'}`;
    return {key, user, host};
  });
}

const getUserPrivilegesSql = `SELECT
  REPLACE(REPLACE(grantee, '''', ''), '@', '@') AS grantee,
  table_schema AS database_name,
  GROUP_CONCAT(DISTINCT privilege_type ORDER BY privilege_type) AS privileges
FROM information_schema.schema_privileges
GROUP BY grantee, table_schema
ORDER BY grantee, database_name;`;

/**
 * Return privileges of user in table schema_privileges
 */
export async function getUserPrivilege(inst: Sequelize) {
  const resp = await inst.query(getUserPrivilegesSql);
  const queryResult = resp[0] as Array<{grantee: string; database_name: string; privileges: string}>;
  const obj: Record<string, UserPrivilegeInfo> = {};

  for (const it of queryResult) {
    const {grantee: key, database_name, privileges} = it;
    const [user, host] = (key ?? '').split('@');
    if (!obj[key]) {
      obj[key] = {
        key: key,
        user,
        host,
        databaseList: [],
      };
    }
    obj[key].databaseList.push({
      name: database_name,
      privileges: privileges.split(','),
    });
  }
  return obj;
}

export async function getUserListWithPrivilege(
  inst: Sequelize
): Promise<Array<PickPartial<UserPrivilegeInfo, 'databaseList'>>> {
  const userList = await getUserList(inst);
  const privilegeInfo = await getUserPrivilege(inst);
  const result: Array<PickPartial<UserPrivilegeInfo, 'databaseList'>> = [];
  for (const user of userList) {
    const {key} = user;
    if (privilegeInfo[key]) {
      result.push(privilegeInfo[key]);
    } else {
      result.push(user);
    }
  }
  return result;
}
