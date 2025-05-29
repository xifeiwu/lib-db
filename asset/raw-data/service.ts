import {AssetInfoFull} from '../types';

export function toAssetInfoArray(info: AssetInfoFull[] | AssetInfoFull) {
  if (Array.isArray(info)) {
    return info;
  }
  return [info];
}

export function getOneAssetInfo(info: AssetInfoFull[] | AssetInfoFull) {
  if (Array.isArray(info)) {
    if (info.length === 0) {
      return null;
    }
    return info[0];
  }
  return info;
}
