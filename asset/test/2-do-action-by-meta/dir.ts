import {getAndSaveMeta, getAssetStateChange} from '../../utils';
import {importNewAssets} from '../../utils/2-do-action-by-meta/import-new-assets';
import {syncUpAssetsBetweenDifferentDir} from '../../utils/2-do-action-by-meta/sync-up-assets';
import {DATA_DIR, DATA_DIR_2} from '../service';
import {initAsset, updateAssetsForAllCases} from '../utils';
import {logColorful} from '../../../service/external';

const rootDir = DATA_DIR_2;

export async function prepareMeta() {
  initAsset(DATA_DIR);
  await getAndSaveMeta(DATA_DIR);
  initAsset(rootDir);
  updateAssetsForAllCases(rootDir);
  await getAndSaveMeta(rootDir);
}

export async function checkStateChange() {
  const stateChangeInfo1 = await getAssetStateChange(DATA_DIR);
  logColorful({}, stateChangeInfo1.stateChange);
  const stateChangeInfo2 = await getAssetStateChange(rootDir);
  logColorful({}, stateChangeInfo2.stateChange);
}
export async function runImportNewAssets() {
  await prepareMeta();
  await importNewAssets({rootDir: DATA_DIR_2}, {rootDir: DATA_DIR});
  await checkStateChange();
}

export async function runSyncUpAssets() {
  await prepareMeta();
  await syncUpAssetsBetweenDifferentDir({rootDir: DATA_DIR}, {rootDir: DATA_DIR_2});
  await checkStateChange();
}
