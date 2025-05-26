import fs from 'fs';
import path from 'path';
import {logColorful, makeSureDirExist} from '../../service/external';
import {DirAssetMeta} from '../types';
import {getDirAssetStateChange} from './dir-compare';
import {getDirAssetsFullMeta, getDirAssetMetaFilePath, dirAssetMetaToAssetInfoList} from './dir-assets';

export async function runGetDirAssetFullInfoMeta() {
  // const rootDir = path.resolve(__dirname, '..');
  const rootDir = path.resolve(__dirname, '../..');
  const assetMeta = await getDirAssetsFullMeta(rootDir, {
    goThroughDirOptions: {
      maxDepth: 3,
      fileFilter({basename}) {
        return !basename.startsWith('.');
      },
      dirFilter({basename}) {
        return !basename.startsWith('.');
      },
    },
    reCalcId: true,
  });
  logColorful({}, assetMeta);
  const metaFile = getDirAssetMetaFilePath(rootDir);
  fs.writeFileSync(metaFile, `export const meta = ${JSON.stringify(assetMeta)}`);
}

export async function runGetDirAssetStateChange() {
  const rootDir = path.resolve(__dirname, '..');
  const metaFile = getDirAssetMetaFilePath(rootDir);
  if (!fs.existsSync(metaFile)) {
    throw new Error(`metaFile not found: ${metaFile}`);
  }
  const meta = require(metaFile).meta as DirAssetMeta;
  const assetInfoList = dirAssetMetaToAssetInfoList(meta);
  const results = await getDirAssetStateChange(rootDir, assetInfoList);
  logColorful({}, results);
}
