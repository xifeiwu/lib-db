import {logColorful} from '../../../service/external';
import {applyStateChange, getAssetStateChange} from '../../utils';
import {Asset, AssetFolder, DATA_DIR, getDefaultSequelize} from '../service';
import {createNewFileThatDeleted, initAsset, updateAssetsForAllCases} from '../utils';
import {AssetDbConfig, MetaHandlers} from '../../types';
import {getMetaHandlerToDb, getMetaHandlerToDir} from '../../raw-data';

const rootDir = DATA_DIR;
// const useDb = false;
const useDb = true;

const metaHandlerMap: Record<string, MetaHandlers> = {};
async function getMetaHandlers(rootDir: string, useDb?: boolean) {
  const key = useDb ? 'db' : rootDir;
  if (!metaHandlerMap[key]) {
    let metaHandlers: MetaHandlers;
    if (useDb) {
      const sequelize = await getDefaultSequelize();
      const dbConfig: AssetDbConfig = {AssetFolder, Asset, sequelize};
      metaHandlers = await getMetaHandlerToDb(dbConfig)(rootDir);
    } else {
      metaHandlers = await getMetaHandlerToDir(rootDir);
    }
    metaHandlerMap[key] = metaHandlers;
  }
  return metaHandlerMap[key];
}

export async function getAndApplyDirAssetStateChange() {
  await initialAssetMeta();
  // const sequelize = await getDefaultSequelize();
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
