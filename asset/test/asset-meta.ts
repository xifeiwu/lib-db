import {logColorful} from '../../service/external';
import {applyStateChange, getAssetStateChange} from '../utils';
import {DATA_DIR} from './service';
import {createNewFileThatDeleted, initAsset, updateAssetsForAllCases} from './utils';
import {getMetaHandlers} from './service/meta-handler';

const rootDir = DATA_DIR;
// const useDb = false;
const useDb = true;

export async function getAndApplyDirAssetStateChange() {
  await initialAssetMeta();
  for (const [funcName, func] of Object.entries({updateAssetsForAllCases, createNewFileThatDeleted})) {
    logColorful({color: 'red'}, `run case ${funcName}`);
    func(rootDir);
    await getAndApplyStateChange();
  }
}

export async function getAndApplyStateChange() {
  const metaHandlers = await getMetaHandlers(rootDir, useDb);
  const stateChangeInfo = await getAssetStateChange(rootDir, metaHandlers);
  logColorful({}, stateChangeInfo.stateChange);
  await applyStateChange(rootDir, stateChangeInfo, metaHandlers);
  {
    const {stateChange} = await getAssetStateChange(rootDir, metaHandlers);
    logColorful({}, stateChange);
  }
}

export async function initialAssetMeta() {
  initAsset(rootDir);
  const {resetMeta, cleanUpMeta} = await getMetaHandlers(rootDir, useDb);
  await cleanUpMeta();
  await resetMeta({getAssetInfoParams: {logging: true}});
}
