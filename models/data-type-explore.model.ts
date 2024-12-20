import {DataTypes} from 'sequelize';
import {Table, Model, Column, BelongsTo, Sequelize, UpdatedAt, CreatedAt} from 'sequelize-typescript';

@Table({
  tableName: 'data_type_explore',
  // timestamps: false,
  createdAt: false,
})
export class DataTypeExploreOnMysql extends Model<DataTypeExploreOnMysql> {
  @Column({
    field: 'id',
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  public id: number;
  /**
   * A bit-value type. M indicates the number of bits per value, from 1 to 64. The default is 1 if M is omitted.
   * Type of bit returned from db is Buffer.
   */
  @Column({
    field: 'bit',
    type: 'bit',
    // defaultValue: 0,
  })
  public bit: number;
  @Column({
    field: 'bit_4',
    type: 'bit(4)',
    // defaultValue: 0,
  })
  public bit4: number;

  /**
   * A 8 bit integer. A very small integer. The signed range is -128 to 127. The unsigned range is 0 to 255.
   */
  @Column({
    field: 'tiny_int',
    type: DataTypes.TINYINT,
  })
  public tinyInt: number;
  @Column({
    field: 'tiny_int_unsign',
    type: DataTypes.TINYINT.UNSIGNED,
  })
  public tinyIntUnsign: number;

  /** These types are synonyms for TINYINT(1). A value of zero is considered false. Nonzero values are considered true: */
  @Column({
    field: 'boolean',
    // defaultValue: 0,
    type: DataTypes.BOOLEAN,
  })
  public boolean: number;

  /**
   * A 16 bit integer.
   * A small integer. The signed range is -32768 to 32767. The unsigned range is 0 to 65535.
   */
  @Column({
    field: 'small_int',
    // defaultValue: -1,
    type: DataTypes.SMALLINT,
  })
  public smallInt: number;
  @Column({
    field: 'small_int_unsigned',
    // defaultValue: -1,
    type: DataTypes.SMALLINT.UNSIGNED,
  })
  public smallIntUnsigned: number;

  /**
   * A 24 bit integer.
   * A medium-sized integer. The signed range is -8388608 to 8388607. The unsigned range is 0 to 16777215.
   */
  @Column({
    field: 'medium_int',
    // defaultValue: -1,
    type: DataTypes.MEDIUMINT,
  })
  public mediumInt: number;
  @Column({
    field: 'medium_int_unsigned',
    // defaultValue: -1,
    type: DataTypes.MEDIUMINT.UNSIGNED,
  })
  public mediumIntUnsigned: number;

  /**
   * A 32 bit integer.
   * A normal-size integer. The signed range is -2147483648 to 2147483647. The unsigned range is 0 to 4294967295.
   */
  @Column({
    field: 'integer',
    // defaultValue: -1,
    type: DataTypes.INTEGER,
  })
  public integer: number;
  @Column({
    field: 'integer_unsigned',
    // defaultValue: -1,
    type: DataTypes.INTEGER.UNSIGNED,
  })
  public integerUnsigned: number;

  /** A 64 bit integer. */
  @Column({
    field: 'big_int',
    // defaultValue: -1,
    type: DataTypes.BIGINT,
  })
  public bigInt: number;

  /**
   * A fixed-length string that is always right-padded with spaces to the specified length when stored.
   * M represents the column length in characters. The range of M is 0 to 255.
   * If M is omitted, the length is 1.
   */
  @Column({
    field: 'char',
    type: 'char',
  })
  public char: string;
  @Column({
    field: 'char_6',
    type: 'char(6)',
  })
  public char6: string;
  @Column({
    field: 'char_255',
    type: 'char(255)',
  })
  public char255: string;
  /** Column length too big for column 'char_1024' (max = 255); use BLOB or TEXT instead */
  // @Column({
  //   field: 'char_1024',
  //   type: 'char(1024)',
  // })
  // public char1024: string;
  /**
   * A variable-length string. M represents the maximum column length in characters. The range of M is 0 to 65,535.
   * The effective maximum length of a VARCHAR is subject to the maximum row size (65,535 bytes, which is shared among all columns) and the character set used
   */
  @Column({
    field: 'varchar_6',
    type: 'varchar(6)',
  })
  public varchar6: string;
  @Column({
    field: 'varchar_1024',
    type: 'varchar(1024)',
  })
  public varchar1024: string;
  /** Column length too big for column 'varchar_65536' (max = 16383); use BLOB or TEXT instead */
  @Column({
    field: 'varchar_12288',
    type: 'varchar(12288)',
  })
  public varchar12288: string;
  /** A TEXT column with a maximum length of 65,535 (216 − 1) characters.  */
  @Column({
    field: 'text',
    type: DataTypes.TEXT,
  })
  public text: string;
  @Column({
    field: 'enum_size',
    type: DataTypes.ENUM('x-small', 'small', 'medium', 'large', 'x-large'),
  })
  public enumSize: string;
  @Column({
    field: 'date_only',
    type: DataTypes.DATEONLY,
  })
  public dateOnly: string;
  /** Default fsp of DataTypes.DATE is zero */
  @Column({
    field: 'date_time',
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    type: DataTypes.DATE,
  })
  public dateTime: Date;
  // A value of 0 signifies that there is no fractional part.
  @Column({
    field: 'date_time_fsp_3',
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP(3)'),
    type: DataTypes.DATE(3),
  })
  public dateTimeFsp3: Date;
  /** timestamp的应用场景不如datetime更多 */
  @Column({
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP(3)'),
    type: 'TIMESTAMP(3)',
  })
  public timestamp: Date;
  @Column({
    field: 'create_at_2',
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    type: 'TIMESTAMP',
  })
  public createAt2: string;
  @Column({
    field: 'create_at',
    type: DataTypes.DATE(3),
  })
  @CreatedAt
  public createAt: Date;
  @Column({
    field: 'updated_at',
    type: DataTypes.DATE(3),
  })
  @UpdatedAt
  public updatedAt: Date;
}

@Table({
  tableName: 'data_type_explore',
  // timestamps: false,
  createdAt: false,
})
export class DataTypeExploreOnSqlite extends Model<DataTypeExploreOnSqlite> {
  @Column({
    field: 'id',
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  public id: number;
  /**
   * A bit-value type. M indicates the number of bits per value, from 1 to 64. The default is 1 if M is omitted.
   * Type of bit returned from db is Buffer.
   */
  @Column({
    field: 'bit',
    type: 'bit',
    // defaultValue: 0,
  })
  public bit: number;

  /**
   * A very small integer. The signed range is -128 to 127. The unsigned range is 0 to 255.
   */
  @Column({
    field: 'tiny_int',
    type: DataTypes.TINYINT,
  })
  public tinyInt: number;
  @Column({
    field: 'tiny_int_unsign',
    type: DataTypes.TINYINT.UNSIGNED,
  })
  public tinyIntUnsign: number;

  /** These types are synonyms for TINYINT(1). A value of zero is considered false. Nonzero values are considered true: */
  @Column({
    field: 'boolean',
    // defaultValue: 0,
    type: DataTypes.BOOLEAN,
  })
  public boolean: number;

  /** A small integer. The signed range is -32768 to 32767. The unsigned range is 0 to 65535. */
  @Column({
    field: 'small_int',
    // defaultValue: -1,
    type: DataTypes.SMALLINT,
  })
  public smallInt: number;
  @Column({
    field: 'small_int_unsigned',
    // defaultValue: -1,
    type: DataTypes.SMALLINT.UNSIGNED,
  })
  public smallIntUnsigned: number;

  /** A medium-sized integer. The signed range is -8388608 to 8388607. The unsigned range is 0 to 16777215. */
  @Column({
    field: 'medium_int',
    // defaultValue: -1,
    type: DataTypes.MEDIUMINT,
  })
  public mediumInt: number;
  @Column({
    field: 'medium_int_unsigned',
    // defaultValue: -1,
    type: DataTypes.MEDIUMINT.UNSIGNED,
  })
  public mediumIntUnsigned: number;

  /* A normal-size integer. The signed range is -2147483648 to 2147483647. The unsigned range is 0 to 4294967295. */
  @Column({
    field: 'integer',
    // defaultValue: -1,
    type: DataTypes.INTEGER,
  })
  public integer: number;
  @Column({
    field: 'integer_unsigned',
    // defaultValue: -1,
    type: DataTypes.INTEGER.UNSIGNED,
  })
  public integerUnsigned: number;

  @Column({
    field: 'big_int',
    // defaultValue: -1,
    type: DataTypes.BIGINT,
  })
  public bigInt: number;

  /**
   * A fixed-length string that is always right-padded with spaces to the specified length when stored.
   * M represents the column length in characters. The range of M is 0 to 255.
   * If M is omitted, the length is 1. */
  @Column({
    field: 'char_6',
    type: 'char(6)',
  })
  public char6: string;
  @Column({
    field: 'char_255',
    type: 'char(255)',
  })
  public char255: string;
  /**
   * A variable-length string. M represents the maximum column length in characters. The range of M is 0 to 65,535.
   * The effective maximum length of a VARCHAR is subject to the maximum row size (65,535 bytes, which is shared among all columns) and the character set used
   */
  @Column({
    field: 'varchar_6',
    type: 'varchar(6)',
  })
  public varchar6: string;
  @Column({
    field: 'varchar_1024',
    type: 'varchar(1024)',
  })
  public varchar1024: string;
  /** Column length too big for column 'varchar_65536' (max = 16383); use BLOB or TEXT instead */
  @Column({
    field: 'varchar_12288',
    type: 'varchar(12288)',
  })
  public varchar12288: string;
  /** A TEXT column with a maximum length of 65,535 (216 − 1) characters.  */
  @Column({
    field: 'text',
    type: DataTypes.TEXT,
  })
  public text: string;
  @Column({
    field: 'enum_size',
    type: DataTypes.ENUM('x-small', 'small', 'medium', 'large', 'x-large'),
  })
  public enumSize: string;
  @Column({
    field: 'date_only',
    type: DataTypes.DATEONLY,
  })
  public dateOnly: string;
  /** Default fsp of DataTypes.DATE is zero */
  @Column({
    field: 'date_time',
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    type: DataTypes.DATE,
  })
  public dateTime: Date;
  // A value of 0 signifies that there is no fractional part.
  @Column({
    field: 'date_time_fsp_3',
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP(3)'),
    type: DataTypes.DATE(3),
  })
  public dateTimeFsp3: Date;
  /** timestamp的应用场景不如datetime更多 */
  @Column({
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP(3)'),
    type: 'TIMESTAMP(3)',
  })
  public timestamp: Date;
  @Column({
    field: 'create_at_2',
    defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    type: 'TIMESTAMP',
  })
  public createAt2: string;
  @Column({
    field: 'create_at',
    type: DataTypes.DATE(3),
  })
  @CreatedAt
  public createAt: Date;
  @Column({
    field: 'updated_at',
    type: DataTypes.DATE(3),
  })
  @UpdatedAt
  public updatedAt: Date;
}
