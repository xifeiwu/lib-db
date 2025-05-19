import {DataTypes} from 'sequelize';
import {Column, ForeignKey, HasOne, Model, Table, BelongsTo} from 'sequelize-typescript';
import {Employees} from './Employees.model';
import {Departments} from './Departments.model';

@Table({
  tableName: 'dept_emp',
  timestamps: false,
})
export class DepartmentEmployee extends Model<DepartmentEmployee> {
  @ForeignKey(() => Employees)
  @Column({
    primaryKey: true,
    type: DataTypes.INTEGER,
    field: 'emp_no',
  })
  declare empNo: number;
  @ForeignKey(() => Departments)
  @Column({
    primaryKey: true,
    type: 'char(4)',
    field: 'dept_no',
  })
  declare deptNo: string;
  @Column({
    primaryKey: true,
    field: 'from_date',
    type: DataTypes.DATEONLY,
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
  @BelongsTo(() => Departments, {
    foreignKey: 'deptNo',
    targetKey: 'deptNo',
    onDelete: 'CASCADE',
  })
  declare department: Departments;
}
