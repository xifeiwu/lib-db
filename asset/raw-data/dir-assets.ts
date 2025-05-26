import fs from 'fs';
import path from 'path';
import {
  GetFileListOption,
  getFileList,
  getFileInfoTree,
  GoThroughDirOptions,
  FileInfoTreeItem,
  makeSureDirExist,
} from '../../service/external';
import {AssetInfoFull, GetAssetInfoParams, IdToAssetInfo, DirAssetMeta, ShortIdToAssetInfo} from '../types';
import {getAssetInfo} from './asset-info';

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

export function getDirAssetMetaFilePath(rootDir: string) {
  const metaDir = path.join(rootDir, '.meta');
  makeSureDirExist(metaDir, {isDir: true});
  return path.resolve(metaDir, 'index.ts');
}

async function getDirAssetInfoMeta(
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

export async function getDirAssetsFullMeta(
  rootDir: string,
  options?: Pick<GetAssetInfoParams, 'reCalcId' | 'appendShortId'> & {
    goThroughDirOptions?: GoThroughDirOptions;
  }
): Promise<Required<DirAssetMeta>> {
  return await getDirAssetInfoMeta(rootDir, {...(options ?? {}), reCalcId: true});
}

/**
 * dir assetPartialInfoMeta is mainly used for meta compare
 */
export async function getDirAssetsPartialMeta(
  rootDir: string,
  options?: Pick<GetAssetInfoParams, 'reCalcId' | 'appendShortId'> & {
    goThroughDirOptions?: GoThroughDirOptions;
  }
): Promise<Required<DirAssetMeta>> {
  return await getDirAssetInfoMeta(rootDir, {...(options ?? {}), reCalcId: false});
}

export async function saveDirAssetsMeta(rootDir: string, meta: DirAssetMeta) {
  const metaFile = getDirAssetMetaFilePath(rootDir);
  fs.writeFileSync(metaFile, `export const meta = ${JSON.stringify(meta)}`);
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

export function 

export async function getAssetFullInfoListOfDir(
  rootDir: string,
  options?: Pick<GetAssetInfoParams, 'reCalcId' | 'appendShortId'> & {
    goThroughDirOptions?: GoThroughDirOptions;
  }
): Promise<AssetInfoFull[]> {
  const dirMeta = await getDirAssetsFullMeta(rootDir, options);
  return dirAssetMetaToAssetInfoList(dirMeta);
}

export async function getAssetsPartailInfoListOfDir(
  rootDir: string,
  options?: Pick<GetAssetInfoParams, 'reCalcId' | 'appendShortId'> & {
    goThroughDirOptions?: GoThroughDirOptions;
  }
): Promise<AssetInfoFull[]> {
  const dirMeta = await getDirAssetsPartialMeta(rootDir, options);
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

/**
 * Return the first item of assetInfo list
 * @param shortIdToAssetInfo
 * @param shortId
 * @returns
 */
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
