import {getAndSaveMeta, getAssetStateChange} from '../../utils';
import {importNewAssets} from '../../utils/2-do-action-by-meta/import-new-assets';
import {syncUpAssetsBetweenDifferentDir} from '../../utils/2-do-action-by-meta/sync-up-assets';
import {Asset, AssetFolder, DATA_DIR, DATA_DIR_2, getDefaultSequelize, syncAssetsTables} from '../service';
import {initAsset, updateAssetsForAllCases} from '../utils';
import {logColorful} from '../../../service/external';

const rootDir = DATA_DIR_2;

export async function prepareMeta() {
  const sequelize = await getDefaultSequelize();
  await syncAssetsTables({force: true});
  initAsset(DATA_DIR);
  await getAndSaveMeta(DATA_DIR, {AssetFolder, Asset, sequelize});
  initAsset(rootDir);
  updateAssetsForAllCases(rootDir);
  await getAndSaveMeta(rootDir);
}

export async function checkStateChange() {
  const sequelize = await getDefaultSequelize();
  const stateChangeInfo1 = await getAssetStateChange(DATA_DIR, {AssetFolder, Asset, sequelize});
  logColorful({}, stateChangeInfo1.stateChange);
  const stateChangeInfo2 = await getAssetStateChange(rootDir);
  logColorful({}, stateChangeInfo2.stateChange);
}
export async function runImportNewAssets() {
  await prepareMeta();
  const sequelize = await getDefaultSequelize();
  await importNewAssets(
    {rootDir: DATA_DIR_2},
    {rootDir: DATA_DIR, dbConfig: {AssetFolder, Asset, sequelize}}
  );
  await checkStateChange();
}

export async function runSyncUpAssets() {
  await prepareMeta();
  const sequelize = await getDefaultSequelize();
  await syncUpAssetsBetweenDifferentDir({rootDir: DATA_DIR, dbConfig: {AssetFolder, Asset, sequelize}}, {rootDir: DATA_DIR_2});
  await checkStateChange();
}
