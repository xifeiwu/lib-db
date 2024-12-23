import assert from 'assert';
import {DataTypeExploreOnMysql} from '../../../models';
import {isBoolean, isNumber, logColorful} from '../../../service/external';
import {DIR_MODELS, getInstanceByShortCut} from '../../../service';
import {syncTableDataTypeExploreOnMysql} from '../../../operation';
import {isBuffer, TestCaseInfo, ValueTypeChecker} from '../service';

const allTestCases: Partial<{
  [t in keyof DataTypeExploreOnMysql]: TestCaseInfo[];
}> = {
  /** boolean是TINYINT(1)类型，内容长度大于1bit时，存储不会报错，但DataType.boolean的类型会变成number类型 */
  boolean: [
    {
      value: 0,
    },
    {
      value: false,
    },
    {
      value: 1,
    },
    {
      value: true,
    },
    {
      value: 2,
      typeChecker: isNumber,
    },
  ],
  /**
   * A bit-value type. M indicates the number of bits per value, from 1 to 64. The default is 1 if M is omitted.
   * Type of bit returned from db is Buffer.
   */
  bit: [
    {
      value: 0,
    },
    {
      value: 2,
      errorMessage: "Data too long for column 'bit' at row 1",
    },
  ],
  bit4: [
    {
      value: -1,
      errorMessage: `Data too long for column 'bit_4' at row 1`,
    },
    {
      value: 8,
    },
    {
      value: 15,
    },
    {
      value: 16,
      errorMessage: `Data too long for column 'bit_4' at row 1`,
    },
  ],
  /**
   * A very small integer. The signed range is -128 to 127. The unsigned range is 0 to 255.
   */
  tinyInt: [
    {
      value: -128,
    },
    {
      value: 127,
    },
    {
      value: 128,
      errorMessage: `Out of range value for column 'tiny_int' at row 1`,
    },
  ],
  tinyIntUnsign: [
    {
      value: 0,
    },
    {
      value: 255,
    },
    {
      value: 256,
      errorMessage: `Out of range value for column 'tiny_int_unsign' at row 1`,
    },
  ],
  /** A small integer. The signed range is -32768 to 32767. The unsigned range is 0 to 65535. */
  smallInt: [
    {
      value: -32768,
    },
    {
      value: 32767,
    },
    {
      value: 32768,
      errorMessage: `Out of range value for column 'small_int' at row 1`,
    },
  ],
  smallIntUnsigned: [
    {
      value: 0,
    },
    {
      value: 65535,
    },
    {
      value: 65536,
      errorMessage: `Out of range value for column 'small_int_unsigned' at row 1`,
    },
  ],
  /** A medium-sized integer. The signed range is -8388608 to 8388607. The unsigned range is 0 to 16777215. */
  mediumInt: [
    {
      value: -8388608,
    },
    {
      value: 8388607,
    },
    {
      value: 8388608,
      errorMessage: `Out of range value for column 'medium_int' at row 1`,
    },
  ],
  mediumIntUnsigned: [
    {
      value: 0,
    },
    {
      value: 16777215,
    },
    {
      value: 16777216,
      errorMessage: `Out of range value for column 'medium_int_unsigned' at row 1`,
    },
  ],
  /* A normal-size integer. The signed range is -2147483648 to 2147483647. The unsigned range is 0 to 4294967295. */
  integer: [
    {
      value: Math.pow(2, 31) * -1,
    },
    {
      value: Math.pow(2, 31) - 1,
    },
    {
      value: Math.pow(2, 32),
      errorMessage: `Out of range value for column 'integer' at row 1`,
    },
    /** 对于小数部分，会四舍五入 */
    {
      value: 1.43,
      valueFromDb: 1,
      // typeChecker: v => v === 1,
    },
    {
      value: 1.5,
      valueFromDb: 2,
    },
  ],
  integerUnsigned: [
    {
      value: 0,
    },
    {
      value: Math.pow(2, 32) - 1,
    },
    {
      value: Math.pow(2, 32),
      errorMessage: `Out of range value for column 'integer_unsigned' at row 1`,
    },
  ],
  // bigInt: [
  //   {
  //     value: Math.pow(2, 63) * -1,
  //   },
  //   {
  //     value: Math.pow(2, 63) - 1,
  //   },
  //   {
  //     value: Math.pow(2, 63),
  //     errorMessage: `Out of range value for column 'big_int' at row 1`,
  //   },
  // ],
  // bigIntUnsigned: [
  //   {
  //     value: Math.pow(2, 64) - 1,
  //   },
  //   {
  //     value: Math.pow(2, 64),
  //     errorMessage: `Out of range value for column 'big_int_unsigned' at row 1`,
  //   },
  // ],
};

/**
 * This is a general datatype checker
 * Every case can has it's own checker
 */
const generalDataTypeCheck: Partial<{
  [t in keyof DataTypeExploreOnMysql]: ValueTypeChecker;
}> = {
  bit: isBuffer,
  bit4: isBuffer,
  tinyInt: isNumber,
  tinyIntUnsign: isNumber,
  boolean: isBoolean,
  smallInt: isNumber,
  smallIntUnsigned: isNumber,
  mediumInt: isNumber,
  mediumIntUnsigned: isNumber,
  integer: isNumber,
  integerUnsigned: isNumber,
  // bigInt: isNumber,
  // bigIntUnsigned: isNumber,
};

function toNumber(v) {
  if (isNumber(v)) {
    return v;
  } else if (isBuffer(v)) {
    return v.readInt8();
  } else if (isBoolean(v)) {
    return Number(v);
  }
}
async function saveItem(
  key: keyof DataTypeExploreOnMysql,
  value: number | boolean
): Promise<DataTypeExploreOnMysql> {
  try {
    const res = await DataTypeExploreOnMysql.create({[key]: value});
    return res;
  } catch (err) {
    // console.log(err.code);
    return err.message;
  }
}

export async function testNumber() {
  const sequelize = await getInstanceByShortCut(
    {dbSource: 'local_explorer_explore', models: [DIR_MODELS]},
    {logging: false}
  );
  await syncTableDataTypeExploreOnMysql({force: true});
  let index = 1;
  for (const [key, cases] of Object.entries(allTestCases)) {
    logColorful({color: 'yellow'}, `${index++}. start test for ${key}`);
    let subIndex = 1;
    for (const oneCase of cases) {
      logColorful({color: 'blue'}, `${index}.${subIndex++}. test value`, oneCase);
      const {value, errorMessage: expected, typeChecker} = oneCase;
      const result = await saveItem(key as keyof DataTypeExploreOnMysql, value);
      if (expected) {
        assert.equal(result, expected);
      } else {
        if (result instanceof DataTypeExploreOnMysql) {
          const {id} = result;
          const item = await DataTypeExploreOnMysql.findOne({
            where: {
              id,
            },
          });
          const {[key as keyof DataTypeExploreOnMysql]: value} = item;
          const finalTypeChecker = typeChecker ? typeChecker : generalDataTypeCheck[key];
          assert.ok(finalTypeChecker(value));
          const originValue = toNumber(oneCase.valueFromDb ?? oneCase.value);
          const valueFromDb = toNumber(value);
          assert.equal(originValue, valueFromDb);
        } else {
          throw new Error(`should set expected value for case ${key}.${value}: ${result}`);
        }
      }
    }
  }
  // const items = await DataTypeExploreOnMysql.findAll({
  //   raw: true,
  // });
  // console.log(items);
  sequelize.close();
}
