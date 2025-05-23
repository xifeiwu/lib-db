import fs from 'fs';
import path from 'path';
import {getAssetInfo, getDirAssetMeta, getDirAssetMetaFile, getDirAssetStateChange, getSha1AsId} from './asset-info';
import {logColorful, makeSureDirExist} from '../../service/external';

export async function runGetSha1Info() {
  const fullPath = path.join(process.env.HOME, 'Documents', 'book/HTTP权威指南[7rkqcO].pdf');
  const {id, shortId} = await getSha1AsId(fullPath);
  logColorful({}, id, shortId);
}

export async function runGetAssetInfo() {
  const relativePath = 'book/HTTP权威指南[7rkqcO].pdf';
  const rootDir = path.join(process.env.HOME, 'Documents');
  const assetInfo = await getAssetInfo({rootDir, relativePath});
  logColorful({}, assetInfo);
}

export async function runGetDirAssetMeta() {
  // const rootDir = path.resolve(process.env.HOME, 'Documents');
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
  // const metaDir = path.join(rootDir, '.meta');
  // makeSureDirExist(metaDir, {isDir: true});
  const metaFile = getDirAssetMetaFile(rootDir);
  fs.writeFileSync(metaFile, `export const meta = ${JSON.stringify(assetMeta)}`);
}

export async function runGetDirAssetStateChange() {
  const rootDir = path.resolve(__dirname, '..');
  const results = await getDirAssetStateChange(rootDir);
  logColorful({}, results);
}