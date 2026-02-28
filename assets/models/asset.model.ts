import {BelongsTo, Column, DataType, ForeignKey, Table} from 'sequelize-typescript';
import {AssetFolder} from './asset-folder.model';
import {AssetBase} from '../service';

/**
 * It can be used as a Base Model
 * 1. The Base Model should also be added to models list for Sequelize initialization, or the model based on it will not work.
 */
@Table({
  tableName: 'asset',
  timestamps: true,
  paranoid: true,
  indexes: [
    {fields: ['sha1']},
    {fields: ['short_id']},
  ],
})
export class Asset extends AssetBase<Asset> {
  @ForeignKey(() => AssetFolder)
  @Column({
    type: DataType.INTEGER,
    field: 'folder_id',
    primaryKey: true,
  })
  declare folderId: number;
  @BelongsTo(() => AssetFolder, {
    foreignKey: 'folderId',
    targetKey: 'id',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  declare folder: AssetFolder;
}
