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
  public id: number;
  @Column({
    type: 'varchar(250)',
    field: 'name',
  })
  public name: string;
  @Column({
    type: DataType.TEXT,
    field: 'comment',
  })
  public comment: string;
  @ForeignKey(() => Tag)
  @Column({
    field: 'p_id',
    type: DataType.INTEGER,
  })
  public pid: number;
  @Column({
    type: DataType.SMALLINT,
    field: 'order',
  })
  public order: string;

  @HasMany(() => Tag, {
    foreignKey: 'pid',
  })
  childTags: Tag[];
  @BelongsTo(() => Tag, {})
  parentTag: Tag;
}
