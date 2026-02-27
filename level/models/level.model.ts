import {BelongsTo, HasMany, Table} from 'sequelize-typescript';
import {LevelBase} from '../service/level-base.model';

/**
 * Main definition is in file service/level-base.model.ts
 * You can define your own level model by extending LevelBase in this way
 */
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
