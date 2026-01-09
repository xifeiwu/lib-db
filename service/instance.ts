import fs from 'fs';
import path from 'path';
import {
  MysqlConfig,
  isFunction,
  getDbConfig,
  isString,
  selectOption,
  toCamelCase,
} from './external';
import {ModelMatch, Sequelize, SequelizeOptions} from 'sequelize-typescript';
import {DbSource, MysqlDbSource, SequelizeOptionsShortCut, SqliteDbSource} from './types';
const mysqlDbConfig: {
  [key in MysqlDbSource]: MysqlConfig;
} = {
  local_explorer_explore: getDbConfig({site: 'local', username: 'explorer', database: 'explore'}),
  local_explorer_employees: getDbConfig({site: 'local', username: 'explorer', database: 'employees'}),
  local_project_assist: getDbConfig({site: 'local', username: 'project', database: 'assist'}),
  local_portaldb_lion: getDbConfig({site: 'local', username: 'portaldb', database: 'portaldb_lion'})
};
const dbSources: {
  [db in DbSource]: null;
} = {
  explore: null,
  local_explorer_explore: null,
  asset: null,
  local_explorer_employees: null,
  assist: null,
  local_project_assist: null,
  local_portaldb_lion: null,
};
const dbSourceList = Object.keys(dbSources);

/** config for sqlite */
export const defaultSqliteDbDir = path.resolve(process.env.HOME, 'sqlite-db');

function appendMysqlDbOptions(dbSource: MysqlDbSource, options?: SequelizeOptions) {
  options = options ?? {};
  const {dialect} = options;
  if (dialect && dialect !== 'mysql') {
    throw new Error(`Can get mysql instance only, the dialect passed is ${dialect}`);
  }
  const dbConfig = mysqlDbConfig[dbSource];
  if (!dbConfig) {
    throw new Error(`Not found MysqlDbOptions for dbSource: ${dbSource}`);
  }
  const finalOptions = {
    ...options,
    ...{
      dialect: 'mysql',
    },
    ...dbConfig,
  };
  return finalOptions;
}

function appendSqliteDbOptions(dbSource: SqliteDbSource, options?: SequelizeOptions) {
  options = options ?? {};
  const {dialect} = options;
  if (dialect && dialect !== 'sqlite') {
    throw new Error(`Can get mysql instance only, the dialect passed is ${dialect}`);
  }
  /** Shouldn't check existence when getting configuration */
  // if (!sqliteDbList.includes(dbSource)) {
  //   throw new Error(`No in sqliteDbList: ${dbSource}`);
  // }
  const finalStorage = path.resolve(defaultSqliteDbDir, dbSource);
  // if (!fs.existsSync(finalStorage)) {
  //   fs.writeFileSync(finalStorage, Buffer.alloc(0));
  // }
  options = {
    ...options,
    ...{
      dialect: 'sqlite',
      storage: finalStorage,
    },
  };
  return options;
}

function appendDbOptions(dbSource: DbSource, options?: SequelizeOptions) {
  if (mysqlDbConfig[dbSource]) {
    return appendMysqlDbOptions(dbSource as MysqlDbSource, options);
  } else {
    return appendSqliteDbOptions(dbSource as SqliteDbSource, options);
  }
}

/**
 * Example:
 * bookmark_summary -> BookmarkSummary
 * bookmark_summary -> BookmarkSummaryOnMysql, BookmarkSummaryOnSqlite
 */
export function getModelMatch(options?: SequelizeOptions) {
  const modelMatch: ModelMatch = (filename: string, member: string) => {
    const basename = filename.replace(/\.model/, '');
    const classname = toCamelCase(basename, {includeFirstLetter: true});
    const matchCases = [classname];
    if (options) {
      const {dialect} = options;
      const classnameWithDbSuffix = `${classname}On${toCamelCase(dialect, {includeFirstLetter: true})}`;
      matchCases.push(classnameWithDbSuffix);
    }
    return matchCases.includes(member);
  };
  return modelMatch;
}

// Append **/*.model.ts as suffix to follow sequlize model path rule
function appendGlobForModelFile(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    throw new Error(`dir not exist: ${dirPath}`);
  }
  return path.join(dirPath, '**/*.model.ts');
}

/**
 * Get db instance by customized dbSource and models
 * Some summary about modelMatch:
 * 1. first param is filename without .ts suffix, second param is variable name exported
 * 2. It's purpose is to find Sequelize Model from all exported variables of the file, it will stop lookup one found one
 * 3. If not export matched, will throw Error: No default export defined for file "palyer.model" or export does not satisfy filename
 *
 * NOTICE: For modelDir, only file ends with `*.model.ts` are treated as Model.
 */
export function getSequelizeOptions(
  options?: SequelizeOptions,
  shortCut?: SequelizeOptionsShortCut
): SequelizeOptions {
  // options = options ?? {};
  let sequelizeOptions = {...(options ?? {})};
  if (shortCut?.dbSource) {
    sequelizeOptions = appendDbOptions(shortCut.dbSource, sequelizeOptions);
  }
  if (Array.isArray(shortCut?.models)) {
    const {models = []} = sequelizeOptions ?? {};
    const finalModels = [...shortCut.models, ...models] as SequelizeOptions['models'];
    sequelizeOptions.models = finalModels;
  }
  return {
    modelMatch: sequelizeOptions.modelMatch ? sequelizeOptions.modelMatch : getModelMatch(sequelizeOptions),
    ...sequelizeOptions,
  };
}

/**
 * shortCut is must to have
 */
export async function getSequelizeOptionsByShortCut(
  options?: SequelizeOptions,
  shortCut?: SequelizeOptionsShortCut
): Promise<SequelizeOptions> {
  let {dbSource, models} = shortCut ?? {};
  if (!dbSourceList.includes(dbSource)) {
    const {label} = await selectOption<{label: DbSource}>(
      dbSourceList.map(it => {
        return {
          label: it as DbSource,
        };
      }),
      {
        tips: ['Please select target db'],
      }
    );
    dbSource = label;
  }
  return getSequelizeOptions(options, {dbSource, models});
}

export function getInstance(options?: SequelizeOptions, shortCut?: SequelizeOptionsShortCut) {
  const sequelizeOptions = getSequelizeOptions(options, shortCut);
  const sequelize = new Sequelize(sequelizeOptions);
  // const {models, options: option1} = sequelize;
  return sequelize;
}

/**
 * shortCut is must to have
 * A more easy to get instance which include most common setting
 * 1. include all models in models dir
 * 2. get db info by param dbSource provided.
 * 3. can also set SequelizeOptions using the second param
 */
export async function getInstanceByShortCut(shortCut?: SequelizeOptionsShortCut, options?: SequelizeOptions) {
  // const deepMerge = customDeepMerge({mergeArraySolution: 'concat'});
  // options = deepMerge({}, {models: [appendGlobForModelFile()]});
  let {dbSource, models} = shortCut ?? {};
  if (!dbSourceList.includes(dbSource)) {
    const {label} = await selectOption<{label: DbSource}>(
      dbSourceList.map(it => {
        return {
          label: it as DbSource,
        };
      }),
      {
        tips: ['Please select target db'],
      }
    );
    dbSource = label;
  }
  if (Array.isArray(models)) {
    const allAreString = models.every(it => isString(it));
    const allAreClass = models.every(it => isFunction(it));
    if (!allAreString && !allAreClass) {
      throw new Error(`In param models array, path string can not exist together with ModelCtor`);
    }
    if (allAreString) {
      models = models.map(it => {
        return appendGlobForModelFile(it);
      });
    }
  }

  return getInstance(options, {dbSource, models});
}

export function getSequelizeOptionsKey(sequelizeOptions: SequelizeOptions) {
  const {dialect, storage, host, database} = sequelizeOptions;
  const key = dialect === 'sqlite' ? storage : `${host}/${database}`;
  return `${dialect}:${key}`;
}
export function getSequelizeInstKey(inst: Sequelize) {
  return getSequelizeOptionsKey(inst.options);
}
