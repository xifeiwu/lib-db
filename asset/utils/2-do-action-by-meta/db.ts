import fs from 'fs';
import path from 'path';
import {Sequelize} from 'sequelize-typescript';
import {SyncUpAssetAction} from '../../types';
import {Asset, AssetFolder} from '../../models';
import {getPartialAssetInfo} from '../../raw-data';

export async function doSyncUpActionToDb(
  rootDir: string,
  allActions: Partial<SyncUpAssetAction>,
  options?: {
    sequelize?: Sequelize;
    dirPrefix?: string;
  }
) {
  const {dirPrefix} = options ?? {};
  const folder = await AssetFolder.findOne({where: {dirname: rootDir}});
  if (!folder) {
    throw new Error(`Can't found folder instance by dirname: ${rootDir}`);
  }
  const folderId = folder.id;
  const {copyFiles: copyFile = [], moveFiles: moveFile = [], deleteFiles: deleteFile = []} = allActions;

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
    await Asset.create({
      ...(await getPartialAssetInfo({rootDir: to.rootDir, relativePath: relativePath2})),
      sha1,
      shortId,
      folderId,
    });
    /** remove the moveFile.from.asset when referCnt is zero */
    if (referMoveCntMap[relativePath] !== undefined) {
      referMoveCntMap[relativePath]--;
      if (referMoveCntMap[relativePath] === 0) {
        const {relativePath, shortId} = from.asset;
        fs.unlinkSync(path.join(from.rootDir, relativePath));
        await Asset.destroy({
          where: {relativePath, shortId, folderId},
        });
      }
    }
  }
  for (const relativePath of deleteFile) {
    fs.unlinkSync(path.join(rootDir, relativePath));
    await Asset.destroy({
      where: {
        relativePath,
        folderId,
      },
    });
  }
}
