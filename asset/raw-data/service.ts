import {AssetInfoFull} from '../types';

export function toAssetInfoArray(info: AssetInfoFull[] | AssetInfoFull) {
  if (Array.isArray(info)) {
    return info;
  }
  return [info];
}
