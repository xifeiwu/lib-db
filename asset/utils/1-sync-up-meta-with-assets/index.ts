import {applyStateChangeToDb, getAndSaveMetaToDb, getAssetStateChangeByDb} from './db';
import {applyStateChangeToDirMeta, getAndSaveMetaToDir, getAssetStateChangeByDirMeta} from './dir-meta';
import {AssetStateChangeInfo} from '../../types';
import {goOnOrNot, logColorful} from '../../../../node';
import {getSequelizeInstKey} from '../../../service';
import {Sequelize} from 'sequelize-typescript';

export async function getAndSaveMeta(rootDir: string, sequelize?: Sequelize) {
  if (sequelize) {
    return getAndSaveMetaToDb(rootDir, sequelize);
  } else {
    return getAndSaveMetaToDir(rootDir);
  }
}

export async function getAssetStateChange(rootDir: string, sequelize?: Sequelize) {
  if (sequelize) {
    return getAssetStateChangeByDb(rootDir, sequelize);
  } else {
    return getAssetStateChangeByDirMeta(rootDir);
  }
}

export async function applyStateChange(
  rootDir: string,
  stateChangeInfo: AssetStateChangeInfo,
  options?: {
    sequelize: Sequelize;
    needConfirm?: boolean;
  }
) {
  const {sequelize, needConfirm = true} = options ?? {};
  const {stateChange} = stateChangeInfo;
  if (needConfirm) {
    logColorful({}, stateChange);
    await goOnOrNot({
      tips: [
        `Will apply these state change to asset meta(${
          sequelize ? getSequelizeInstKey(sequelize) : rootDir
        })`,
      ],
      style: {color: 'red'},
      defaultValue: true,
    });
  }
  if (!stateChange.isNeedAction) {
    return false;
  }
  if (sequelize) {
    return applyStateChangeToDb(rootDir, stateChangeInfo, sequelize);
  } else {
    return applyStateChangeToDirMeta(rootDir, stateChangeInfo);
  }
}
