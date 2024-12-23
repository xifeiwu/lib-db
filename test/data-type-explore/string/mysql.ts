import assert from 'assert';
import {getRandomBase64String, isBoolean, isNumber, isString, logColorful} from '../../../service/external';
import {DataTypeExploreOnMysql} from '../../../models';
import {DIR_MODELS, getInstanceByShortCut} from '../../../service';
import {syncTableDataTypeExploreOnMysql} from '../../../operation';
import {TestCaseInfo, ValueTypeChecker} from '../service';

/**
 * char: A fixed-length string that is always right-padded with spaces to the specified length when stored.
 * M represents the column length in characters. The range of M is 0 to 255.
 * If M is omitted, the length is 1.
 */
/** Column length too big for column 'char_1024' (max = 255); use BLOB or TEXT instead */
/**
 * varchar: A variable-length string. M represents the maximum column length in characters. The range of M is 0 to 65,535.
 * The effective maximum length of a VARCHAR is subject to the maximum row size (65,535 bytes, which is shared among all columns) and the character set used
 */
/** Column length too big for column 'varchar_65536' (max = 16383); use BLOB or TEXT instead */
/** A TEXT column with a maximum length of 65,535 (216 − 1) characters. */
const allTestCases: Partial<{
  [t in keyof DataTypeExploreOnMysql]: TestCaseInfo[];
}> = {
  /**
   * A fixed-length string that is always right-padded with spaces to the specified length when stored.
   * M represents the column length in characters. The range of M is 0 to 255.
   * If M is omitted, the length is 1.
   */
  char: [
    {
      value: 'a',
    },
    {
      value: '中',
    },
    {
      value: 'aa',
      errorMessage: `Data too long for column 'char' at row 1`,
    },
  ],
  char6: [
    {
      value: getRandomBase64String(5),
    },
    {
      value: getRandomBase64String(6),
    },
    {
      value: '可以包含中文',
    },
    {
      value: getRandomBase64String(8),
      errorMessage: "Data too long for column 'char_6' at row 1",
    },
  ],
  char255: [
    {
      value: getRandomBase64String(100),
    },
    {
      value: getRandomBase64String(255),
    },
    {
      value: getRandomBase64String(256),
      errorMessage: `Data too long for column 'char_255' at row 1`,
    },
  ],

  /**
   * A variable-length string. M represents the maximum column length in characters. The range of M is 0 to 65,535.
   * The effective maximum length of a VARCHAR is subject to the maximum row size (65,535 bytes, which is shared among all columns) and the character set used
   */
  varchar6: [
    {
      value: getRandomBase64String(5),
    },
    {
      value: getRandomBase64String(6),
    },
    {
      value: getRandomBase64String(8),
      errorMessage: "Data too long for column 'varchar_6' at row 1",
    },
  ],
  varchar1024: [
    {
      value: getRandomBase64String(100),
    },
    {
      value: getRandomBase64String(1024),
    },
    {
      value: getRandomBase64String(1025),
      errorMessage: `Data too long for column 'varchar_1024' at row 1`,
    },
  ],
  /** A TEXT column with a maximum length of 65,535 (216 − 1) characters. */
  text: [
    {
      value: getRandomBase64String(32 * 1024),
    },
    {
      value: getRandomBase64String(65535),
    },
    {
      value: getRandomBase64String(65536),
      errorMessage: `Data too long for column 'text' at row 1`,
    },
  ],
  enumSize: [
    {
      value: 'medium',
    },
    {
      value: 'middle',
      errorMessage: `Data truncated for column 'enum_size' at row 1`,
    },
  ],
};

async function saveItem(
  key: keyof DataTypeExploreOnMysql,
  value: string | boolean
): Promise<DataTypeExploreOnMysql> {
  try {
    const res = await DataTypeExploreOnMysql.create({[key]: value});
    return res;
  } catch (err) {
    // console.log(err.code);
    return err.message;
  }
}

function serializeCaseInfo(info: TestCaseInfo) {
  const {value, ...rest} = info;
  if (isString(value)) {
    let finalValue = value;
    const maxLength = 20;
    if (value.length > maxLength) {
      const prefix = value.substring(0, maxLength);
      finalValue = `${prefix}...[${value.length}]`;
    }
    return {
      value: finalValue,
      ...rest,
    };
  }
  return info;
}
/**
 * Test for:
 * Test every case to cover the min-size and max-size of the type
 * Test type of data returned from db
 * Test whether data returned from db is correct.
 */
export async function testString() {
  const sequelize = await getInstanceByShortCut({models: [DIR_MODELS]}, {logging: true});
  await syncTableDataTypeExploreOnMysql({force: true});
  let index = 1;
  for (const [key, cases] of Object.entries(allTestCases)) {
    logColorful({color: 'yellow'}, `${index++}. start test for ${key}`);
    let subIndex = 1;
    for (const oneCase of cases) {
      logColorful({color: 'blue'}, `${index}.${subIndex++}. test value`, serializeCaseInfo(oneCase));
      const {value, errorMessage} = oneCase;
      const result = await saveItem(key as keyof DataTypeExploreOnMysql, value);
      if (errorMessage) {
        assert.equal(result, errorMessage);
      } else {
        if (result instanceof DataTypeExploreOnMysql) {
          const {id} = result;
          const item = await DataTypeExploreOnMysql.findOne({
            where: {
              id,
            },
          });
          const {[key as keyof DataTypeExploreOnMysql]: value} = item;
          assert.equal(oneCase.valueFromDb ?? oneCase.value, value);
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
