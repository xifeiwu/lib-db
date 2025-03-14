import fs from 'fs';
import path from 'path';
import {Table} from 'sequelize-typescript';
import {Asset as AssetsBase} from '../models';
import {getInstance, forceSync, getInstanceByShortCut, DIR_MODELS} from '../service';
import {getFileInfoList, logColorful, hashStream} from '../service/external';
import assert from 'assert';
import {syncTableAsset} from '../operation';

@Table({
  tableName: 'asset',
})
class Asset extends AssetsBase<Asset> {}

// export async function reCreateTable() {
//   // const sequelize = await getInstance({models: [Asset]}, {dbSource: 'local_explorer_explore'});
//   await forceSync(sequelize);
//   await sequelize.close();
// }

const maxSize = 1024 * 1024 * 50;
export async function insertAssets() {
  const sequelize = await getInstanceByShortCut({
    models: [DIR_MODELS],
  });
  await syncTableAsset({force: true});
  const rootDir = path.resolve(process.env.HOME, 'Downloads');
  const fileInfoList = getFileInfoList(rootDir, {
    dirFilter({basename}) {
      return !basename.startsWith('.');
    },
    fileFilter({basename}) {
      return !basename.startsWith('.');
    },
  });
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
    if (size > maxSize) {
      continue;
    }
    const fullPath = path.resolve(rootDir, relativePath);
    const extname = path.extname(fullPath);
    const sha1 = await hashStream(fs.createReadStream(fullPath), {algorithm: 'sha1', encode: 'base64url'});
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
    // const record = await Asset.create(assetInfo);
  }
  await forceSync(sequelize);
  await Asset.bulkCreate(assetInfoList);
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
