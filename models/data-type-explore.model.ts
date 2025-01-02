import {DataTypes} from 'sequelize';
import {Table, Model, Column, BelongsTo, Sequelize, UpdatedAt, CreatedAt} from 'sequelize-typescript';

export class DataTypeExploreCommon<T extends Model<T>> extends Model<T> {
  @Column({
    field: 'id',
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  declare id: number;
  /**
   * A bit-value type. M indicates the number of bits per value, from 1 to 64. The default is 1 if M is omitted.
   * Type of bit returned from db is Buffer.
   */
  @Column({
    field: 'bit',
    type: 'bit',
    // defaultValue: 0,
  })
  declare bit: number;

  /**
   * A 8 bit integer. A very small integer. The signed range is -128 to 127. The unsigned range is 0 to 255.
   */
  @Column({
    field: 'tiny_int',
    type: DataTypes.TINYINT,
  })
  declare tinyInt: number;
  @Column({
    field: 'tiny_int_unsign',
    type: DataTypes.TINYINT.UNSIGNED,
  })
  declare tinyIntUnsign: number;

  /** These types are synonyms for TINYINT(1). A value of zero is considered false. Nonzero values are considered true: */
  @Column({
    field: 'boolean',
    // defaultValue: 0,
    type: DataTypes.BOOLEAN,
  })
  declare boolean: number;

  /**
   * A 16 bit integer.
   * A small integer. The signed range is -32768 to 32767. The unsigned range is 0 to 65535.
   */
  @Column({
    field: 'small_int',
    // defaultValue: -1,
    type: DataTypes.SMALLINT,
  })
  declare smallInt: number;
  @Column({
    field: 'small_int_unsigned',
    // defaultValue: -1,
    type: DataTypes.SMALLINT.UNSIGNED,
  })
  declare smallIntUnsigned: number;

  /**
   * A 24 bit integer.
   * A medium-sized integer. The signed range is -8388608 to 8388607. The unsigned range is 0 to 16777215.
   */
  @Column({
    field: 'medium_int',
    // defaultValue: -1,
    type: DataTypes.MEDIUMINT,
  })
  declare mediumInt: number;
  @Column({
    field: 'medium_int_unsigned',
    // defaultValue: -1,
    type: DataTypes.MEDIUMINT.UNSIGNED,
  })
  declare mediumIntUnsigned: number;

  /**
   * A 32 bit integer.
   * A normal-size integer. The signed range is -2147483648 to 2147483647. The unsigned range is 0 to 4294967295.
   */
  @Column({
    field: 'integer',
    // defaultValue: -1,
    type: DataTypes.INTEGER,
  })
  declare integer: number;
  @Column({
    field: 'integer_unsigned',
    // defaultValue: -1,
    type: DataTypes.INTEGER.UNSIGNED,
  })
  declare integerUnsigned: number;

  /**
   * A 64 bit integer.
   * Rarely used as the maximum safe integer in JavaScript (253 – 1).
   */
  @Column({
    field: 'big_int',
    type: DataTypes.BIGINT,
  })
  declare bigInt: number;
  @Column({
    field: 'big_int_unsigned',
    type: DataTypes.BIGINT.UNSIGNED,
  })
  declare bigIntUnsigned: number;

  @Column({
    field: 'char',
    type: 'char',
  })
  declare char: string;
  @Column({
    field: 'char_6',
    type: 'char(6)',
  })
  declare char6: string;
  @Column({
    field: 'char_255',
    type: 'char(255)',
  })
  declare char255: string;
  @Column({
    field: 'varchar_6',
    type: 'varchar(6)',
  })
  declare varchar6: string;
  @Column({
    field: 'varchar_1024',
    type: 'varchar(1024)',
  })
  declare varchar1024: string;
  @Column({
    field: 'varchar_12288',
    type: 'varchar(12288)',
  })
  declare varchar12288: string;
  /** A TEXT column with a maximum length of 65,535 (216 − 1) characters.  */
  @Column({
    field: 'text',
    type: DataTypes.TEXT,
  })
  declare text: string;
  @Column({
    field: 'enum_size',
    type: DataTypes.ENUM('x-small', 'small', 'medium', 'large', 'x-large'),
  })
  declare enumSize: string;
}

/**
 * varchar必须指定长度
 */
@Table({
  tableName: 'data_type_explore',
  // timestamps: false,
  createdAt: false,
})
export class DataTypeExploreOnMysql extends DataTypeExploreCommon<DataTypeExploreOnMysql> {
  @Column({
    field: 'bit_4',
    type: 'bit(4)',
    // defaultValue: 0,
  })
  declare bit4: number;

  // @Column({
  //   field: 'char_1024',
  //   type: 'char(1024)',
  // })
  // public char1024: string;
  @Column({
    field: 'date_only',
    type: DataTypes.DATEONLY,
  })
  declare dateOnly: string;
  /** Default fsp of DataTypes.DATE is zero */
  @Column({
    field: 'date_time',
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    type: DataTypes.DATE,
  })
  declare dateTime: Date;
  // A value of 0 signifies that there is no fractional part.
  @Column({
    field: 'date_time_fsp_3',
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP(3)'),
    type: DataTypes.DATE(3),
  })
  declare dateTimeFsp3: Date;
  /** timestamp的应用场景不如datetime更多 */
  @Column({
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP(3)'),
    type: 'TIMESTAMP(3)',
  })
  declare timestamp: Date;
  @Column({
    field: 'create_at_2',
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    type: 'TIMESTAMP',
  })
  declare createAt2: string;
  @Column({
    field: 'create_at',
    type: DataTypes.DATE(3),
  })
  @CreatedAt
  declare createAt: Date;
  @Column({
    field: 'updated_at',
    type: DataTypes.DATE(3),
  })
  @UpdatedAt
  declare updatedAt: Date;
}

@Table({
  tableName: 'data_type_explore',
  // timestamps: false,
  createdAt: false,
})
export class DataTypeExploreOnSqlite extends DataTypeExploreCommon<DataTypeExploreOnSqlite> {
  @Column({
    field: 'varchar',
    type: 'varchar',
  })
  declare varchar: string;
  @Column({
    field: 'date_only',
    type: DataTypes.DATEONLY,
  })
  declare dateOnly: string;
  /** Default fsp of DataTypes.DATE is zero */
  @Column({
    field: 'date_time',
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    type: DataTypes.DATE,
  })
  declare dateTime: Date;
  // A value of 0 signifies that there is no fractional part.
  // @Column({
  //   field: 'date_time_fsp_3',
  //   defaultValue: Sequelize.literal('CURRENT_TIMESTAMP(3)'),
  //   type: DataTypes.DATE(3),
  // })
  // public dateTimeFsp3: Date;
  /** timestamp的应用场景不如datetime更多 */
  // @Column({
  //   defaultValue: Sequelize.literal('CURRENT_TIMESTAMP(3)'),
  //   type: 'TIMESTAMP(3)',
  // })
  // public timestamp: Date;
  @Column({
    field: 'create_at_2',
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    type: 'TIMESTAMP',
  })
  declare createAt2: string;
  @Column({
    field: 'create_at',
    type: DataTypes.DATE(3),
  })
  @CreatedAt
  declare createAt: Date;
  @Column({
    field: 'updated_at',
    type: DataTypes.DATE(3),
  })
  @UpdatedAt
  declare updatedAt: Date;
}
