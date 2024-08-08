import {DataTypes} from 'sequelize';
import {Column, CreatedAt, Is, Model, Unique, UpdatedAt} from 'sequelize-typescript';
import {shouldBetween0And100} from '../service';

/**
 * This is just a Base Model to make sure it's extensible for different kinds of case
 */
export class Asset<T extends Model<T>> extends Model<T> {
  @Column({
    type: 'char(27)',
    field: 'id',
    primaryKey: true,
    comment: 'sha1 encode with base64url',
  })
  public id: string;
  @Column({
    type: 'char(6)',
    field: 'short_id',
    allowNull: false,
    unique: true,
    comment: 'first 6 char of id',
  })
  public shortId: string;
  @Is('shouldBetween0And100', shouldBetween0And100)
  @Column({
    field: 'level',
    type: DataTypes.TINYINT.UNSIGNED,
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
    field: 'access_date',
    type: DataTypes.DATE(3),
  })
  public lastAccessDate: Date;
  @Column({
    field: 'access_count',
    type: DataTypes.INTEGER.UNSIGNED,
    defaultValue: 0,
  })
  public accessCount: number;
  @Column({
    field: 'size',
    /** 8Byte */
    type: DataTypes.BIGINT.UNSIGNED,
    allowNull: false,
    defaultValue: 0,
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
    comment: 'record unix ctime, with accuracy to second',
    allowNull: false,
  })
  public changeDate: Date;
  @Column({
    field: 'modify_date',
    type: DataTypes.DATE(3),
    comment: 'record unix mtime, with accuracy to second',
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
