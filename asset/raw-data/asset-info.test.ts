import path from 'path';
import {getAssetInfo, getDirAssetMeta, getSha1AsId} from './asset-info';
import {logColorful} from '../../service/external';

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
  const dirAssetMeta = await getDirAssetMeta(rootDir, {
    goThroughDirOptions: {
      maxDepth: 3,
      fileFilter({basename}) {
        return !basename.startsWith('.');
      },
      dirFilter({basename}) {
        return !basename.startsWith('.');
      },
    },
  });
  logColorful({}, dirAssetMeta);
}
