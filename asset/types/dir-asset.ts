/**
 * Describe all asset info of dir in tree format
 */

import {AssetInfoFull} from '../types';

// export type AssetMeta = DirAssetMeta | AssetInfoFull;
export type DirAssetTree = {
  rootDir?: string;
  relativePath: string;
  children?: Array<DirAssetTree | AssetInfoFull>;
};
