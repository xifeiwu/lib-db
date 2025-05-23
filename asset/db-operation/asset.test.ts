import fs from 'fs';
import path from 'path';
import assert from 'assert';
import {Table} from 'sequelize-typescript';
import {AssetBase} from '../models';
import {getInstanceByShortCut} from '../../service';
import {getFileInfoList, logColorful, hashData} from '../../service/external';
import {Sequelize, SyncOptions, where} from 'sequelize';

@Table({
  tableName: 'asset_paranoid',
  timestamps: true,
  paranoid: true,
})
class AssetCustom extends AssetBase<AssetCustom> {}

const models = [AssetBase, AssetCustom];
async function syncAssetsTables(options?: SyncOptions) {
  return Promise.all(models.map(it => it.sync(options)));
}
let inst: Sequelize;
async function getDefaultSequelize() {
  if (inst) {
    return inst;
  }
  inst = await getInstanceByShortCut({
    models,
  });
  return inst;
}

const MAX_SIZE = 1024 * 1024 * 256;
const ROOT_DIR = path.resolve(process.env.HOME, 'Downloads');
function getFileList() {
  const fileInfoList = getFileInfoList(ROOT_DIR, {
    dirFilter({basename}) {
      return !basename.startsWith('.');
    },
    fileFilter({basename}) {
      return basename.endsWith('.pdf');
    },
  });
  return fileInfoList;
}

async function getAssetInfo(rootDir: string, relativePath: string) {
  const fullPath = path.resolve(rootDir, relativePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`File not exist: ${fullPath}`);
  }
  const stat = fs.statSync(fullPath);
  const {size, ctime, mtime} = stat;

  const extname = path.extname(fullPath);
  const sha1 = await hashData(fs.createReadStream(fullPath), {algorithm: 'sha1', encode: 'base64url'});
  const shortId = sha1.substring(0, 6);
  const assetInfo: Partial<AssetBase<any>> = {
    id: sha1,
    shortId,
    size,
    relativePath,
    extname,
    changeDate: ctime,
    modifyDate: mtime,
  };
  return assetInfo;
}

export async function reInitAssets() {
  const sequelize = await getDefaultSequelize();
  await syncAssetsTables({force: true});
  const fileInfoList = getFileList();
  const assetInfoMap: {
    [key: string]: Partial<AssetCustom>;
  } = {};
  const duplicateFile: string[][] = [];
  const assetInfoList: Partial<AssetCustom>[] = [];
  for (const fileInfo of fileInfoList) {
    const {
      children,
      relativePath,
      stat: {size, ctime, mtime},
    } = fileInfo;
    const isDir = Array.isArray(children);
    if (isDir) {
      continue;
    }
    /** Ignore large file as get hash of large file cost large resource */
    if (size > MAX_SIZE) {
      logColorful({color: 'red'}, `ignore file ${relativePath} as it's too large.`);
      continue;
    }
    const fullPath = path.resolve(ROOT_DIR, relativePath);
    const extname = path.extname(fullPath);
    const sha1 = await hashData(fs.createReadStream(fullPath), {algorithm: 'sha1', encode: 'base64url'});
    const shortId = sha1.substring(0, 6);
    const assetInfo: Partial<AssetCustom> = {
      id: sha1,
      shortId,
      size,
      relativePath,
      extname,
      changeDate: ctime,
      modifyDate: mtime,
    };
    /** Avoid insert file info with same sha1 */
    if (assetInfoMap[sha1]) {
      duplicateFile.push([sha1, relativePath, assetInfoMap[sha1].relativePath]);
      continue;
    }
    assetInfoMap[sha1] = assetInfo;
    assetInfoList.push(assetInfo);
  }
  await AssetCustom.bulkCreate(assetInfoList);
  await AssetBase.bulkCreate(assetInfoList);
  logColorful({}, assetInfoList);
}

export async function findAsset() {
  // const sequelize = await getInstance({models: [Asset]}, {dbSource: 'local_explorer_explore'});
  const sequelize = await getInstanceByShortCut({models: [AssetCustom]});
  const asset = await AssetCustom.findOne({
    raw: true,
  });
  assert(asset.modifyDate instanceof Date);
  /** Date will be converted to string during stringify */
  console.log(asset);
  await sequelize.close();
}

/**
 * Make sure AssetCustom in paranoid mode
 */
export async function paranoid() {
  const sequelize = await getDefaultSequelize();

  const targetFile = 'xifeiwu.pdf';

  // Make sure record exist.
  const deletedCount = await AssetCustom.destroy({
    where: {
      relativePath: targetFile,
    },
    force: true,
  });
  logColorful({color: 'red'}, `${deletedCount} deleted`);
  await AssetCustom.create(await getAssetInfo(ROOT_DIR, targetFile));

  const count = await AssetCustom.count();
  const theAsset = await AssetCustom.findOne({
    where: {
      relativePath: targetFile,
    },
  });
  await theAsset.destroy();
  const asset1 = await AssetCustom.findOne({
    where: {
      relativePath: targetFile,
    },
  });
  assert.equal(asset1, null);
  const asset2 = await AssetCustom.findOne({
    // raw: true,
    where: {
      relativePath: targetFile,
    },
    paranoid: false,
  });
  assert(asset2 instanceof AssetCustom);
  const count2 = await AssetCustom.count();
  const count3 = await AssetCustom.count({paranoid: false});
  assert.equal(count, count2 + 1);
  assert.equal(count, count3);

  await sequelize.close();
}

export async function destroyByModel() {
  const sequelize = await getInstanceByShortCut({models: [AssetCustom]});
  const relativePath = 'IMG-9.jpg';
  const asset = await AssetCustom.findOne({
    // raw: true,
    where: {
      relativePath,
    },
  });
  logColorful({}, asset.toJSON());
  /**
   * where condition is must to have
   * Missing where or truncate attribute in the options parameter of model.destroy
   */
  const result = await AssetCustom.destroy({
    where: {
      relativePath,
    },
  });
  assert.equal(result, 1);
  const newAsset = await AssetCustom.findOne({
    // raw: true,
    where: {
      relativePath,
    },
  });
  assert.equal(newAsset, null);
  await sequelize.close();
}
