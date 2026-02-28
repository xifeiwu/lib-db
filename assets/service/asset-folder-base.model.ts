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
    allowNull: false,
    unique: true,
  })
  declare fullpath: string;

  // @HasMany(() => Asset)
  declare assets: AssetBase[];
}
