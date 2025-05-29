import {ModelCtor, Sequelize} from 'sequelize-typescript';
import {Asset, AssetFolder} from '../models';

export interface DbConfig {
  Asset: ModelCtor<Asset>;
  AssetFolder: ModelCtor<AssetFolder>;
  sequelize: Sequelize;
}
