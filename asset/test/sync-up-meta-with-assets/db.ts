import {Sequelize} from 'sequelize';
import {logColorful} from '../../../service/external';
import {applyStateChange, getAndSaveMeta, getAssetStateChange} from '../../utils';
import {Asset, AssetFolder, DATA_DIR, getDefaultSequelize, syncAssetsTables} from '../service';
import {createNewFileThatDeleted, initAsset, updateAssetsForAllCases} from '../utils';

export async function initialAssetMeta() {
  const sequelize = await getDefaultSequelize();
  await syncAssetsTables({force: true});
  initAsset();
  getAndSaveMeta(DATA_DIR, {sequelize});
}

async function getAndApplyStateChange(sequelize: Sequelize) {
  const stateChangeInfo = await getAssetStateChange(DATA_DIR, {sequelize});
  logColorful({}, stateChangeInfo.stateChange);
  await applyStateChange(DATA_DIR, stateChangeInfo, {sequelize});
  {
    const {stateChange} = await getAssetStateChange(DATA_DIR, {sequelize});
    logColorful({}, stateChange);
  }
}

export async function getAndApplyDirAssetStateChange() {
  const sequelize = await getDefaultSequelize();
  for (const [funcName, func] of Object.entries({updateAssetsForAllCases, createNewFileThatDeleted})) {
    logColorful({color: 'red'}, `run case ${funcName}`);
    func();
    await getAndApplyStateChange(sequelize);
  }
}
