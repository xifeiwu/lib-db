import {PartialExcept} from '../../service/external';
import {AssetInfoFull, ShortIdToAssetInfo} from './asset';

/**
 * What should do to import new assets from dir to target dir
 */
export interface ImportNewAssetsAction {
  toAdd: ShortIdToAssetInfo;
  duplcated: Record<string, {from: AssetInfoFull[]; to?: AssetInfoFull[]}>;
  deletedOnTarget: Record<string, {from: AssetInfoFull[]; to?: AssetInfoFull[]}>;
  isNeedAction: boolean;
}

type AssetInfoGetFromCopy = PartialExcept<Partial<AssetInfoFull>, 'sha1' | 'shortId' | 'relativePath'>;
export interface CopyAction {
  from: {
    rootDir: string;
    asset: AssetInfoFull;
  };
  to: {
    rootDir: string;
    asset: AssetInfoGetFromCopy;
  };
}

export interface ActionToAssetsAndMeta {
  copyFiles: Array<CopyAction>;
  moveFiles: Array<CopyAction>;
  deleteFiles: Array<string>;
  // isNeedAction: boolean;
}

export type GetMetaHandler = (rootDir: string) => Promise<{
  insertOrUpdateItem: (assetInfo: AssetInfoFull) => Promise<AssetInfoFull>;
  removeItem: (relativePath: string) => Promise<AssetInfoFull>;
  getItems: () => Promise<AssetInfoFull[]>;
  saveState: () => Promise<AssetInfoFull[]>;
}>;

export interface DoSyncUpAssetActionOptions {
  allActions: Partial<ActionToAssetsAndMeta>;
  getMetaHandler: GetMetaHandler;
  /** do change to asset or not?  */
  notChangeAsset?: boolean;
  dirPrefix?: string;
  logging?: boolean;
}
