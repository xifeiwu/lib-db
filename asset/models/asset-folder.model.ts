import {BelongsTo, Column, DataType, ForeignKey, HasMany, Model, Table} from 'sequelize-typescript';
import {Asset} from './asset.model';
import {AssetFolderBase} from '../service';

@Table({
  tableName: 'asset_folder',
  timestamps: true,
})
export class AssetFolder extends AssetFolderBase<AssetFolder> {
  @HasMany(() => Asset)
  declare assets: Asset[];
}
