import {ModelCtor, Sequelize} from 'sequelize-typescript';
import {AssetBase, AssetFolderBase} from '../service';
import {GetMetaHandlersOptions} from '../../service/external';

export interface DbMetaHandlerConfig extends GetMetaHandlersOptions {
  Asset: ModelCtor<AssetBase>;
  Folder: ModelCtor<AssetFolderBase>;
  sequelize: Sequelize;
}
