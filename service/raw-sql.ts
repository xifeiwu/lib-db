import {isBoolean, isString} from './external';

type RecordProps = Record<string, string | number | boolean | null>;
interface ConvertOptions {
  includeKeys?: string[];
  excludeKeys?: string[];
  overrideProps?: RecordProps;
}
function valueConvert(props: RecordProps, options?: ConvertOptions) {
  const {excludeKeys, includeKeys, overrideProps = {}} = options ?? {};
  const filterByKey = (key: string) => {
    if (Array.isArray(includeKeys)) {
      return includeKeys.includes(key);
    } else if (Array.isArray(excludeKeys)) {
      return !excludeKeys.includes(key);
    }
    return true;
  };
  const keys: string[] = [];
  const values: Array<string | number> = [];
  for (const [key, value] of Object.entries({...props, ...overrideProps}).filter(([key]) => {
    return filterByKey(key);
  })) {
    keys.push('`' + key + '`');
    if (value === null) {
      values.push('NULL');
    } else if (isString(value)) {
      values.push(`'${value}'`);
    } else if (isBoolean(value)) {
      values.push(value ? 'TRUE' : 'FALSE');
    } else {
      values.push(value);
    }
  }
  return {keys, values};
}

// INSERT INTO `customerPortal_customerversion` (
// 	`id`,
// 	`customer_id`,
// 	`ad_insights`,
// 	`version_num`,
// 	`module_type`,
// )
// VALUES
// (
//   NULL,
//   1960186571,
//   5,
//   1,
//   'Full',
// );
export function toInsertSql(tableName: string, props: RecordProps, convertOptions?: ConvertOptions) {
  const {keys, values} = valueConvert(props, convertOptions);
  const sql = `INSERT INTO \`${tableName}\` (${keys.join(', ')}) VALUES (${values.join(', ')});`;
  return sql;
}

interface BulkConvertOptions extends ConvertOptions {
  /** Should include all keys */
  propsModel: RecordProps;
}
export function toBulkInsertSql(
  tableName: string,
  propsList: Array<RecordProps>,
  options: BulkConvertOptions
) {
  const {propsModel, ...restOptions} = options;
  let allKeys: string[];
  const valuesStr = propsList.map(props => {
    const {keys, values} = valueConvert(propsModel, {overrideProps: props, ...restOptions});
    if (!allKeys) {
      allKeys = keys;
    }
    return `(${values.join(', ')})`;
  });
  const sql = `INSERT INTO \`${tableName}\` (${allKeys.join(', ')}) VALUES ${valuesStr.join(', \n')};`;
  return sql;
}
