import {Sequelize} from 'sequelize-typescript';
import {logColorful} from '../../../service/external';
import {applyStateChange, getAndSaveMeta, getAssetStateChange} from '../../utils';
import {DATA_DIR, getDefaultSequelize, syncAssetsTables} from '../service';
import {createNewFileThatDeleted, initAsset, updateAssetsForAllCases} from '../utils';

const rootDir = DATA_DIR;
export async function initialAssetMeta() {
  const sequelize = await getDefaultSequelize();
  await syncAssetsTables({force: true});
  initAsset(rootDir);
  await getAndSaveMeta(rootDir, sequelize);
}

async function getAndApplyStateChange(sequelize: Sequelize) {
  const stateChangeInfo = await getAssetStateChange(rootDir, sequelize);
  logColorful({}, stateChangeInfo.stateChange);
  await applyStateChange(rootDir, stateChangeInfo, {sequelize});
  {
    const {stateChange} = await getAssetStateChange(rootDir, sequelize);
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
