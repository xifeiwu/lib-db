import {Column, ForeignKey, Is, Model, Table, DataType} from 'sequelize-typescript';
import {Bookmark} from './bookmark.model';
import {BookmarkTagValue} from './bookmark-tag-value.model';
import {shouldBetween0And100} from '../../service';

@Table({
  tableName: 'bookmark_tag',
  timestamps: true,
})
export class BookmarkTag extends Model<BookmarkTag> {
  @ForeignKey(() => Bookmark)
  @Column({
    type: 'char(27)',
    primaryKey: true,
  })
  declare bookmarkId: string;
  // @Column({
  //   type: 'char(27)',
  //   primaryKey: true,
  // })
  @ForeignKey(() => BookmarkTagValue)
  declare tagId: string;
  @Is('shouldBetween0And100', shouldBetween0And100)
  @Column({
    type: DataType.TINYINT,
    defaultValue: 0,
    comment: 'How mach the content of bookmark match the tag',
  })
  declare quality: number;
}
