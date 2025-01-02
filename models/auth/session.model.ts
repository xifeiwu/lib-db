import {AllowNull, BeforeUpdate, Column, DataType, Model, Table} from 'sequelize-typescript';
import {isNumber} from '../../service/external';
import {InferAttributes} from 'sequelize';

@Table({
  tableName: 'session',
  timestamps: true,
})
export class Session extends Model<Session> {
  @BeforeUpdate
  static actionBeforeUpdate(instance: Session) {
    const {refreshCount} = instance;
    instance.refreshCount = refreshCount + 1;
  }
  @Column({
    type: 'varchar(16)',
    field: 'key',
    primaryKey: true,
    comment: 'session key',
  })
  declare key: string;
  @Column({
    type: DataType.TEXT,
    field: 'data',
    comment: 'session data in format of string',
  })
  declare data: string;
  public get json(): Record<string, any> {
    const data = this.getDataValue('data');
    if (!data) {
      return {};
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
  public set json(value: Record<string, any>) {
    this.setDataValue('data', JSON.stringify(value));
  }
  public async updateData(
    json?: Record<string, any>,
    options?: {
      maxAge?: number;
    }
  ) {
    json = json ?? this.json;
    const {maxAge = json._maxAge} = options ?? {};
    const dataToUpdate: Partial<InferAttributes<Session>> = {};
    let expireDate: number;
    if (isNumber(maxAge)) {
      expireDate = Date.now() + maxAge;
      json._maxAge = maxAge;
      json._expire = expireDate;
    }
    dataToUpdate.data = JSON.stringify(json);
    if (expireDate) {
      dataToUpdate.expireDate = new Date(expireDate);
    }
    return await this.update(dataToUpdate);
  }

  @Column({
    field: 'refresh_count',
    type: DataType.INTEGER,
    defaultValue: 0,
    allowNull: false,
  })
  declare refreshCount: number;
  @Column({
    field: 'expire_date',
    type: DataType.DATE(3),
    comment: 'expire date of session',
  })
  declare expireDate: Date;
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
