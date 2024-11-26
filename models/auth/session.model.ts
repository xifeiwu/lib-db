import {AllowNull, BeforeUpdate, Column, DataType, Model, Table} from 'sequelize-typescript';

@Table({
  tableName: 'session',
  timestamps: true,
})
export class Session extends Model<Session> {
  @BeforeUpdate
  static actionBeforeUpdate(instance) {
    const {refreshCount} = instance;
    instance.refreshCount = refreshCount + 1;
  }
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
  public get json(): Record<string, any> | '' {
    const data = this.getDataValue('data');
    if (!data) {
      return '';
    }
    try {
      return JSON.parse(data);
    } catch (e) {
      return {};
    }
  }
  /**
   * Should take case of json set, change one propery of json will not trigger propery data value update
   */
  public set json(value: Record<string, any>[]) {
    this.setDataValue('data', JSON.stringify(value));
  }

  @Column({
    field: 'refresh_count',
    type: DataType.INTEGER,
    defaultValue: 0,
    allowNull: false,
  })
  public refreshCount: number;
  @Column({
    field: 'expire_date',
    type: DataType.DATE(3),
    comment: 'expire date of session',
  })
  public expireDate: Date;
  public toJSON() {
    const {key, json, refreshCount, expireDate} = this;
    return {
      key,
      data: json,
      refreshCount,
      expireDate,
    };
  }
}
