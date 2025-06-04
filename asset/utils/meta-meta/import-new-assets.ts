import fs from 'fs';
import path from 'path';
import {applyStateChange, getAssetStateChange} from '../assets-meta';
import {goOnOrNot, logColorful} from '../../../../node';
import {getMetaDir} from '../../raw-data';
import {getSequelizeInstKey} from '../../../service';
import {formatDate} from '../../../service/external';
import {doActionToAssetsAndMeta, getMetaHandlerToDb, getMetaHandlerToDir} from './service';
import {getOneAssetInfo} from '../../raw-data';
import {AssetDbConfig, GetMetaHandler} from '../../types';
import {getShortIdToAssetInfo, toAssetInfoArray} from '../../raw-data';
import {AssetInfoFull, ImportNewAssetsAction, ShortIdToAssetInfo} from '../../types';

/**
 * What should do to import new assets from dir to target dir
 * NOTICE:
 * 1. This happened cross different dirs, so use shortId as id
 * 2. Make sure assets meta is sync up with assets in dir
 * @param from
 * @param to
 */
export async function getActionForImportNewAssets(
  from: {assetInfoList: AssetInfoFull[]; rootDir: string},
  to: {assetInfoList: AssetInfoFull[]; rootDir: string}
): Promise<ImportNewAssetsAction> {
  const idToInfo1 = getShortIdToAssetInfo(from.assetInfoList);
  const idToInfo2 = getShortIdToAssetInfo(to.assetInfoList);
  const idAll = Array.from(new Set([...Object.keys(idToInfo1), ...Object.keys(idToInfo2)]));
  const id1Only: string[] = [];
  const id2Only: string[] = [];
  const idCommon: string[] = [];
  for (const id of idAll) {
    let cnt = 0;
    cnt |= idToInfo1[id] ? 1 : 0;
    cnt |= idToInfo2[id] ? 2 : 0;
    if (cnt === 1) {
      id1Only.push(id);
    } else if (cnt === 2) {
      id2Only.push(id);
    } else if (cnt === 3) {
      idCommon.push(id);
    } else {
      throw new Error(`id should not equal to ${id}`);
    }
  }
  const toAdd: ShortIdToAssetInfo = {};
  const duplcated: Record<string, {from: AssetInfoFull[]; to?: AssetInfoFull[]}> = {};
  const deletedOnTarget: Record<string, {from: AssetInfoFull[]; to?: AssetInfoFull[]}> = {};
  /** Handle asset in files but not in db */
  for (const shortId of id1Only) {
    const assetInfo = idToInfo1[shortId];
    if (Array.isArray(assetInfo)) {
      if (assetInfo.length === 1) {
        throw new Error(`length should not equal 1`);
      }
      // Only add first one when there are duplicated files
      toAdd[shortId] = assetInfo[0];
      duplcated[shortId] = {from: assetInfo};
    } else {
      toAdd[shortId] = assetInfo;
    }
  }
  /** Handle common assets */
  for (const shortId of idCommon) {
    const info1 = idToInfo1[shortId];
    const info2 = idToInfo2[shortId];
    const infoArray = toAssetInfoArray(info2);
    const isDeleted = infoArray.some(it => it.deletedAt);
    (isDeleted ? deletedOnTarget : duplcated)[shortId] = {
      from: toAssetInfoArray(info1),
      to: toAssetInfoArray(info2),
    };
  }
  const isNeedAction =
    [toAdd, duplcated, deletedOnTarget].reduce<number>((sum, it) => {
      return sum + Object.keys(it ?? {}).length;
    }, 0) > 0;
  return {toAdd, duplcated, deletedOnTarget, isNeedAction};
}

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

  const getMetaHandler: GetMetaHandler = to.dbConfig ? getMetaHandlerToDb(to.dbConfig) : getMetaHandlerToDir;
  await doActionToAssetsAndMeta(to.rootDir, {
    allActions: {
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
    getMetaHandler,
  });
}
