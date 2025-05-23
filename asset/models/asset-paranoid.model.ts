import {Model, Table} from 'sequelize-typescript';
import {AssetBase} from './asset-base.model';

@Table({
  tableName: 'asset_paranoid',
  timestamps: true,
  paranoid: true,
})
export class AssetParanoid<T extends Model<T> = any> extends AssetBase<T> {}
