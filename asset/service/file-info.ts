import fs from 'fs';
import path from 'path';
import {Asset} from '../models';
import {hashData} from '../../service/external';
import {SHORT_ID_LENGTH} from './constant';

export async function sha1AsId(fullPath: string): Promise<Pick<Asset<any>, 'id' | 'shortId'>> {
  if (!fs.existsSync(fullPath)) {
    throw new Error(`file not exist: ${fullPath}`);
  }
  const sha1 = await hashData(fs.createReadStream(fullPath), {algorithm: 'sha1', encode: 'base64url'});
  return {
    id: sha1,
    shortId: sha1.substring(0, SHORT_ID_LENGTH),
  };
}

export async function getAssetInfo(rootDir: string, relativePath: string) {
  const fullPath = path.resolve(rootDir, relativePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`File not exist: ${fullPath}`);
  }
  const stat = fs.statSync(fullPath);
  const {size, ctime, mtime} = stat;

  const extname = path.extname(fullPath);
  // const sha1 = await hashData(fs.createReadStream(fullPath), {algorithm: 'sha1', encode: 'base64url'});
  // const shortId = sha1.substring(0, 6);
  const {id, shortId} = await sha1AsId(fullPath);
  const assetInfo: Partial<Asset<any>> = {
    id,
    shortId,
    size,
    relativePath,
    extname,
    changeDate: ctime,
    modifyDate: mtime,
  };
  return assetInfo;
}
