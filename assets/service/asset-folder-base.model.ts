import {BelongsTo, Column, DataType, ForeignKey, HasMany, Model, Table} from 'sequelize-typescript';
import {AssetBase} from './asset-base.model';

@Table({
  tableName: 'asset_folder',
  timestamps: true,
})
export class AssetFolderBase<T extends Model<T> = any> extends Model<T> {
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  declare id: number;
  @Column({
    type: 'varchar(512)',
    comment: 'root dirname',
    unique: true,
  })
  declare dirname: string;

  // @HasMany(() => Asset)
  declare assets: AssetBase[];
}
