import {BelongsTo, Column, DataType, ForeignKey, HasMany, Model, Table} from 'sequelize-typescript';

export class LevelBase<T extends Model<T>> extends Model<T> {
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true,
    // field: 'id',
    primaryKey: true,
  })
  declare id: number;
  @Column({
    type: 'varchar(128)',
    // field: 'name',
  })
  declare name: string;
  @Column({
    type: 'varchar(512)',
    // field: 'description',
    comment: 'description for this level',
  })
  declare description: string;
  @Column({
    type: DataType.SMALLINT,
    // field: 'order',
    comment: `what the position of this level should be in parent's children level list`,
  })
  declare order: string;
  // @ForeignKey(() => Level)
  @Column({
    // field: 'p_id',
    type: DataType.INTEGER,
    allowNull: true,
    comment: 'id of parent level',
  })
  declare pid: number;
}

@Table({
  tableName: 'level',
  timestamps: true,
})
export class Level extends LevelBase<Level> {
  @HasMany(() => Level, {
    foreignKey: 'pid',
    onDelete: 'SET NULL',
    onUpdate: 'CASCADE',
  })
  children: Level[];
  @BelongsTo(() => Level, {
    foreignKey: 'pid',
  })
  parent: Level;
}
