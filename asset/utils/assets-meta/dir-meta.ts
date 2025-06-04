import path from 'path';
import {
  AssetInfoFull,
  AssetInfoPartial,
  AssetStateChangeInfo,
  AssetTree,
  DirAssetsStateChange,
} from '../../types';
import {
  getAssetsPartailInfoListOfDir,
  assetInfoTreeToList,
  getAssetFullInfoTreeOfDir,
  saveDirMetaToFile,
  getMetaOfDir,
} from '../../raw-data';
import {getActionToMetaByStateChange, diffAssetInfoList} from './service';

export async function ininAssetMetaToDir(rootDir: string) {
  const infoTree = await getAssetFullInfoTreeOfDir(rootDir);
  saveDirMetaToFile(rootDir, infoTree);
}

export async function getAssetStateChangeByDirMeta(rootDir: string): Promise<AssetStateChangeInfo> {
  const meta = getMetaOfDir(rootDir);
  const assetInfoListMeta = assetInfoTreeToList(meta);
  const latestAssetInfoList = await getAssetsPartailInfoListOfDir(rootDir);
  return {
    assetInfoListMeta,
    latestAssetInfoList,
    stateChange: await diffAssetInfoList(assetInfoListMeta, latestAssetInfoList, {rootDir}),
  };
}
