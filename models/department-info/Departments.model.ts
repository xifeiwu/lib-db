import {BelongsToMany, Column, ForeignKey, HasMany, Model, PrimaryKey, Table} from 'sequelize-typescript';
import {DepartmentEmployee} from './DepartmentEmployee.model';
import {Employees} from './Employees.model';
import {DepartmentManager} from './DepartmentManager.model';

@Table({
  tableName: 'departments',
  timestamps: false,
})
export class Departments extends Model<Departments> {
  @Column({
    field: 'dept_no',
    type: 'char(4)',
    primaryKey: true,
  })
  declare deptNo: string;
  @Column({
    field: 'dept_name',
    type: 'varchar(40)',
    unique: true,
  })
  declare deptName: string;

  @BelongsToMany(() => Employees, () => DepartmentEmployee)
  employees: Employees[];
  @BelongsToMany(() => Employees, () => DepartmentManager)
  employeeManager: Employees[];
}
