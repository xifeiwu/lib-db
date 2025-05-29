import fs from 'fs';
import path from 'path';
import {
  GetFileListOption,
  getFileList,
  getFileInfoTree,
  GoThroughDirOptions,
  FileInfoTreeItem,
  makeSureDirExist,
  formatDate,
  getPathWithBasenaneSuffix,
  rerequire,
  logColorful,
} from '../../service/external';
import {
  AssetInfoFull,
  GetAssetInfoParams,
  DirAssetTree,
  ShortIdToAssetInfo,
  AssetInfoPartial,
} from '../types';
import {getAssetInfo} from './asset-info';

async function getOneAssetMeta(
  item: FileInfoTreeItem,
  getAssetInfoParams: Omit<GetAssetInfoParams, 'relativePath'>
): Promise<DirAssetTree | AssetInfoFull> {
  const {relativePath, children: fileList, stat} = item;
  if (stat.isDirectory()) {
    /** make sure children exist for dir path */
    const children: Array<DirAssetTree | AssetInfoFull> = [];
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

export function getDirMetaDir(rootDir: string) {
  const metaDir = path.join(rootDir, '.meta');
  makeSureDirExist(metaDir, {isDir: true});
  return metaDir;
}

export function getDirAssetMetaFilePath(rootDir: string) {
  const metaDir = getDirMetaDir(rootDir);
  return path.resolve(metaDir, 'index.ts');
}

export function getMetaByDir(rootDir: string) {
  const metaFile = getDirAssetMetaFilePath(rootDir);
  if (!fs.existsSync(metaFile)) {
    throw new Error(
      `Can't found meta info of dir ${rootDir}, please generate assets meta by function getDirAssetsFullMeta`
    );
  }
  const meta = rerequire(metaFile).meta as DirAssetTree;
  return meta;
}

async function getDirAssetTree(
  rootDir: string,
  options?: Pick<GetAssetInfoParams, 'reCalcId' | 'appendShortId'> & {
    goThroughDirOptions?: GoThroughDirOptions;
  }
): Promise<Required<DirAssetTree>> {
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
  const meta = (await getOneAssetMeta(fileTree, {...getAssetInfoParams, rootDir})) as DirAssetTree;
  meta.rootDir = rootDir;
  return meta as Required<DirAssetTree>;
}

export async function getAssetFullInfoTreeOfDir(
  rootDir: string,
  options?: Pick<GetAssetInfoParams, 'reCalcId' | 'appendShortId'> & {
    goThroughDirOptions?: GoThroughDirOptions;
  }
): Promise<Required<DirAssetTree>> {
  return await getDirAssetTree(rootDir, {...(options ?? {}), reCalcId: true});
}

/**
 * dir assetPartialInfoMeta is mainly used for meta compare
 */
export async function getAssetPartialInfoTreeOfDir(
  rootDir: string,
  options?: Pick<GetAssetInfoParams, 'reCalcId' | 'appendShortId'> & {
    goThroughDirOptions?: GoThroughDirOptions;
  }
): Promise<Required<DirAssetTree>> {
  return await getDirAssetTree(rootDir, {...(options ?? {}), reCalcId: false});
}

export async function saveDirAssetTree(rootDir: string, meta: DirAssetTree) {
  const metaFile = getDirAssetMetaFilePath(rootDir);
  fs.writeFileSync(metaFile, `export const meta = ${JSON.stringify(meta)}`);
}

export function assetInfoTreeToList(tree: DirAssetTree) {
  const results: AssetInfoFull[] = [];
  function traverse(meta: DirAssetTree | AssetInfoFull) {
    const {children} = meta as DirAssetTree;
    if (!Array.isArray(children)) {
      results.push(meta as AssetInfoFull);
    } else {
      children.map(traverse);
    }
  }
  traverse(tree);
  return results;
}

export function assetInfoListToTree(assetInfoList: AssetInfoPartial[], rootDir: string) {
  const tree: DirAssetTree = {rootDir, relativePath: '.', children: []};
  function insertOne(relativePath, info: AssetInfoPartial) {
    const normalized = path.normalize(relativePath);
    const parts = normalized.split(path.sep).slice(0, -1);
    let tmpChildren = tree.children;
    let part: string;
    while ((part = parts.shift()) !== undefined) {
      const target = tmpChildren.find(it => it.relativePath === part);
      if (!target) {
        const children: DirAssetTree['children'] = [];
        tmpChildren.push({relativePath: part, children});
        tmpChildren = children;
      } else {
        tmpChildren = (target as DirAssetTree).children;
      }
    }
    let target: DirAssetTree | AssetInfoPartial;
    if (target = tmpChildren.find(it => it.relativePath === info.relativePath)) {
      logColorful({color: 'red'}, `There shouldn't be two child have same relativePath, how to handle this?`);
    }
    tmpChildren.push(info);
  }
  for (const info of assetInfoList) {
    const {relativePath} = info;
    if (!relativePath) {
      throw new Error(`relativePath not found for: ${relativePath}`);
    }
    insertOne(relativePath, info);
  }
  return tree;
}

export async function getAssetFullInfoListOfDir(
  rootDir: string,
  options?: Pick<GetAssetInfoParams, 'reCalcId' | 'appendShortId'> & {
    goThroughDirOptions?: GoThroughDirOptions;
  }
): Promise<AssetInfoFull[]> {
  const dirMeta = await getAssetFullInfoTreeOfDir(rootDir, options);
  return assetInfoTreeToList(dirMeta);
}

export async function getAssetsPartailInfoListOfDir(
  rootDir: string,
  options?: Pick<GetAssetInfoParams, 'reCalcId' | 'appendShortId'> & {
    goThroughDirOptions?: GoThroughDirOptions;
  }
): Promise<AssetInfoFull[]> {
  const dirMeta = await getAssetPartialInfoTreeOfDir(rootDir, options);
  return assetInfoTreeToList(dirMeta);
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

export function saveDirMeta(rootDir: string, assetInfoList: AssetInfoFull[]) {
  const infoTree = assetInfoListToTree(assetInfoList, rootDir);
  const metaFile = getDirAssetMetaFilePath(rootDir);
  if (fs.existsSync(metaFile)) {
    fs.renameSync(
      metaFile,
      getPathWithBasenaneSuffix(metaFile, formatDate(new Date(), '-yyyy-MM-dd-hh:mm:ss'))
    );
  }
  saveDirAssetTree(rootDir, infoTree);
}

/**
 * @deprecated by getDirAssetInfoList
 * @param targetDir
 * @param options
 * @returns
 */
// export async function getAssetInfoOfDir(
//   targetDir: string,
//   options?: GetAssetInfoParams & {getFileListOption?: GetFileListOption}
// ) {
//   const {
//     getFileListOption = {
//       dirFilter({basename}) {
//         return !basename.startsWith('.');
//       },
//       fileFilter({basename}) {
//         return !basename.startsWith('.');
//       },
//     },
//     ...getAssetInfoParams
//   } = options ?? {};
//   const idToFileInfo: ShortIdToAssetInfo = {};
//   const fileList = getFileList(targetDir, getFileListOption);
//   for (const relativePath of fileList) {
//     const fileAssetsInfo = await getAssetInfo({relativePath, rootDir: targetDir, ...getAssetInfoParams});
//     const {shortId} = fileAssetsInfo;
//     if (!idToFileInfo[shortId]) {
//       idToFileInfo[shortId] = fileAssetsInfo;
//     } else {
//       if (!Array.isArray(idToFileInfo[shortId])) {
//         idToFileInfo[shortId] = [idToFileInfo[shortId]];
//       }
//       idToFileInfo[shortId].push(fileAssetsInfo);
//     }
//   }
//   return idToFileInfo;
// }
