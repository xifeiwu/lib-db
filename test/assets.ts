import fs from 'fs';
import path from 'path';
import {Table} from 'sequelize-typescript';
import {Assets as AssetsBase} from '../assets/assets.model';
import {getInstance} from '../service';
import {forceSync} from '../service/utils';
import {getFileInfoList, logColorful, hashStream} from '../service/external';

@Table({
  tableName: 'assets',
})
class Assets extends AssetsBase<Assets> {}

export async function reCreateTable() {
  const sequelize = await getInstance({models: [Assets]}, {dbSource: 'local_explorer_explore'});
  await forceSync(sequelize);
  await sequelize.close();
}

const maxSize = 1024 * 1024 * 50;
export async function insertAssets() {
  const rootDir = path.resolve(process.env.HOME, 'Downloads');
  const fileInfoList = getFileInfoList(rootDir, {
    dirFilter({fileName, relativePath}) {
      return !fileName.startsWith('.');
    },
    fileFilter({fileName, relativePath}) {
      return !fileName.startsWith('.');
    },
  });
  const duplicateFile: string[][] = [];
  const assetsInfoList: Partial<Assets>[] = [];
  const assetsInfoMap: {
    [key: string]: Partial<Assets>;
  } = {};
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
    const sha1 = await hashStream(fs.createReadStream(fullPath), {algorithm: 'sha1', encode: 'base64url'});
    const shortId = sha1.substring(0, 6);
    const assetsInfo: Partial<Assets> = {
      id: sha1,
      shortId,
      size,
      relativePath,
      changeDate: ctime,
      modifyDate: mtime,
    };
    /** Avoid insert file info with same sha1 */
    if (assetsInfoMap[sha1]) {
      duplicateFile.push([sha1, relativePath, assetsInfoMap[sha1].relativePath]);
      continue;
    }
    assetsInfoMap[sha1] = assetsInfo;
    assetsInfoList.push(assetsInfo);
    // const record = await Assets.create(assetsInfo);
  }
  const sequelize = await getInstance({models: [Assets]}, {dbSource: 'local_explorer_explore'});
  await forceSync(sequelize);
  await Assets.bulkCreate(assetsInfoList);
  await sequelize.close();
  logColorful({}, assetsInfoList);
}
