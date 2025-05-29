import fs from 'fs';
import path from 'path';
import {Sequelize} from 'sequelize-typescript';
import {applyStateChange, getAssetStateChange} from '../1-sync-up-meta-with-assets';
import {goOnOrNot, logColorful} from '../../../../node';
import {getDirMetaDir, syncUpFilesByMeta} from '../../raw-data';
import {getSequelizeInstKey} from '../../../service';
import {formatDate} from '../../../service/external';
import {doSyncUpAsstAction} from './do-action';

export async function syncUpAssets(
  from: {rootDir: string; sequelize?: Sequelize},
  to: {rootDir: string; sequelize?: Sequelize},
  options?: {
    needConfirm?: boolean;
  }
) {
  const {needConfirm = true} = options ?? {};
  const stateChangeInfo1 = await getAssetStateChange(from.rootDir, from.sequelize);
  const stateChangeInfo2 = await getAssetStateChange(to.rootDir, to.sequelize);
  const isNeedAction = stateChangeInfo1.stateChange.isNeedAction || stateChangeInfo2.stateChange.isNeedAction;
  if (isNeedAction) {
    logColorful({color: 'red'}, 'apply change to assets meta as there are some change on assets');
    if (stateChangeInfo1.stateChange.isNeedAction) {
      await applyStateChange(from.rootDir, stateChangeInfo1, {sequelize: from.sequelize, needConfirm});
    }
    if (stateChangeInfo2.stateChange.isNeedAction) {
      await applyStateChange(to.rootDir, stateChangeInfo2, {sequelize: from.sequelize, needConfirm});
    }
    return await syncUpAssets(from, to);
  }
  const allAction = await syncUpFilesByMeta(
    {assetInfoList: stateChangeInfo1.assetInfoListMeta, rootDir: from.rootDir},
    {assetInfoList: stateChangeInfo2.assetInfoListMeta, rootDir: to.rootDir}
  );
  const fromTargetKey = from.sequelize ? getSequelizeInstKey(from.sequelize) : from.rootDir;
  const toTargetKey = to.sequelize ? getSequelizeInstKey(to.sequelize) : to.rootDir;
  if (!allAction.isNeedAction) {
    logColorful({color: 'red'}, `No sync up action between ${fromTargetKey} and ${toTargetKey}`);
  }
  const logFile = path.join(
    getDirMetaDir(from.rootDir),
    `sync-up-assets-${formatDate(new Date(), 'yyyy-MM-dd-hh:mm:ss.ts')}`
  );
  fs.writeFileSync(
    logFile,
    `export const target='${toTargetKey}';export const action=${JSON.stringify(allAction)}`
  );
  if (needConfirm) {
    await goOnOrNot({
      tips: [
        `Action to take is saved to file ${logFile}, please go through and make sure whether continue of not?`,
      ],
      style: {color: 'red'},
      defaultValue: true,
    });
  }
  if (!allAction.isNeedAction) {
    return false;
  }
  await doSyncUpAsstAction(to.rootDir, allAction);
}
