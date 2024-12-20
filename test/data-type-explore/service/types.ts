export type ValueTypeChecker = (value: any) => boolean;

/**
 * Test for:
 * Test every case to cover the min-size and max-size of the type
 * Test type of data returned from db
 * Test whether data returned from db is correct.
 */
export interface TestCaseInfo {
  value: any;
  /**
   * For most case, value from db should be the same as value property.
   * But for some other cases, this is not true
   */
  valueFromDb?: any;
  errorMessage?: string;
  typeChecker?: ValueTypeChecker;
}
