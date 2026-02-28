import {ModelCtor, Sequelize} from 'sequelize-typescript';
import {AssetBase, AssetFolderBase} from '../service';

export interface DbMetaHandlerConfig {
  Asset: ModelCtor<AssetBase>;
  Folder: ModelCtor<AssetFolderBase>;
  sequelize: Sequelize;
}
