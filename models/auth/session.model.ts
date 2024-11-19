import {Column, DataType, Model, Table} from 'sequelize-typescript';

@Table({
  tableName: 'session',
  timestamps: true,
})
export class Session extends Model<Session> {
  @Column({
    type: 'varchar(16)',
    field: 'key',
    primaryKey: true,
    comment: 'session key',
  })
  public key: string;
  @Column({
    type: DataType.TEXT,
    field: 'data',
    comment: 'session data in format of string',
  })
  public data: string;
  @Column({
    field: 'expire_date',
    type: DataType.DATE(3),
    comment: 'expire date of session',
  })
  public expireDate: Date;
}
