import {AllowNull, BeforeUpdate, Column, DataType, Is, Model, Table} from 'sequelize-typescript';
import {isNumber} from '../../service/external';
import {DataTypes, InferAttributes} from 'sequelize';
import {shouldBetween0And100} from '../../service';

@Table({
  tableName: 'bookmark_tag_value',
  timestamps: true,
})
export class BookmarkTagValue extends Model<BookmarkTagValue> {
  @Column({
    type: 'char(27)',
    field: 'id',
    primaryKey: true,
    comment: 'sha1 base64url digest for bookmark tag name',
  })
  public id: string;
  @Column({
    type: 'varchar(256)',
    field: 'name',
  })
  public name: string;
  @Column({
    type: 'varchar(256)',
    field: 'name',
  })
  public style: string;
  // @Is('shouldBetween0And100', shouldBetween0And100)
  // @Column({
  //   field: 'level',
  //   type: DataTypes.TINYINT,
  //   defaultValue: 0,
  //   comment: 'bookmark quality',
  // })
  // public quality: number;
  // @Column({
  //   type: DataType.TEXT,
  //   field: 'data',
  //   comment: 'summary for the href',
  // })
  // public summary: string;
  // @Column({
  //   type: 'varchar(192)',
  //   field: 'name',
  // })
  // public origin: string;
}
