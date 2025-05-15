import {DataTypes} from 'sequelize';
import {
  Table,
  Model,
  Column,
  HasMany,
  BelongsToMany,
} from 'sequelize-typescript';
import {Titles} from './Titles.model';
import {Salaries} from './Salaries.model';
import {Departments} from './Departments.model';
import {DepartmentEmployee} from './DepartmentEmployee.model';
import {DepartmentManager} from './DepartmentManager.model';

@Table({
  tableName: 'employees',
  timestamps: false,
})
export class Employees extends Model<Employees> {
  @Column({
    field: 'emp_no',
    type: DataTypes.INTEGER,
    primaryKey: true,
  })
  declare empNo: number;
  @Column({
    field: 'birth_date',
    type: DataTypes.DATEONLY,
    allowNull: false,
  })
  declare birthDate: string;
  @Column({
    field: 'first_name',
    type: 'varchar(14)',
    allowNull: false,
  })
  declare firstName: string;
  @Column({
    field: 'last_name',
    type: 'varchar(16)',
    allowNull: false,
  })
  declare lastName: string;
  @Column({
    field: 'gender',
    type: DataTypes.ENUM,
    values: ['M', 'F'],
    allowNull: false,
  })
  declare gender: 'M' | 'F';
  @Column({
    field: 'hire_date',
    type: DataTypes.DATEONLY,
    allowNull: false,
  })
  declare hireDate: string;

  @HasMany(() => Titles, {
    foreignKey: 'empNo',
    sourceKey: 'empNo',
  })
  declare titles: Titles[];
  @HasMany(() => Salaries, {
    foreignKey: 'empNo',
    sourceKey: 'empNo',
  })
  declare salaries: Salaries[];
  @BelongsToMany(() => Departments, () => DepartmentEmployee)
  declare joinedDepartments: Departments[];
  @BelongsToMany(() => Departments, () => DepartmentManager)
  declare joinedAsManagerDepartments: Departments[];
}
