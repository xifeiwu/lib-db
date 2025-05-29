import {getAndSaveMeta} from '../../utils';
import {importNewAssets} from '../../utils/2-do-action-by-meta/import-new-assets';
import {DATA_DIR, DATA_DIR_2} from '../service';
import {initAsset, updateAssetsForAllCases} from '../utils';

const rootDir = DATA_DIR_2;

async function prepareMeta() {
  initAsset(DATA_DIR);
  await getAndSaveMeta(DATA_DIR);
  initAsset(rootDir);
  updateAssetsForAllCases(rootDir);
  await getAndSaveMeta(rootDir);
}
export async function run() {
  const d = importNewAssets({rootDir: DATA_DIR}, {rootDir: DATA_DIR_2});
}
