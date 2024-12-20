import {AllowNull, BeforeUpdate, Column, DataType, Is, Model, Table} from 'sequelize-typescript';
import {isNumber} from '../../service/external';
import {DataTypes, InferAttributes} from 'sequelize';
import {shouldBetween0And100} from '../../service';

@Table({
  tableName: 'bookmark',
  timestamps: true,
})
export class Bookmark extends Model<Bookmark> {
  @Column({
    type: 'char(27)',
    field: 'id',
    primaryKey: true,
    comment: 'sha1 base64url digest for bookmark href',
  })
  public id: string;
  @Column({
    type: 'varchar(256)',
    field: 'href',
  })
  public href: string;
  @Column({
    type: 'varchar(512)',
    field: 'title',
  })
  public title: string;

  @Column({
    type: DataType.TEXT,
    field: 'favicon',
    comment: 'favicon for the site',
  })
  public favicon: string;
  @Is('shouldBetween0And100', shouldBetween0And100)
  @Column({
    field: 'quality',
    type: DataTypes.TINYINT,
    defaultValue: 0,
    comment: 'bookmark quality',
  })
  public quality: number;
  // @Column({
  //   type: DataType.TEXT,
  //   field: 'summary',
  //   comment: 'summary for the href',
  // })
  // public summary: string;
  @Column({
    type: 'varchar(192)',
    field: 'origin',
  })
  public origin: string;
}
