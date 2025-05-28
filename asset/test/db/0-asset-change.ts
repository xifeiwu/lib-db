import {getAssetStateChange} from '../../raw-data';
import {getAssetsPartailInfoListOfDir, getAssetFullInfoListOfDir} from '../../raw-data/dir-assets';
import {AssetFolder, Asset, DATA_DIR, getDefaultSequelize, syncAssetsTables} from '../service';
import {applyStateChangeToDb} from '../../utils/action';
import {logColorful} from '../../../service/external';
import {createNewFileThatDeleted, initAsset, updateAssetsForAllCases} from '../utils/file-operation';

export async function initialAssetInfo() {
  const sequelize = await getDefaultSequelize();
  initAsset();
  const assetInfoList = await getAssetFullInfoListOfDir(DATA_DIR);
  await syncAssetsTables({force: true});
  const folder = await AssetFolder.create({dirname: DATA_DIR});
  await Asset.bulkCreate(assetInfoList.map(it => ({...it, folderId: folder.id})));
  await sequelize.close();
}

async function getAndApplyStateChange() {
  const latestAssetInfoList = await getAssetsPartailInfoListOfDir(DATA_DIR);

  const assetInfoInDb = await Asset.findAll({raw: true});
  const stateChange = await getAssetStateChange(assetInfoInDb, latestAssetInfoList, {rootDir: DATA_DIR});
  logColorful({}, stateChange);
  await applyStateChangeToDb(stateChange, {
    Asset: Asset,
    folder: await AssetFolder.findOne({where: {dirname: DATA_DIR}}),
  });

  {
    const assetInfoInDb = await Asset.findAll({raw: true});
    const stateChange = await getAssetStateChange(assetInfoInDb, latestAssetInfoList, {rootDir: DATA_DIR});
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

  await sequelize.close();
}
