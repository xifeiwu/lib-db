import {logColorful} from '../../../service/external';
import {getAssetFullInfoTreeOfDir, saveDirAssetTree} from '../../raw-data';
import {applyStateChangeToDirMeta, getAssetStateChangeByDirMeta} from '../../utils/action';
import {DATA_DIR} from '../service';
import {createNewFileThatDeleted, initAsset, updateAssetsForAllCases} from '../utils';

export async function initialAssetInfo() {
  initAsset();
  const infoTree = await getAssetFullInfoTreeOfDir(DATA_DIR);
  saveDirAssetTree(DATA_DIR, infoTree);
}

async function getAndApplyStateChange() {
  const {meta, stateChange} = await getAssetStateChangeByDirMeta(DATA_DIR);
  logColorful({}, stateChange);
  const newMeta = await applyStateChangeToDirMeta(stateChange, meta);
  logColorful({}, newMeta);
  saveDirAssetTree(DATA_DIR, newMeta);
  {
    const {meta, stateChange} = await getAssetStateChangeByDirMeta(DATA_DIR);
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
