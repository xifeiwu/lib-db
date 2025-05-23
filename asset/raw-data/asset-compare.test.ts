import fs from 'fs';
import path from 'path';
import {
  dirAssetMetaToAssetInfoList,
  getAssetInfo,
  getDirAssetMeta,
  getDirAssetMetaFile,
  getSha1AsId,
} from './asset-info';
import {logColorful, makeSureDirExist} from '../../service/external';
import {DirAssetMeta} from '../types';
import {getDirAssetStateChange} from './asset-compare';

export async function runGetDirAssetMeta() {
  const rootDir = path.resolve(__dirname, '..');
  const assetMeta = await getDirAssetMeta(rootDir, {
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
  const metaFile = getDirAssetMetaFile(rootDir);
  fs.writeFileSync(metaFile, `export const meta = ${JSON.stringify(assetMeta)}`);
}

export async function runGetDirAssetStateChange() {
  const rootDir = path.resolve(__dirname, '..');
  const metaFile = getDirAssetMetaFile(rootDir);
  if (!fs.existsSync(metaFile)) {
    throw new Error(`metaFile not found: ${metaFile}`);
  }
  const meta = require(metaFile).meta as DirAssetMeta;
  const assetInfoList = dirAssetMetaToAssetInfoList(meta);
  const results = await getDirAssetStateChange(rootDir, assetInfoList);
  logColorful({}, results);
}
