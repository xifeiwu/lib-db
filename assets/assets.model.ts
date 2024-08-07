import {DataTypes} from 'sequelize';
import {Column, CreatedAt, Is, Model, UpdatedAt} from 'sequelize-typescript';
import {shouldBetween0And100} from '../service';

// export interface AssetsProps {
//   id: string;
//   sha1: string;
//   level: number;
//   createDate: Date;
//   modifyDate: Date;
//   isDeleted: boolean;
//   size: number;
//   relativePath: string;
//   createAt: Date;
//   updatedAt: Date;
// }
export class Assets<T extends Model<T>> extends Model<T> {
  @Column({
    type: 'char(27)',
    field: 'id',
    primaryKey: true,
    comment: 'sha1 encode with base64url',
  })
  public id: string;
  // @Column({
  //   type: 'char(6)',
  //   field: 'short_id',
  //   allowNull: false,
  //   comment: 'first 6 bytes of id',
  // })
  // public shortId: string;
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
    allowNull: false,
    comment: 'is asset deleted',
  })
  public isDeleted: boolean;
  @Column({
    field: 'access_date',
    type: DataTypes.DATE(3),
    allowNull: false,
  })
  public lastAccessDate: Date;
  @Column({
    field: 'access_count',
    type: DataTypes.INTEGER.UNSIGNED,
    defaultValue: 0,
    allowNull: false,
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
    allowNull: false,
    type: DataTypes.STRING,
  })
  public relativePath: string;
  @Column({
    field: 'change_date',
    type: DataTypes.DATE(3),
    allowNull: false,
  })
  public changeDate: Date;
  @Column({
    field: 'modify_date',
    type: DataTypes.DATE(3),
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
