import fs from 'fs';
import path from 'path';
import {Sequelize} from 'sequelize-typescript';
import {AssetInfoFull, CopyAction, DirAssetTree, SyncUpAssetAction} from '../../types';
import {Asset, AssetFolder} from '../../models';
import {
  assetInfoListToTree,
  assetInfoTreeToList,
  getDirAssetMetaFilePath,
  getMetaByDir,
  getPartialAssetInfo,
  saveDirAssetTree,
  saveDirMeta,
} from '../../raw-data';
import {logColorful} from '../../../service/external';

export async function getMetaHandlerToDb(rootDir: string) {
  const folder = await AssetFolder.findOne({where: {dirname: rootDir}});
  if (!folder) {
    throw new Error(`Can't found folder instance by dirname: ${rootDir}`);
  }
  const folderId = folder.id;
  async function insertOrUpdateItem(assetInfo: AssetInfoFull) {
    const item = await Asset.findOne({
      where: {
        relativePath: assetInfo.relativePath,
        folderId,
      },
    });
    if (item) {
      await item.update({
        ...assetInfo,
        folderId,
      });
      return item;
    } else {
      return await Asset.create({
        ...assetInfo,
        folderId,
      });
    }
  }
  async function removeItem(relativePath: string) {
    await Asset.destroy({
      where: {relativePath, folderId},
    });
  }
  async function getItems() {
    return Asset.findAll({
      where: {
        folderId,
      },
    });
  }
  async function saveState() {}
  return {insertOrUpdateItem, removeItem, getItems, saveState};
}

export async function getMetaHandlerToDir(rootDir: string) {
  const meta = getMetaByDir(rootDir);
  const assetInfoList = assetInfoTreeToList(meta);

  async function insertOrUpdateItem(assetInfo: AssetInfoFull) {
    const item = assetInfoList.find(it => it.relativePath === assetInfo.relativePath);
    if (item) {
      Object.entries(assetInfo).forEach(([key, value]) => {
        item[key] = value;
      });
      return item;
    } else {
      assetInfoList.push(assetInfo);
      return assetInfo;
    }
  }
  async function removeItem(relativePath: string) {
    const index = assetInfoList.findIndex(it => it.relativePath === relativePath);
    assetInfoList.splice(index, 1);
  }
  async function getItems() {
    return assetInfoList;
  }
  async function saveState() {
    saveDirMeta(rootDir, assetInfoList);
  }
  return {insertOrUpdateItem, removeItem, getItems, saveState};
}

export async function doSyncUpAsstAction(
  rootDir: string,
  allActions: Partial<SyncUpAssetAction>,
  options?: {
    sequelize?: Sequelize;
    dirPrefix?: string;
  }
) {
  const {dirPrefix = '', sequelize} = options ?? {};
  const {insertOrUpdateItem, removeItem, saveState} = sequelize
    ? await getMetaHandlerToDb(rootDir)
    : await getMetaHandlerToDir(rootDir);
  const {copyFiles = [], moveFiles = [], deleteFiles = []} = allActions;

  const referMoveCntMap: Record<string, number> = {};
  for (const aciton of moveFiles) {
    const {
      from: {
        asset: {relativePath},
      },
    } = aciton;
    if (referMoveCntMap[relativePath] === undefined) {
      referMoveCntMap[relativePath] = 0;
    }
    referMoveCntMap[relativePath]++;
  }

  // do delete action first
  for (const relativePath of deleteFiles) {
    const fullPath = path.join(rootDir, relativePath);
    logColorful({color: 'blue'}, `delete file: ${fullPath}`);
    fs.unlinkSync(fullPath);
    await removeItem(relativePath);
  }

  const sameDirActions: CopyAction[] = [];
  const crossDirActions: CopyAction[] = [];
  for (const action of [...copyFiles, ...moveFiles]) {
    const {from, to} = action;
    if (from.rootDir === to.rootDir) {
      sameDirActions.push(action);
    } else {
      crossDirActions.push(action);
    }
  }
  for (const action of [...sameDirActions, ...crossDirActions]) {
    const {from, to} = action;
    const {
      asset: {relativePath, sha1, shortId},
    } = from;
    const fromPath = path.join(from.rootDir, relativePath);
    const relativePath2 = path.join(dirPrefix, to.asset.relativePath);
    const toPath = path.join(to.rootDir, relativePath2);
    logColorful({color: 'blue'}, `copy file from ${fromPath} to ${toPath}`);
    fs.copyFileSync(fromPath, toPath);
    await insertOrUpdateItem({
      ...(await getPartialAssetInfo({rootDir: to.rootDir, relativePath: relativePath2})),
      sha1,
      shortId,
    });

    /** remove the moveFile.from.asset when referCnt is zero */
    if (referMoveCntMap[relativePath] !== undefined) {
      referMoveCntMap[relativePath]--;
      if (referMoveCntMap[relativePath] === 0) {
        const {relativePath} = from.asset;
        const fullPath = path.join(from.rootDir, relativePath);
        logColorful({color: 'blue'}, `delete file: ${fullPath}`);
        fs.unlinkSync(fullPath);
        await removeItem(relativePath);
      }
    }
  }
  saveState();
}
