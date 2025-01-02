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
    primaryKey: true,
    comment: 'sha1 base64url digest for bookmark href',
  })
  declare public id: string;
  @Column({
    type: 'varchar(512)',
  })
  declare public href: string;
  @Column({
    type: 'varchar(512)',
    comment: 'html title for this bookmark'
  })
  declare public title: string;
  @Is('shouldBetween0And100', shouldBetween0And100)
  @Column({
    type: DataTypes.TINYINT,
    defaultValue: 0,
    comment: 'bookmark quality',
  })
  declare public quality: number;
  @Is('shouldBetween0And100', shouldBetween0And100)
  @Column({
    type: DataTypes.TINYINT,
    defaultValue: 0,
    comment: 'how many percentage of bookmark content is understood',
  })
  declare public understood: number;
  @Column({
    type: 'varchar(192)',
    field: 'origin parsed from href property',
  })
  declare public origin: string;
  @Column({
    type: DataType.TEXT,
    comment: `favicon parsed from the content of the site's first page`,
  })
  declare public favicon: string;
}
