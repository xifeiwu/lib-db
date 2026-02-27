import path from 'path';
import assert from 'assert';
import {Sequelize} from 'sequelize-typescript';
import {getInstanceByShortCutAsync} from '../../service';
import {Asset, AssetFolder} from '../models';
import {getFileInfoList, getFileList, getFullAssetInfo, logColorful} from '../../service/external';
import {InferAttributes, ModelStatic} from 'sequelize';
import {AssetBase} from 'assets/service';

const models = [AssetFolder, Asset];
let inst: Sequelize;
async function getDefaultSequelize() {
  if (inst) {
    return inst;
  }
  inst = await getInstanceByShortCutAsync({
    models,
  });
  return inst;
}

const ROOT_DIR = path.resolve(process.env.HOME, 'Documents');
function getFileListInDocumentsDir() {
  const fileInfoList = getFileInfoList(ROOT_DIR, {
    dirFilter({basename}) {
      return !basename.startsWith('.');
    },
    // fileFilter({basename}) {
    //   return basename.endsWith('.pdf');
    // },
    includeDir: false,
  });
  return fileInfoList;
}

export async function reInitAssets() {
  const sequelize = await getDefaultSequelize();
  /** Drop in reverse order to satisfy FK constraints, then create in order. */
  for (const model of [...models].reverse()) {
    await model.drop();
  }
  for (const model of models) {
    await model.sync();
  }
  const [folder] = await AssetFolder.findOrCreate({
    where: {
      dirname: ROOT_DIR,
    },
    defaults: {
      dirname: ROOT_DIR,
    },
  });
  const fileInfoList = await Promise.all(
    getFileListInDocumentsDir().map(it => {
      return getFullAssetInfo({rootDir: ROOT_DIR, relativePath: it.relativePath});
    })
  );
  const assetInstList = await Asset.bulkCreate(fileInfoList.map(it => ({...it, folderId: folder.id})));
  logColorful({}, assetInstList.length);
  await sequelize.close();
}

export async function paranoid() {
  const sequelize = await getDefaultSequelize();

  const targetFile = 'fe/essential_com.pdf';

  /**
   * @param paranoid -identify whether the AssetModel is in paranoid mode
   * @param forceDelete - whether to force delete the record
   */
  async function runOnce(AssetModel: ModelStatic<AssetBase>, param: {paranoid: boolean}) {
    const {paranoid} = param;
    /** make sure asset state is recovered */
    {
      /** make sure asset can be found */
      const asset = await AssetModel.findOne({
        where: {
          relativePath: targetFile,
        },
        /** set paranoid to false to make sure to get the original record */
        paranoid: false,
      });
      const accessCount = asset.accessCount ?? 0;
      await asset.update({accessCount: accessCount + 1});
      const asset2 = await AssetModel.findOne({
        where: {
          relativePath: targetFile,
        },
        paranoid: false,
      });
      /** The update is successful */
      assert.equal(asset2.accessCount, accessCount + 1);
      /**
       * restore() does two important things:
       * 1. Sets deletedAt to null with paranoid: false scope
       * 2. Runs restore hooks and keeps updatedAt consistent
       * If you manually set deletedAt = null, you must do it with paranoid: false (or unscoped()),
       * and you’ll skip restore hooks unless you enable them.
       * await Asset.update(
       *   {deletedAt: null},
       *   {where: {relativePath, folderId}, paranoid: false}
       * );
       */
      await asset2.restore();
      const asset3 = await AssetModel.findOne({
        where: {
          relativePath: targetFile,
        },
      });
      /** The record is not deleted */
      assert(asset3 instanceof AssetModel);
    }

    const originalCount = await AssetModel.count();

    {
      const deletedCount = await AssetModel.destroy({
        where: {
          relativePath: targetFile,
        },
      });
      assert(deletedCount === 1);

      const newCount = await AssetModel.count();
      assert.equal(originalCount, newCount + 1);
      const asset = await AssetModel.findOne({
        where: {
          relativePath: targetFile,
        },
      });
      assert.equal(asset, null);
    }
  }
  await runOnce(Asset, {paranoid: true});
  await sequelize.close();
}

export async function assetProps() {
  const targetFile = 'fe/essential_com.pdf';
  const sequelize = await getDefaultSequelize();
  const asset = await Asset.findOne({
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
