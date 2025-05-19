import fs from 'fs';
import path from 'path';
import {getFilePathInfo, parseBasename} from '../../service/external';
import {SHORT_ID_LENGTH, REG_SHORT_ID} from './constant';

interface ParseResult {
  matched: string;
  shortId: string;
  bareBasename: string;
  extname: string;
}

function getShortIdSuffix(shortId: string) {
  return '[' + shortId + ']';
}
/**
 * dirname, bareBasename, [shortId], extname
 * @param baseNameWithSuffixId
 * @returns
 */
export function getShortIdInfoFromBasename(basename: string): ParseResult | null {
  const {bareBasename, extname} = parseBasename(basename);
  const execResult = REG_SHORT_ID.exec(bareBasename);
  if (!execResult) {
    return null;
  }
  const [matched, shortId] = execResult;
  return {matched, shortId, bareBasename, extname};
}

export function removeShortIdFromBasename(basename: string) {
  const result = getShortIdInfoFromBasename(basename);
  if (!result) {
    return basename;
  }
  const {matched, bareBasename, extname} = result;
  return bareBasename.substring(0, matched.length * -1) + extname;
}

export function appendShortIdToBasename(basename: string, shortId: string) {
  const result = getShortIdInfoFromBasename(basename);
  if (!result) {
    const {bareBasename, extname} = parseBasename(basename);
    return bareBasename + getShortIdSuffix(shortId) + extname;
  }
  const {matched, bareBasename, extname} = result;
  if (result.shortId === shortId) {
    return basename;
  } else {
    return bareBasename.substring(0, matched.length * -1) + getShortIdSuffix(shortId) + extname;
  }
}

export function appendShortIdToFilePath(filePath: string, shortId: string) {
  if (!shortId) {
    return filePath;
  }
  const {dirname, basename} = getFilePathInfo(filePath);
  return path.join(dirname, appendShortIdToBasename(basename, shortId));
}

export function removeShortIdFromFilePath(filePath: string) {
  const {dirname, basename} = getFilePathInfo(filePath);
  return path.join(dirname, removeShortIdFromBasename(basename));
}
