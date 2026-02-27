import {HasMany, Table, BelongsTo} from 'sequelize-typescript';
import {LevelBase} from '../service';

/**
 * Define Model for file level management
 */
@Table({
  tableName: 'file_level',
  timestamps: true,
  paranoid: true,
})
export class FileLevel extends LevelBase {
  @HasMany(() => FileLevel, {
    foreignKey: 'pid',
    // onDelete: 'SET NULL',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  declare children: FileLevel[];
  @BelongsTo(() => FileLevel, {
    foreignKey: 'pid',
  })
  declare parent: FileLevel;
}
