export interface DbUserInfo {
  key: string;
  user: string;
  host: string;
}
export interface UserPrivilegeInfo extends DbUserInfo {
  databaseList: Array<{name: string; privileges: string[]}>;
}
