import {BelongsTo, Column, DataType, ForeignKey, HasMany, Model, Table} from 'sequelize-typescript';

@Table({
  tableName: 'asset_folder_base',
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
  })
  declare dirname: string;
}
