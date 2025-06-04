import {isBoolean, isDate, toDate} from '../../service/external';
import {AssetInfoFull} from '../types';

export function compareAssetProp(
  fileValue: Date | boolean | number | string,
  dbValue: Date | boolean | number | string
) {
  if (isDate(fileValue)) {
    /** accurate is millisecond */
    const fileDateInMs = toDate(fileValue as Date | string).getTime();
    const dbDateInMs = toDate(dbValue as Date | string).getTime();
    return fileDateInMs === dbDateInMs;
  } else if (isBoolean(fileValue)) {
    return fileValue == Boolean(dbValue);
  } else {
    return fileValue === dbValue;
  }
}
/**
 * Get the diff between these two assetInfo, to get what should be changed if we want make properties of item the same as properties of refer
 * @param refer only compare props of refer
 * @param item asset info on db
 */
export function diffAssets(refer: AssetInfoFull, item: AssetInfoFull) {
  const diff: Partial<AssetInfoFull> = {};
  for (const key of ['sha1', 'shortId', 'relativePath', 'extname', 'size', 'modifyDate', 'changeDate']) {
    if (refer[key] !== undefined && !compareAssetProp(refer[key], item[key])) {
      diff[key] = refer[key];
    }
  }
  if (Object.keys(diff).length > 0) {
    return diff;
  } else {
    return null;
  }
}
