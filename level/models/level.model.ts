import {BelongsTo, Column, DataType, ForeignKey, HasMany, Model, Table} from 'sequelize-typescript';

@Table({
  tableName: 'level',
  timestamps: true,
})
export class LevelBase<T extends Model<T> = any> extends Model<T> {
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
  declare order: number;
  // @ForeignKey(() => Level)
  @Column({
    type: DataType.INTEGER,
    allowNull: true,
    comment: 'id of parent level',
  })
  declare pid: number;

  /** Should be override by Sub Class */
  // @HasMany(() => LevelBase, {
  //   foreignKey: 'pid',
  //   onDelete: 'SET NULL',
  //   onUpdate: 'CASCADE',
  // })
  declare children: LevelBase[];
  // @BelongsTo(() => LevelBase, {
  //   foreignKey: 'pid',
  // })
  declare parent: LevelBase;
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
  declare children: Level[];
  @BelongsTo(() => Level, {
    foreignKey: 'pid',
  })
  declare parent: Level;
}
