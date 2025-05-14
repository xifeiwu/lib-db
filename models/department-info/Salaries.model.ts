import {DataTypes} from 'sequelize';
import {Table, Model, Column, BelongsTo, ForeignKey} from 'sequelize-typescript';
import {Employees} from './Employees.model';

@Table({
  tableName: 'salaries',
  timestamps: false,
})
export class Salaries extends Model<Salaries> {
  @ForeignKey(() => Employees)
  @Column({
    primaryKey: true,
    type: DataTypes.INTEGER,
    field: 'emp_no',
  })
  declare empNo: number;
  @Column({
    type: DataTypes.INTEGER,
  })
  declare salary: number;
  @Column({
    primaryKey: true,
    type: DataTypes.DATEONLY,
    field: 'from_date',
    allowNull: false,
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
