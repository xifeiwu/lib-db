import {BelongsTo, Column, DataType, ForeignKey, HasMany, Model, Table} from 'sequelize-typescript';

@Table({
  tableName: 'tag',
  timestamps: true,
})
export class Tag extends Model<Tag> {
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true,
    field: 'id',
    primaryKey: true,
  })
  declare id: number;
  @Column({
    type: 'varchar(250)',
    field: 'name',
  })
  declare name: string;
  @Column({
    type: DataType.TEXT,
    field: 'comment',
    comment: 'description for this tag',
  })
  declare comment: string;
  @ForeignKey(() => Tag)
  @Column({
    field: 'p_id',
    type: DataType.INTEGER,
    comment: 'id of parent tag',
  })
  declare pid: number;
  @Column({
    type: DataType.SMALLINT,
    field: 'order',
    comment: 'what the position of this tag should be in tag list',
  })
  declare order: string;

  @HasMany(() => Tag, {
    foreignKey: 'pid',
  })
  childTags: Tag[];
  @BelongsTo(() => Tag, {})
  parentTag: Tag;
}
