import fs from 'fs';
import path from 'path';
import assert from 'assert';
import {Table} from 'sequelize-typescript';
import {Asset as AssetsBase} from '../models';
import {getInstanceByShortCut} from '../../service';
import {getFileInfoList, logColorful, hashData} from '../../service/external';
import {Sequelize, SyncOptions} from 'sequelize';

@Table({
  tableName: 'paranoid_asset',
  timestamps: true,
  paranoid: true,
})
class Asset extends AssetsBase<Asset> {}

const models = [AssetsBase, Asset];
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

export async function insertAssets() {
  const sequelize = await getDefaultSequelize();
  await syncAssetsTables({force: true});
  const fileInfoList = getFileList();
  const assetInfoMap: {
    [key: string]: Partial<Asset>;
  } = {};
  const duplicateFile: string[][] = [];
  const assetInfoList: Partial<Asset>[] = [];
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
    const assetInfo: Partial<Asset> = {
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
  await Asset.bulkCreate(assetInfoList);
  await AssetsBase.bulkCreate(assetInfoList);
  await sequelize.close();
  logColorful({}, assetInfoList);
}

export async function findAsset() {
  // const sequelize = await getInstance({models: [Asset]}, {dbSource: 'local_explorer_explore'});
  const sequelize = await getInstanceByShortCut({models: [Asset]});
  const asset = await Asset.findOne({
    raw: true,
  });
  assert(asset.modifyDate instanceof Date);
  /** Date will be converted to string during stringify */
  console.log(asset);
  await sequelize.close();
}
export async function destroyByInstance() {
  const sequelize = await getInstanceByShortCut({models: [Asset]});
  const asset = await Asset.findOne({
    // raw: true,
    where: {
      relativePath: 'busybox.png',
    },
  });
  await asset.destroy();
  const newAsset = await Asset.findOne({
    // raw: true,
    where: {
      relativePath: 'busybox.png',
    },
  });
  assert.equal(newAsset, null);
  await sequelize.close();
}

export async function destroyByModel() {
  const sequelize = await getInstanceByShortCut({models: [Asset]});
  const relativePath = 'IMG-9.jpg';
  const asset = await Asset.findOne({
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
  const result = await Asset.destroy({
    where: {
      relativePath,
    },
  });
  assert.equal(result, 1);
  const newAsset = await Asset.findOne({
    // raw: true,
    where: {
      relativePath,
    },
  });
  assert.equal(newAsset, null);
  await sequelize.close();
}
