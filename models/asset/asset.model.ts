import {DataTypes} from 'sequelize';
import {Column, CreatedAt, Is, Model, Table, Unique, UpdatedAt} from 'sequelize-typescript';
import {shouldBetween0And100} from '../../service';

/**
 * This is just a Base Model to make sure it's extensible for different kinds of case
 */
@Table({
  tableName: 'asset',
  // timestamps: true,
})
export class Asset<T extends Model<T>> extends Model<T> {
  @Column({
    type: 'char(27)',
    field: 'id',
    primaryKey: true,
    comment: 'sha1 base64url digest for asset content',
  })
  public id: string;
  @Column({
    type: 'char(8)',
    field: 'short_id',
    allowNull: false,
    unique: true,
    comment: 'first 8 char of id',
  })
  public shortId: string;
  /**
   * TODO: rename to quality
   */
  @Is('shouldBetween0And100', shouldBetween0And100)
  @Column({
    field: 'level',
    type: DataTypes.TINYINT,
    defaultValue: 0,
    comment: 'asset quality',
  })
  public level: number;
  @Column({
    field: 'is_deleted',
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'is asset deleted',
  })
  public isDeleted: boolean;
  @Column({
    type: 'varchar(16)',
    field: 'extname',
    // allowNull: true,
    comment: 'file extname',
  })
  public extname: string;
  @Column({
    field: 'access_date',
    type: DataTypes.DATE(3),
  })
  public lastAccessDate: Date;
  @Column({
    field: 'access_count',
    type: DataTypes.INTEGER,
    defaultValue: 0,
  })
  public accessCount: number;
  @Column({
    field: 'size',
    /** 8Byte */
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false,
  })
  public size: number;
  @Column({
    field: 'relative_path',
    type: DataTypes.STRING,
    allowNull: false,
  })
  public relativePath: string;
  @Column({
    field: 'change_date',
    type: DataTypes.DATE(3),
    comment: 'unix ctime, with accuracy to integet part of millisecond',
    allowNull: false,
  })
  public changeDate: Date;
  @Column({
    field: 'modify_date',
    type: DataTypes.DATE(3),
    comment: 'unix mtime, with accuracy to integet part of millisecond',
    allowNull: false,
  })
  public modifyDate: Date;
  // @Column({
  //   field: 'create_at',
  //   type: DataTypes.DATE(3),
  // })
  // @CreatedAt
  // public createAt: Date;
  // @Column({
  //   field: 'updated_at',
  //   type: DataTypes.DATE(3),
  // })
  // @UpdatedAt
  // public updatedAt: Date;
}
