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
import {checkUserAuth, fixUserAuthIssues} from './user-level';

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
