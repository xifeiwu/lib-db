import {getAssetStateChange} from '../utils';
import {importNewAssets} from '../utils/meta-meta/import-new-assets';
import {syncUpAssetsBetweenDir} from '../utils/meta-meta/sync-up-assets';
import {DATA_DIR, DATA_DIR_2, getMetaHandlers} from './service';
import {logColorful} from '../../service/external';
import {initAsset, updateAssetsForAllCases} from './utils';

async function getTwoHandlers() {
  const metaHandlers1 = await getMetaHandlers(DATA_DIR, true);
  const metaHandlers2 = await getMetaHandlers(DATA_DIR_2);
  return {metaHandlers1, metaHandlers2};
}
export async function prepareMeta() {
  const {metaHandlers1, metaHandlers2} = await getTwoHandlers();
  initAsset(DATA_DIR);
  await metaHandlers1.resetMeta();

  initAsset(DATA_DIR_2);
  updateAssetsForAllCases(DATA_DIR_2);
  await metaHandlers2.resetMeta();
}

export async function checkStateChange() {
  const {metaHandlers1, metaHandlers2} = await getTwoHandlers();
  const stateChangeInfo1 = await getAssetStateChange(DATA_DIR, metaHandlers1);
  logColorful({}, stateChangeInfo1.stateChange);
  const stateChangeInfo2 = await getAssetStateChange(DATA_DIR_2, metaHandlers2);
  logColorful({}, stateChangeInfo2.stateChange);
}
export async function runImportNewAssets() {
  const {metaHandlers1, metaHandlers2} = await getTwoHandlers();
  await prepareMeta();
  await importNewAssets(
    {rootDir: DATA_DIR_2, metaHandlers: metaHandlers2},
    {rootDir: DATA_DIR, metaHandlers: metaHandlers1},
    {needConfirm: true}
  );
  await checkStateChange();
}

export async function runSyncUpAssets() {
  const {metaHandlers1, metaHandlers2} = await getTwoHandlers();
  // await prepareMeta();
  await syncUpAssetsBetweenDir(
    {rootDir: DATA_DIR, metaHandlers: metaHandlers1},
    {rootDir: DATA_DIR_2, metaHandlers: metaHandlers2},
    {needConfirm: true}
  );
  await checkStateChange();
}
