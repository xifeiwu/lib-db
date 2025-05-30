import {ModelCtor, Sequelize} from 'sequelize-typescript';
import {Asset, AssetFolder} from '../models';

export interface AssetDbConfig {
  Asset: ModelCtor<Asset>;
  AssetFolder: ModelCtor<AssetFolder>;
  sequelize: Sequelize;
}
