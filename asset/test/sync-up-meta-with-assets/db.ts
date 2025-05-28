import {logColorful} from '../../../service/external';
import {DBConfig} from '../../types';
import {applyStateChange, getAndSaveMeta, getAssetStateChange} from '../../utils';
import {Asset, AssetFolder, DATA_DIR, getDefaultSequelize, syncAssetsTables} from '../service';
import {createNewFileThatDeleted, initAsset, updateAssetsForAllCases} from '../utils';

const dbConfig: DBConfig = {Asset, AssetFolder};
export async function initialAssetMeta() {
  const sequelize = await getDefaultSequelize();
  await syncAssetsTables({force: true});
  initAsset();
  getAndSaveMeta(DATA_DIR, dbConfig);
}

async function getAndApplyStateChange() {
  const stateChangeInfo = await getAssetStateChange(DATA_DIR, dbConfig);
  logColorful({}, stateChangeInfo.stateChange);
  await applyStateChange(DATA_DIR, stateChangeInfo, dbConfig);
  {
    const {stateChange} = await getAssetStateChange(DATA_DIR, dbConfig);
    logColorful({}, stateChange);
  }
}

export async function getAndApplyDirAssetStateChange() {
  const sequelize = await getDefaultSequelize();
  for (const [funcName, func] of Object.entries({updateAssetsForAllCases, createNewFileThatDeleted})) {
    logColorful({color: 'red'}, `run case ${funcName}`);
    func();
    await getAndApplyStateChange();
  }
}
