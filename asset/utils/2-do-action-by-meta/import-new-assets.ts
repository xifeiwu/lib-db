import fs from 'fs';
import path from 'path';
import {applyStateChange, getAssetStateChange} from '../1-sync-up-meta-with-assets';
import {goOnOrNot, logColorful} from '../../../../node';
import {getMetaDir} from '../../raw-data';
import {getSequelizeInstKey} from '../../../service';
import {formatDate} from '../../../service/external';
import {doSyncUpAssetsAction} from './do-action';
import {getOneAssetInfo} from '../../raw-data';
import {AssetDbConfig} from '../../types';
import { getActionForImportNewAssets } from './compare';

export async function importNewAssets(
  from: {rootDir: string; dbConfig?: AssetDbConfig},
  to: {rootDir: string; dbConfig?: AssetDbConfig},
  options?: {
    needConfirm?: boolean;
  }
) {
  const {needConfirm = true} = options ?? {};
  const stateChangeInfo1 = await getAssetStateChange(from.rootDir, from.dbConfig);
  const stateChangeInfo2 = await getAssetStateChange(to.rootDir, to.dbConfig);
  const isNeedAction = stateChangeInfo1.stateChange.isNeedAction || stateChangeInfo2.stateChange.isNeedAction;
  if (isNeedAction) {
    logColorful({color: 'red'}, 'apply change to assets meta as there are some change on assets');
    if (stateChangeInfo1.stateChange.isNeedAction) {
      await applyStateChange(from.rootDir, stateChangeInfo1, {dbConfig: from.dbConfig, needConfirm});
    }
    if (stateChangeInfo2.stateChange.isNeedAction) {
      await applyStateChange(to.rootDir, stateChangeInfo2, {dbConfig: from.dbConfig, needConfirm});
    }
    return await importNewAssets(from, to);
  }
  const allAction = await getActionForImportNewAssets(
    {assetInfoList: stateChangeInfo1.assetInfoListMeta, rootDir: from.rootDir},
    {assetInfoList: stateChangeInfo2.assetInfoListMeta, rootDir: to.rootDir}
  );

  const fromTargetKey = from?.dbConfig?.sequelize
    ? getSequelizeInstKey(from.dbConfig.sequelize)
    : from.rootDir;
  const toTargetKey = to?.dbConfig?.sequelize ? getSequelizeInstKey(to.dbConfig.sequelize) : to.rootDir;
  if (!allAction.isNeedAction) {
    logColorful({color: 'red'}, `No importNewAssets action between ${fromTargetKey} and ${toTargetKey}`);
    return;
  }

  const logFile = path.join(
    getMetaDir(from.rootDir),
    `import-new-asset-${formatDate(new Date(), 'yyyy-MM-dd-hh:mm:ss.ts')}`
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
  const {toAdd = {}} = allAction;
  await doSyncUpAssetsAction(
    to.rootDir,
    {
      copyFiles: Object.values(toAdd).map(it => {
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
    },
    {dbConfig: to.dbConfig}
  );
}
