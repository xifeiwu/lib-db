import fs from 'fs';
import path from 'path';
import {Sequelize} from 'sequelize-typescript';
import {applyStateChange, getAssetStateChange} from '../1-sync-up-meta-with-assets';
import {goOnOrNot, logColorful} from '../../../../node';
import {getActionForImportNewAssets} from '../../raw-data';
import {getSequelizeInstKey} from '../../../service';
import {formatDate} from '../../../service/external';
import {doSyncUpAsstAction} from './do-action';
import {getOneAssetInfo} from '../../raw-data/service';

export async function importNewAssets(
  from: {rootDir: string; sequelize: Sequelize},
  to: {rootDir: string; sequelize: Sequelize},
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
    return await importNewAssets(from, to);
  }
  const action = await getActionForImportNewAssets(
    {assetInfoList: stateChangeInfo1.assetInfoListMeta, rootDir: from.rootDir},
    {assetInfoList: stateChangeInfo2.assetInfoListMeta, rootDir: to.rootDir}
  );
  const logFile = path.join(
    from.rootDir,
    `import-new-asset-to-${to.sequelize ? getSequelizeInstKey(to.sequelize) : to.rootDir}-${formatDate(
      new Date(),
      '-yyyy-MM-dd-hh:mm:ss'
    )}`
  );
  fs.writeFileSync(logFile, `export const action=${JSON.stringify(action)}`);
  if (needConfirm) {
    await goOnOrNot({
      tips: [
        `Action to take is saved to file ${logFile}, please go through and make sure whether continue of not?`,
      ],
      style: {color: 'red'},
      defaultValue: true,
    });
  }
  if (action.isNeedAction) {
    return false;
  }
  const {toAdd} = action;
  await doSyncUpAsstAction(to.rootDir, {
    copyFile: Object.values(toAdd).map(it => {
      const asset = getOneAssetInfo(it);
      const {sha1, shortId, relativePath} = asset;
      return {
        from: {
          rootDir: from.rootDir,
          asset,
        },
        to: {
          rootDir: to.rootDir,
          asset: {
            sha1,
            shortId,
            relativePath,
          },
        },
      };
    }),
  });
}
