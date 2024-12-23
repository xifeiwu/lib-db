import assert from 'assert';
import {getRandomBase64String, isBoolean, isNumber, isString, logColorful} from '../../../service/external';
import {DataTypeExploreOnSqlite} from '../../../models';
import {DIR_MODELS, getInstanceByShortCut} from '../../../service';
import {syncTableDataTypeExploreOnSqlite} from '../../../operation';
import {TestCaseInfo, ValueTypeChecker} from '../service';

/**
 * 1. The TEXT column in SQLite has no defined maximum length that limits strings of any size and doesn't truncate.
 * This feature, unlike relational database management systems and makes schema design more straightforward and
 * is especially helpful when working with text data of unpredictable length.
 * 2. Sqlite donsn't support type enum
 */
const allTestCases: Partial<{
  [t in keyof DataTypeExploreOnSqlite]: TestCaseInfo[];
}> = {
  char: [
    {
      value: getRandomBase64String(32 * 1024),
    },
    {
      value: getRandomBase64String(65535),
    },
    {
      value: getRandomBase64String(65536),
      // errorMessage: `Data too long for column 'text' at row 1`,
    },
  ],
  char6: [
    {
      value: getRandomBase64String(32 * 1024),
    },
    {
      value: getRandomBase64String(65535),
    },
    {
      value: getRandomBase64String(65536),
      // errorMessage: `Data too long for column 'text' at row 1`,
    },
  ],
  varchar6: [
    {
      value: getRandomBase64String(32 * 1024),
    },
    {
      value: getRandomBase64String(65535),
    },
    {
      value: getRandomBase64String(65536),
      // errorMessage: `Data too long for column 'text' at row 1`,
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
      // errorMessage: `Data too long for column 'text' at row 1`,
    },
  ],
  /** Sqlite doesn't support enum */
  enumSize: [
    {
      value: 'medium',
    },
    {
      value: 'middle',
      // errorMessage: `Data truncated for column 'enum_size' at row 1`,
    },
    {
      value: getRandomBase64String(65536),
    },
  ],
};

async function saveItem(
  key: keyof DataTypeExploreOnSqlite,
  value: string | boolean
): Promise<DataTypeExploreOnSqlite> {
  try {
    const res = await DataTypeExploreOnSqlite.create({[key]: value});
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
  await syncTableDataTypeExploreOnSqlite({force: true});
  let index = 1;
  for (const [key, cases] of Object.entries(allTestCases)) {
    logColorful({color: 'yellow'}, `${index++}. start test for ${key}`);
    let subIndex = 1;
    for (const oneCase of cases) {
      logColorful({color: 'blue'}, `${index}.${subIndex++}. test value`, serializeCaseInfo(oneCase));
      const {value, errorMessage} = oneCase;
      const result = await saveItem(key as keyof DataTypeExploreOnSqlite, value);
      if (errorMessage) {
        assert.equal(result, errorMessage);
      } else {
        if (result instanceof DataTypeExploreOnSqlite) {
          const {id} = result;
          const item = await DataTypeExploreOnSqlite.findOne({
            where: {
              id,
            },
          });
          const {[key as keyof DataTypeExploreOnSqlite]: value} = item;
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
