import {ActionToAssetsAndMeta, AssetInfoFull, AssetStateChangeInfo, MetaHandlers} from '../../types';
import {goOnOrNot, logColorful} from '../../../../node';
import {AssetDbConfig} from '../../types/db';
import {
  doActionToAssetsAndMeta,
  getAssetFullInfoListOfDir,
  getAssetFullInfoTreeOfDir,
  getAssetsPartailInfoListOfDir,
  saveDirMetaToFile,
} from '../../raw-data';
import {diffAssetInfoList} from './service';

// export async function initAssetMeta(rootDir: string, dbConfig?: AssetDbConfig) {
//   if (dbConfig) {
//     const {AssetFolder, Asset} = dbConfig;
//     const assetInfoList = await getAssetFullInfoListOfDir(rootDir);
//     for (const Ctor of [AssetFolder, Asset]) {
//       await Ctor.sync();
//     }
//     const [folder] = await AssetFolder.findOrCreate({
//       where: {dirname: rootDir},
//       defaults: {dirname: rootDir},
//     });
//     await Asset.bulkCreate(assetInfoList.map(it => ({...it, folderId: folder.id})));
//   } else {
//     const infoTree = await getAssetFullInfoTreeOfDir(rootDir);
//     saveDirMetaToFile(rootDir, infoTree);
//   }
// }

export async function getAssetStateChange(rootDir: string, metaHandlers: MetaHandlers) {
  let assetInfoListMeta: AssetInfoFull[] = await metaHandlers.getAllItems();
  let latestAssetInfoList: AssetInfoFull[] = await getAssetsPartailInfoListOfDir(rootDir);
  return {
    assetInfoListMeta,
    latestAssetInfoList,
    stateChange: await diffAssetInfoList(assetInfoListMeta, latestAssetInfoList, {rootDir}),
  };
}

export async function applyStateChange(
  rootDir: string,
  stateChangeInfo: AssetStateChangeInfo,
  metaHandlers: MetaHandlers,
  options?: {
    needConfirm?: boolean;
  }
) {
  const {getMetaLocation} = metaHandlers;
  const {needConfirm = false} = options ?? {};
  const {stateChange} = stateChangeInfo;
  if (needConfirm) {
    logColorful({}, stateChange);
    await goOnOrNot({
      tips: [`Will apply these state change to asset meta(${getMetaLocation()})`],
      style: {color: 'red'},
      defaultValue: true,
    });
  }
  if (!stateChange.isNeedAction) {
    return false;
  }
  const {added = [], copied = [], moved = [], modified = [], deleted = []} = stateChange;
  const allActions: ActionToAssetsAndMeta = {copyFiles: [], moveFiles: [], deleteFiles: []};
  allActions.copyFiles.push(
    ...added.map(it => {
      return {
        from: {
          rootDir,
          asset: it,
        },
        to: {
          rootDir,
          asset: it,
        },
      };
    }),
    ...[...copied, ...modified].map(it => {
      const {from, to} = it;
      return {
        from: {
          rootDir,
          asset: from,
        },
        to: {
          rootDir,
          asset: to,
        },
      };
    })
  );
  allActions.moveFiles.push(
    ...moved.map(it => {
      const {from, to} = it;
      return {
        from: {
          rootDir,
          asset: from,
        },
        to: {
          rootDir,
          asset: to,
        },
      };
    })
  );
  allActions.deleteFiles.push(...deleted.map(it => it.relativePath));

  await doActionToAssetsAndMeta(rootDir, allActions, metaHandlers, {notChangeAsset: true});
}

async function syncUpAssetsChangeToMeta(
  rootDir: string,
  metaHandlers: MetaHandlers,
  options?: {
    needConfirm?: boolean;
  }
) {
  const {needConfirm} = options ?? {};
  const stateChangeInfo = await getAssetStateChange(rootDir, metaHandlers);
  if (!stateChangeInfo.stateChange.isNeedAction) {
    return true;
  }
  if (needConfirm) {
    logColorful({}, stateChangeInfo.stateChange);
    await goOnOrNot({
      tips: [`Are you sure to apply state change above?`],
      style: {color: 'red'},
      defaultValue: true,
    });
  }
  await applyStateChange(rootDir, stateChangeInfo, metaHandlers);
  return true;
}

export async function makeSureMetaIsUptodate(
  rootDir: string,
  metaHandlers: MetaHandlers,
  options?: {
    needConfirm?: boolean;
  }
) {
  return await syncUpAssetsChangeToMeta(rootDir, metaHandlers, options);
}
