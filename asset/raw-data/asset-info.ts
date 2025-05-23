import fs from 'fs';
import path from 'path';
import {AssetBase} from '../models';
import {
  GetFileListOption,
  getFilePathInfo,
  hashData,
  isBoolean,
  isDate,
  toDate,
  getFileList,
  getFileInfoTree,
  GoThroughDirOptions,
  FileInfoTreeItem,
  makeSureDirExist,
} from '../../service/external';
import {SHORT_ID_LENGTH} from './constant';
import {
  AssetInfoPartial,
  AssetInfoFull,
  GetAssetInfoParams,
  IdToAssetInfo,
  DirAssetMeta,
  ShortIdToAssetInfo,
} from '../types';
import {appendShortIdToFilePath, parseFilePath} from './short-id';

export async function getSha1AsId(fullPath: string): Promise<Pick<AssetBase<any>, 'id' | 'shortId'>> {
  if (!fs.existsSync(fullPath)) {
    throw new Error(`file not exist: ${fullPath}`);
  }
  const sha1 = await hashData(fs.createReadStream(fullPath), {algorithm: 'sha1', encode: 'base64url'});
  return {
    id: sha1,
    shortId: sha1.substring(0, SHORT_ID_LENGTH),
  };
}

/**
 * Get info from asset, try to avoid sha1 calculation as much as possible
 * @returns
 */
export async function getAssetInfo(options?: GetAssetInfoParams): Promise<AssetInfoPartial> {
  const {relativePath, rootDir, reCalcId, appendShortId} = options ?? {};
  const fullPath = path.join(rootDir, relativePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`File not exist: ${fullPath}`);
  }
  const {shortId: shortIdFromName, extname} = parseFilePath(fullPath);
  let sha1: string;
  let shortId = shortIdFromName;
  let newRelativePath = relativePath;
  if (reCalcId) {
    const sha1Info = await getSha1AsId(fullPath);
    sha1 = sha1Info.id;
    if (shortIdFromName !== sha1Info.shortId) {
      shortId = sha1Info.shortId;
      /** If shortIdFromBaseName exist and different from shortId calculated, we should update shortId on file basename */
      if (shortIdFromName || appendShortId) {
        newRelativePath = appendShortIdToFilePath(relativePath, shortIdFromName);
        if (newRelativePath !== relativePath) {
          fs.renameSync(path.resolve(rootDir, fullPath), path.resolve(rootDir, newRelativePath));
        }
      }
    }
  }
  /** file stat may be change by action of appendIdToFile */
  const newFullPath = path.resolve(rootDir, newRelativePath);
  const stat = fs.statSync(newFullPath);
  const {ctime, mtime, size: sizeInByte} = stat;
  const assetInfo: AssetInfoPartial = {
    relativePath: newRelativePath,
    changeDate: ctime,
    modifyDate: mtime,
    size: sizeInByte,
    extname,
  };
  /** add prop id only when id exist, as all props of assetInfo will be used for asset compare */
  if (sha1) {
    assetInfo.sha1 = sha1;
  }
  if (shortId) {
    assetInfo.shortId = shortId;
  }
  return assetInfo;
}

export async function getFullAssetInfo(options: GetAssetInfoParams): Promise<AssetInfoFull> {
  const assetInfo = await getAssetInfo({...options, reCalcId: true});
  return assetInfo as AssetInfoFull;
}

export async function toFullAssetInfo(
  assetInfo: AssetInfoPartial,
  rootDir: string,
  options?: Pick<GetAssetInfoParams, 'appendShortId'>
): Promise<AssetInfoFull> {
  const {sha1, shortId, relativePath} = assetInfo;
  /** id is undefined means, shortId is got from filePath, which is not correct maybe. */
  if (sha1 === undefined) {
    return getAssetInfo({
      relativePath,
      rootDir,
      ...(options ?? {}),
      reCalcId: true,
    }) as Promise<Required<AssetInfoPartial>>;
  }
  return {...assetInfo, sha1, shortId};
}

/**
 * @deprecated by getDirAssetInfoList
 * @param targetDir
 * @param options
 * @returns
 */
export async function getAssetInfoOfDir(
  targetDir: string,
  options?: GetAssetInfoParams & {getFileListOption?: GetFileListOption}
) {
  const {
    getFileListOption = {
      dirFilter({basename}) {
        return !basename.startsWith('.');
      },
      fileFilter({basename}) {
        return !basename.startsWith('.');
      },
    },
    ...getAssetInfoParams
  } = options ?? {};
  const idToFileInfo: IdToAssetInfo = {};
  const fileList = getFileList(targetDir, getFileListOption);
  for (const relativePath of fileList) {
    const fileAssetsInfo = await getAssetInfo({relativePath, rootDir: targetDir, ...getAssetInfoParams});
    const {shortId} = fileAssetsInfo;
    if (!idToFileInfo[shortId]) {
      idToFileInfo[shortId] = fileAssetsInfo;
    } else {
      if (!Array.isArray(idToFileInfo[shortId])) {
        idToFileInfo[shortId] = [idToFileInfo[shortId]];
      }
      idToFileInfo[shortId].push(fileAssetsInfo);
    }
  }
  return idToFileInfo;
}

async function getOneAssetMeta(
  item: FileInfoTreeItem,
  getAssetInfoParams: Omit<GetAssetInfoParams, 'relativePath'>
): Promise<DirAssetMeta | AssetInfoFull> {
  const {relativePath, children: fileList, stat} = item;
  if (stat.isDirectory()) {
    /** make sure children exist for dir path */
    const children: Array<DirAssetMeta | AssetInfoFull> = [];
    for (const file of fileList) {
      children.push(await getOneAssetMeta(file, getAssetInfoParams));
    }
    return {
      relativePath,
      children,
    };
  }
  if (Array.isArray(fileList)) {
    throw new Error(`children should not exist in file`);
  }
  return (await getAssetInfo({...getAssetInfoParams, relativePath})) as AssetInfoFull;
}

export function getDirAssetMetaFile(rootDir: string) {
  const metaDir = path.join(rootDir, '.meta');
  makeSureDirExist(metaDir, {isDir: true});
  return path.resolve(metaDir, 'index.ts');
}

export async function getDirAssetMeta(
  rootDir: string,
  options?: Pick<GetAssetInfoParams, 'reCalcId' | 'appendShortId'> & {
    goThroughDirOptions?: GoThroughDirOptions;
  }
): Promise<Required<DirAssetMeta>> {
  const {
    goThroughDirOptions = {
      dirFilter({basename}) {
        return !basename.startsWith('.');
      },
      fileFilter({basename}) {
        return !basename.startsWith('.');
      },
    },
    ...getAssetInfoParams
  } = options ?? {};
  if (!fs.existsSync(rootDir) || !fs.statSync(rootDir).isDirectory()) {
    throw new Error(`Not exist or is not directory: ${rootDir}`);
  }
  const fileTree = getFileInfoTree(rootDir, goThroughDirOptions);
  const meta = (await getOneAssetMeta(fileTree, {...getAssetInfoParams, rootDir})) as DirAssetMeta;
  meta.rootDir = rootDir;
  return meta as Required<DirAssetMeta>;
}

export function dirAssetMetaToAssetInfoList(meta: DirAssetMeta) {
  const results: AssetInfoFull[] = [];
  function traverse(meta: DirAssetMeta | AssetInfoFull) {
    const {children} = meta as DirAssetMeta;
    if (!Array.isArray(children)) {
      results.push(meta as AssetInfoFull);
    } else {
      children.map(traverse);
    }
  }
  traverse(meta);
  return results;
}

export async function getDirAssetInfoList(
  rootDir: string,
  options?: Pick<GetAssetInfoParams, 'reCalcId' | 'appendShortId'> & {
    goThroughDirOptions?: GoThroughDirOptions;
  }
) {
  const dirMeta = await getDirAssetMeta(rootDir, options);
  return dirAssetMetaToAssetInfoList(dirMeta);
}

export function getShortIdToAssetInfo(infoList: AssetInfoFull[]): ShortIdToAssetInfo {
  const results: ShortIdToAssetInfo = {};
  for (const info of infoList) {
    const {shortId} = info;
    if (results[shortId]) {
      if (!Array.isArray(results[shortId])) {
        results[shortId] = [results[shortId]];
      }
      results[shortId].push(info);
    } else {
      results[shortId] = info;
    }
  }
  return results;
}

export function getAssetInfoByShortId(
  shortIdToAssetInfo: ShortIdToAssetInfo,
  shortId: string
): AssetInfoFull {
  const info = shortIdToAssetInfo[shortId];
  if (!info) {
    return null;
  }
  if (Array.isArray(info)) {
    if (info.length > 0) {
      return info[0];
    }
    return null;
  }
  return info;
}

export function getRelativePathToAssetInfo(infoList: AssetInfoFull[]) {
  const results: Record<string, AssetInfoFull> = {};
  for (const info of infoList) {
    const {relativePath} = info;
    results[relativePath] = info;
  }
  return results;
}
