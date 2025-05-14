import {DataTypes} from 'sequelize';
import {Column, ForeignKey, Model, Table} from 'sequelize-typescript';
import {Employees} from './Employees.model';
import {Departments} from './Departments.model';

@Table({
  tableName: 'dept_manager',
  timestamps: false,
})
export class DepartmentManager extends Model<DepartmentManager> {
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
}
