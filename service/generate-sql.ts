/**
 * Copied from lib/db
 */
import {formatDate, isBoolean, isString} from './external';

type RecordProps = Record<string, string | number | boolean | Date | null>;
interface ConvertOptions {
  includeKeys?: string[];
  excludeKeys?: string[];
  overrideProps?: RecordProps;
}
/**
 * Convert js value to db value
 * @param props
 * @param options
 * @returns
 */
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
  const results: Array<[string, string | number | Date]> = [];
  for (const [key, value] of Object.entries({...props, ...overrideProps}).filter(([key]) => {
    return filterByKey(key);
  })) {
    const k = '`' + key + '`';
    let v: string | number | Date = '';
    if (value === null) {
      v = 'NULL';
    } else if (isString(value)) {
      v = `'${value}'`;
    } else if (isBoolean(value)) {
      v = value ? 'TRUE' : 'FALSE';
    } else if ((value as any) instanceof Date) {
      v = `'${formatDate(value as unknown as Date, 'yyyy-MM-dd hh:mm:ss.SSS')}'`;
    } else {
      v = value as number;
    }
    results.push([k, v]);
  }
  return results;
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
/**
 * @deprecated as should use logic in lib/fe
 * @param tableName
 * @param props
 * @param convertOptions
 * @returns
 */
export function toInsertSql(tableName: string, props: RecordProps, convertOptions?: ConvertOptions) {
  const results = valueConvert(props, convertOptions);
  const keys = results.map(it => it[0]);
  const values = results.map(it => it[1]);
  const sql = `INSERT INTO \`${tableName}\` (${keys.join(', ')}) VALUES (${values.join(', ')});`;
  return sql;
}

// UPDATE `customerPortal_userprofile` SET `user_role_id`=8,`hidden_from_customer`=true WHERE `id` = 2055730
/**
 * @deprecated
 * @returns
 */
export function toUpdateSql(
  tableName: string,
  tableValues: {props: RecordProps; convertOptions?: ConvertOptions},
  conditionProps: RecordProps
) {
  const updateStr = valueConvert(tableValues.props, tableValues.convertOptions)
    .map(([key, value]) => {
      return `${key}=${value}`;
    })
    .join(',');
  const conditionStr = valueConvert(conditionProps)
    .map(([key, value]) => {
      return `${key}=${value}`;
    })
    .join(' AND ');
  const sql = `UPDATE \`${tableName}\` SET ${updateStr} WHERE ${conditionStr}`;
  return sql;
}

interface BulkConvertOptions extends ConvertOptions {
  /** Should include all keys */
  propsModel: RecordProps;
}
/**
 * @deprecated
 */
export function toBulkInsertSql(
  tableName: string,
  propsList: Array<RecordProps>,
  options: BulkConvertOptions
) {
  const {propsModel, ...restOptions} = options;
  let allKeys: string[];
  const valuesStr = propsList.map(props => {
    const results = valueConvert(propsModel, {overrideProps: props, ...restOptions});
    if (!allKeys) {
      allKeys = results.map(it => it[0]);
    }
    const values = results.map(it => it[1]);
    return `(${values.join(', ')})`;
  });
  const sql = `INSERT INTO \`${tableName}\` (${allKeys.join(', ')}) VALUES ${valuesStr.join(', \n')};`;
  return sql;
}
