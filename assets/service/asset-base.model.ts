import {DataTypes} from 'sequelize';
import {BelongsTo, Column, DataType, ForeignKey, Is, Model, Table} from 'sequelize-typescript';
import {shouldBetween0And100} from '../../service';
import {AssetFolderBase} from './asset-folder-base.model';

/**
 * It can be used as a Base Model
 * 1. The Base Model should also be added to models list for Sequelize initialization, or the model based on it will not work.
 */
@Table({
  tableName: 'asset',
  timestamps: true,
  paranoid: true,
  indexes: [
    {name: 'asset_sha1_idx', fields: ['sha1']},
    {name: 'asset_short_id_idx', fields: ['short_id']},
  ],
})
export class AssetBase<T extends Model<T> = any> extends Model<T> {
  @Column({
    type: 'char(27)',
    field: 'sha1',
    // primaryKey: true,
    comment: 'sha1 base64url digest for asset content',
  })
  declare sha1: string;
  @Column({
    // primaryKey: true,
    field: 'short_id',
    type: 'char(6)',
    allowNull: false,
    comment: 'first 6 char of id',
  })
  declare shortId: string;
  @Column({
    primaryKey: true,
    field: 'relative_path',
    type: DataTypes.STRING,
    allowNull: false,
  })
  declare relativePath: string;
  @Is('shouldBetween0And100', shouldBetween0And100)
  @Column({
    type: DataTypes.TINYINT,
    defaultValue: 0,
    comment: 'asset quality',
  })
  declare quality: number;
  @Column({
    type: 'varchar(16)',
    field: 'extname',
    allowNull: true,
    comment: 'file extname',
  })
  declare extname: string;
  // @Column({
  //   field: 'is_deleted',
  //   type: DataTypes.BOOLEAN,
  //   defaultValue: false,
  //   comment: 'is asset deleted',
  // })
  // declare isDeleted: boolean;
  @Column({
    field: 'size',
    /** 8Byte */
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false,
  })
  declare size: number;
  @Column({
    field: 'change_date',
    type: DataTypes.DATE(3),
    comment: 'unix ctime, with accuracy to integet part of millisecond',
    allowNull: false,
  })
  declare changeDate: Date;
  @Column({
    field: 'modify_date',
    type: DataTypes.DATE(3),
    comment: 'unix mtime, with accuracy to integet part of millisecond',
    allowNull: false,
  })
  declare modifyDate: Date;
  @Column({
    field: 'access_count',
    type: DataTypes.INTEGER,
    defaultValue: 0,
  })
  declare accessCount: number;
  @Column({
    field: 'access_date',
    type: DataTypes.DATE(3),
  })
  declare lastAccessDate: Date;
  @Column({
    type: 'varchar(512)',
    comment: 'description for this asset',
  })
  declare description: string;

  // @ForeignKey(() => AssetFolderBase)
  // @Column({
  //   type: DataType.INTEGER,
  //   field: 'folder_id',
  //   primaryKey: true,
  // })
  declare folderId: number;
  // @BelongsTo(() => AssetFolderBase, {
  //   foreignKey: 'folderId',
  //   targetKey: 'id',
  //   onDelete: 'CASCADE',
  //   onUpdate: 'CASCADE',
  // })
  declare folder: AssetFolderBase;
}
