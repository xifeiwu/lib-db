import {Column, DataType, Is, Model, Table} from 'sequelize-typescript';
import {DataTypes} from 'sequelize';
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
    type: 'varchar(512)',
    field: 'href',
  })
  public href: string;
  @Column({
    type: 'varchar(512)',
    field: 'title',
  })
  public title: string;
  @Is('shouldBetween0And100', shouldBetween0And100)
  @Column({
    field: 'quality',
    type: DataTypes.TINYINT,
    defaultValue: 0,
    comment: 'bookmark quality',
  })
  public quality: number;
  @Is('shouldBetween0And100', shouldBetween0And100)
  @Column({
    field: 'understood',
    type: DataTypes.TINYINT,
    defaultValue: 0,
    comment: 'how many percentage of bookmark content is understood',
  })
  public understood: number;
  // @Column({
  //   type: DataType.TEXT,
  //   field: 'summary',
  //   comment: 'summary for the href',
  // })
  // public summary: string;
  @Column({
    type: 'varchar(192)',
    field: 'origin parsed from href property',
  })
  public origin: string;
  @Column({
    type: DataType.TEXT,
    field: 'favicon',
    comment: `favicon parsed from the content of the site's first page`,
  })
  public favicon: string;
}
