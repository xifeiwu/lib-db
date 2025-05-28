import {logColorful} from '../../../service/external';
import {applyStateChange, getAndSaveMeta, getAssetStateChange} from '../../utils';
import {DATA_DIR} from '../service';
import {createNewFileThatDeleted, initAsset, updateAssetsForAllCases} from '../utils';

export async function initialAssetMeta() {
  initAsset();
  getAndSaveMeta(DATA_DIR);
}

async function getAndApplyStateChange() {
  const stateChangeInfo = await getAssetStateChange(DATA_DIR);
  logColorful({}, stateChangeInfo.stateChange);
  await applyStateChange(DATA_DIR, stateChangeInfo);
  {
    const {stateChange} = await getAssetStateChange(DATA_DIR);
    logColorful({}, stateChange);
  }
}

export async function getAndApplyDirAssetStateChange() {
  for (const [funcName, func] of Object.entries({updateAssetsForAllCases, createNewFileThatDeleted})) {
    logColorful({color: 'red'}, `run case ${funcName}`);
    func();
    await getAndApplyStateChange();
  }
}
