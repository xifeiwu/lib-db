import path from 'path';
import {getAssetInfo, sha1AsId} from './file-info';
import {logColorful} from '../../service/external';

export async function runGetSha1Info() {
  const fullPath = path.join(process.env.HOME, 'Documents', 'book/HTTP权威指南[7rkqcO].pdf');
  const {id, shortId} = await sha1AsId(fullPath);
  logColorful({}, id, shortId);
}

export async function runGetAssetInfo() {
  const relativePath = 'book/HTTP权威指南[7rkqcO].pdf';
  const rootDir = path.join(process.env.HOME, 'Documents');
  const assetInfo = await getAssetInfo(rootDir, relativePath);
  logColorful({}, assetInfo);
}
