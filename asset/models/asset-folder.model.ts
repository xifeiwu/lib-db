import {BelongsTo, Column, DataType, ForeignKey, HasMany, Model, Table} from 'sequelize-typescript';
import {Asset} from './asset.model';

@Table({
  tableName: 'asset_folder',
  timestamps: true,
})
export class AssetFolder extends Model<AssetFolder> {
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  declare id: number;
  @Column({
    type: 'varchar(512)',
    comment: 'root dirname',
  })
  declare dirname: string;

  @HasMany(() => Asset)
  assets: Asset[];
}
