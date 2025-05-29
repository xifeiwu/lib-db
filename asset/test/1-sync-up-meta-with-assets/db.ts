import {Sequelize} from 'sequelize-typescript';
import {logColorful} from '../../../service/external';
import {applyStateChange, getAndSaveMeta, getAssetStateChange} from '../../utils';
import {Asset, AssetFolder, DATA_DIR, getDefaultSequelize, syncAssetsTables} from '../service';
import {createNewFileThatDeleted, initAsset, updateAssetsForAllCases} from '../utils';

const rootDir = DATA_DIR;
export async function initialAssetMeta() {
  const sequelize = await getDefaultSequelize();
  await syncAssetsTables({force: true});
  initAsset(rootDir);
  await getAndSaveMeta(rootDir, {AssetFolder, Asset, sequelize});
}

async function getAndApplyStateChange(sequelize: Sequelize) {
  const stateChangeInfo = await getAssetStateChange(rootDir, {AssetFolder, Asset, sequelize});
  logColorful({}, stateChangeInfo.stateChange);
  await applyStateChange(rootDir, stateChangeInfo, {dbConfig: {AssetFolder, Asset, sequelize}});
  {
    const {stateChange} = await getAssetStateChange(rootDir, {AssetFolder, Asset, sequelize});
    logColorful({}, stateChange);
  }
}

export async function getAndApplyDirAssetStateChange() {
  await initialAssetMeta();
  const sequelize = await getDefaultSequelize();
  for (const [funcName, func] of Object.entries({updateAssetsForAllCases, createNewFileThatDeleted})) {
    logColorful({color: 'red'}, `run case ${funcName}`);
    func(rootDir);
    await getAndApplyStateChange(sequelize);
  }
}
