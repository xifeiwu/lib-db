import {logColorful} from '../../../service/external';
import {applyStateChange, getAndSaveMeta, getAssetStateChange} from '../../utils';
import {DATA_DIR} from '../service';
import {createNewFileThatDeleted, initAsset, updateAssetsForAllCases} from '../utils';

const rootDir = DATA_DIR;
export async function initialAssetMeta() {
  initAsset(rootDir);
  await getAndSaveMeta(rootDir);
}

async function getAndApplyStateChange() {
  const stateChangeInfo = await getAssetStateChange(rootDir);
  logColorful({}, stateChangeInfo.stateChange);
  await applyStateChange(rootDir, stateChangeInfo);
  {
    const {stateChange} = await getAssetStateChange(rootDir);
    logColorful({}, stateChange);
  }
}

export async function getAndApplyDirAssetStateChange() {
  await initialAssetMeta();
  for (const [funcName, func] of Object.entries({updateAssetsForAllCases, createNewFileThatDeleted})) {
    logColorful({color: 'red'}, `run case ${funcName}`);
    func(rootDir);
    await getAndApplyStateChange();
  }
}
