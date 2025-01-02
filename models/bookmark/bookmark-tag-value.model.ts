import {Column, Model, Table} from 'sequelize-typescript';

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
  declare id: string;
  @Column({
    type: 'varchar(256)',
    field: 'tag name',
  })
  declare name: string;
  @Column({
    type: 'varchar(512)',
    field: 'description for this tag',
  })
  declare description: string;
  @Column({
    type: 'varchar(512)',
    field: 'style for how to represent this tag for frontend',
  })
  declare style: string;
}
