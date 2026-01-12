import {Sequelize} from 'sequelize';

const getUserListSql = `SELECT user, host
FROM mysql.user
ORDER BY user, host;`;

export async function getUserList(inst: Sequelize) {
  const resp = await inst.query(getUserListSql);
  const [data] = resp;
  return data as Array<{
    user: string;
    host: string;
  }>;
}

const getUserPrivilegesSql = `SELECT
  REPLACE(REPLACE(grantee, '''', ''), '@', '@') AS grantee,
  table_schema AS database,
  GROUP_CONCAT(DISTINCT privilege_type ORDER BY privilege_type) AS privileges
FROM information_schema.schema_privileges
GROUP BY grantee, table_schema
ORDER BY grantee, database;`;

export async function getUserPrivilegesList(inst: Sequelize) {
  const resp = await inst.query(getUserPrivilegesSql);
  const data = resp[0] as Array<{grantee: string, database: string; privileges: string}>;
  const result: Array<{
    user: string;
    host: string;
    databaseList: string[];
    privileges: string[];
  }>
  data.map(it => {
    const {grantee, database, privileges} = it;
    const [user, host] = (grantee ?? '').split('@');
    return {

    }
  })
  
}