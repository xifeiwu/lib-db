import {AssetStateChangeInfo} from '../../types';
import {getAssetsPartailInfoListOfDir, getAssetFullInfoListOfDir} from '../../raw-data';
import {AssetDbConfig} from '../../types/db';
import {getActionToMetaByStateChange, diffAssetInfoList} from './service';

export async function ininAssetMetaToDb(rootDir: string, dbConfig: AssetDbConfig) {
  const {AssetFolder, Asset} = dbConfig;
  const assetInfoList = await getAssetFullInfoListOfDir(rootDir);
  for (const Ctor of [AssetFolder, Asset]) {
    await Ctor.sync();
  }
  const [folder] = await AssetFolder.findOrCreate({where: {dirname: rootDir}, defaults: {dirname: rootDir}});
  await Asset.bulkCreate(assetInfoList.map(it => ({...it, folderId: folder.id})));
}

export async function getAssetStateChangeByDb(
  rootDir: string,
  dbConfig: AssetDbConfig
): Promise<AssetStateChangeInfo> {
  const {AssetFolder, Asset} = dbConfig;
  const folder = await AssetFolder.findOne({where: {dirname: rootDir}});
  if (!folder) {
    throw new Error(`Can't found folder instance by dirname: ${rootDir}`);
  }
  const folderId = folder.id;
  const assetInfoListMeta = await Asset.findAll({where: {folderId}, raw: true});
  const latestAssetInfoList = await getAssetsPartailInfoListOfDir(rootDir);
  return {
    assetInfoListMeta,
    latestAssetInfoList,
    stateChange: await diffAssetInfoList(assetInfoListMeta, latestAssetInfoList, {rootDir}),
  };
}

export async function applyStateChangeToDb(
  rootDir: string,
  stateChangeInfo: AssetStateChangeInfo,
  dbConfig: AssetDbConfig
) {
  const {AssetFolder, Asset} = dbConfig;
  const {stateChange} = stateChangeInfo;
  const folder = await AssetFolder.findOne({where: {dirname: rootDir}});
  if (!folder) {
    throw new Error(`Can't found folder instance by dirname: ${rootDir}`);
  }
  const folderId = folder.id;
  const {toAdd, toDelete, toModify} = getActionToMetaByStateChange(stateChange);
  for (const item of toDelete) {
    const {shortId, relativePath} = item;
    await Asset.destroy({
      where: {
        shortId,
        relativePath,
        folderId,
      },
    });
  }
  for (const item of toAdd) {
    const {shortId, relativePath} = item;
    const inst = await Asset.findOne({
      where: {
        shortId,
        relativePath,
        folderId,
      },
      paranoid: false,
    });
    if (!inst) {
      await Asset.create({...item, folderId});
    } else {
      await inst.restore();
      await inst.update(item);
    }
  }
  for (const it of toModify) {
    const {
      from: {shortId, relativePath},
      changed,
    } = it;
    await Asset.update(changed, {
      where: {shortId, relativePath, folderId},
    });
  }
}
