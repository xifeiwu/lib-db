import {DataTypes} from 'sequelize';
import {Table, Model, Column, BelongsTo, ForeignKey, AllowNull} from 'sequelize-typescript';
import {Employees} from './Employees.model';

@Table({
  tableName: 'titles',
  timestamps: false,
})
export class Titles extends Model<Titles> {
  @ForeignKey(() => Employees)
  @Column({
    primaryKey: true,
    type: DataTypes.INTEGER,
    field: 'emp_no',
  })
  declare empNo: number;
  @Column({
    type: 'varchar(50)',
    allowNull: false,
    primaryKey: true,
  })
  declare title: string;
  @Column({
    field: 'from_date',
    type: DataTypes.DATEONLY,
    allowNull: false,
    primaryKey: true,
  })
  declare fromDate: string;
  @Column({
    field: 'to_date',
    type: DataTypes.DATEONLY,
  })
  declare toDate: string;

  @BelongsTo(() => Employees, {
    foreignKey: 'empNo',
    targetKey: 'empNo',
    onDelete: 'CASCADE',
  })
  declare employee: Employees;
}
