import path from 'path';
import assert from 'assert';
import {ModelCtor, Table} from 'sequelize-typescript';
import {AssetBase, AssetParanoid} from '../models';
import {getInstanceByShortCut} from '../../service';
import {getFileInfoList, logColorful} from '../../service/external';
import {Sequelize, SyncOptions} from 'sequelize';
import {getFullAssetInfo} from '../raw-data';

@Table({
  tableName: 'asset_document',
})
class Document extends AssetParanoid<Document> {}

const models = [AssetBase, Document];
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

export async function reInitAssets() {
  const sequelize = await getDefaultSequelize();
  await syncAssetsTables({force: true});
  const fileInfoList = getFileList();
  const assetInfoMap: {
    [key: string]: Partial<Document>;
  } = {};
  const duplicateFile: string[][] = [];
  const assetInfoList: Partial<Document>[] = [];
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
    const assetInfo = await getFullAssetInfo({rootDir: ROOT_DIR, relativePath});
    const {sha1} = assetInfo;
    /** Avoid insert file info with same sha1 */
    if (assetInfoMap[sha1]) {
      duplicateFile.push([sha1, relativePath, assetInfoMap[sha1].relativePath]);
      continue;
    }
    assetInfoMap[sha1] = assetInfo;
    assetInfoList.push(assetInfo);
  }
  await Document.bulkCreate(assetInfoList);
  await AssetBase.bulkCreate(assetInfoList);
  logColorful({}, assetInfoList);
}

/**
 * Make sure AssetCustom in paranoid mode
 */
export async function paranoid() {
  const sequelize = await getDefaultSequelize();

  const targetFile = 'xifeiwu.pdf';

  async function runOnce(Asset: ModelCtor<AssetBase>, param: {isParanoid?: boolean}) {
    const {isParanoid} = param;
    // Make sure target record exist.
    const deletedCount = await Asset.destroy({
      where: {
        relativePath: targetFile,
      },
      force: true,
    });
    logColorful({color: 'red'}, `${deletedCount} deleted`);
    await Asset.create(await getFullAssetInfo({rootDir: ROOT_DIR, relativePath: targetFile}));

    const count = await Asset.count();
    const theAsset = await Asset.findOne({
      where: {
        relativePath: targetFile,
      },
    });
    await theAsset.destroy();
    const asset1 = await Asset.findOne({
      where: {
        relativePath: targetFile,
      },
    });
    assert.equal(asset1, null);
    const asset2 = await Asset.findOne({
      where: {
        relativePath: targetFile,
      },
      paranoid: false,
    });
    if (isParanoid) {
      assert(asset2 instanceof Asset);
    } else {
      assert.equal(asset2, null);
    }
    const count2 = await Asset.count();
    assert.equal(count, count2 + 1);
    const count3 = await Asset.count({paranoid: false});
    if (isParanoid) {
      assert.equal(count, count3);
    } else {
      assert.equal(count, count3 + 1);
    }
  }
  // await runOnce(AssetBase, {isParanoid: false});
  await runOnce(Document, {isParanoid: true});
  await sequelize.close();
}

export async function assetProps() {
  const targetFile = 'xifeiwu.pdf';
  const sequelize = await getDefaultSequelize();
  const asset = await Document.findOne({
    // raw: true,
    where: {
      relativePath: targetFile,
    },
    paranoid: false,
  });
  assert(asset.modifyDate instanceof Date);
  /** Date will be converted to string during stringify */
  console.log(asset.toJSON());
  await sequelize.close();
}
