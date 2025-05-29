import fs from 'fs';
import path from 'path';
import {Sequelize} from 'sequelize-typescript';
import {AssetInfoFull, DirAssetTree, SyncUpAssetAction} from '../../types';
import {Asset, AssetFolder} from '../../models';
import {
  assetInfoListToTree,
  assetInfoTreeToList,
  getDirAssetMetaFilePath,
  getPartialAssetInfo,
  saveDirAssetTree,
  saveDirMeta,
} from '../../raw-data';
import {formatDate, getPathWithBasenaneSuffix, rerequire} from '../../../service/external';

export async function getMetaHandlerToDb(rootDir: string) {
  const folder = await AssetFolder.findOne({where: {dirname: rootDir}});
  if (!folder) {
    throw new Error(`Can't found folder instance by dirname: ${rootDir}`);
  }
  const folderId = folder.id;
  async function insertItem(assetInfo: AssetInfoFull) {
    return await Asset.create({
      ...assetInfo,
      folderId,
    });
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
  return {insertItem, removeItem, getItems, saveState};
}

export async function getMetaHandlerToDir(rootDir: string) {
  if (!fs.existsSync(rootDir)) {
    throw new Error(`rootDir not exist: ${rootDir}`);
  }

  const meta = rerequire(rootDir).meta as DirAssetTree;
  const assetInfoList = assetInfoTreeToList(meta);

  async function insertItem(assetInfo: AssetInfoFull) {
    return assetInfoList.push(assetInfo);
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
  return {insertItem, removeItem, getItems, saveState};
}

export async function doSyncUpAsstAction(
  rootDir: string,
  allActions: Partial<SyncUpAssetAction>,
  options?: {
    sequelize?: Sequelize;
    dirPrefix?: string;
  }
) {
  const {dirPrefix, sequelize} = options ?? {};
  const {insertItem, removeItem, saveState} = sequelize
    ? await getMetaHandlerToDb(rootDir)
    : await getMetaHandlerToDir(rootDir);
  const {copyFile = [], moveFile = [], deleteFile = []} = allActions;

  const referMoveCntMap: Record<string, number> = {};
  for (const aciton of moveFile) {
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

  for (const action of [...copyFile, ...moveFile]) {
    const {from, to} = action;
    const {
      asset: {relativePath, sha1, shortId},
    } = from;
    const relativePath2 = path.join(dirPrefix, relativePath);
    fs.copyFileSync(path.join(from.rootDir, relativePath), path.join(to.rootDir, relativePath2));
    await insertItem({
      ...(await getPartialAssetInfo({rootDir: to.rootDir, relativePath: relativePath2})),
      sha1,
      shortId,
    });

    /** remove the moveFile.from.asset when referCnt is zero */
    if (referMoveCntMap[relativePath] !== undefined) {
      referMoveCntMap[relativePath]--;
      if (referMoveCntMap[relativePath] === 0) {
        const {relativePath, shortId} = from.asset;
        fs.unlinkSync(path.join(from.rootDir, relativePath));
        await removeItem(relativePath);
      }
    }
  }
  for (const relativePath of deleteFile) {
    fs.unlinkSync(path.join(rootDir, relativePath));
    await removeItem(relativePath);
  }
  saveState();
}
