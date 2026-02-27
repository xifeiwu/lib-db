import {DataTypes} from 'sequelize';
import {BelongsTo, Column, DataType, ForeignKey, Is, Model, Table} from 'sequelize-typescript';
import {shouldBetween0And100} from '../../service';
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
  })
  declare folder: AssetFolder;
}
