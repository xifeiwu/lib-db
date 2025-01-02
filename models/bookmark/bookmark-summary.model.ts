import {Column, DataType, Is, Model, Table} from 'sequelize-typescript';
import {DataTypes} from 'sequelize';
import {shouldBetween0And100} from '../../service';

@Table({
  tableName: 'bookmark_summary',
  timestamps: true,
})
export class BookmarkSummary extends Model<BookmarkSummary> {
  @Column({
    type: 'char(27)',
    field: 'id',
    primaryKey: true,
    comment: 'sha1 base64url digest for bookmark href',
  })
  declare id: string;
  @Column({
    type: DataType.TEXT,
    field: 'summary',
    comment: 'summary for the content',
  })
  declare summary: string;
}
