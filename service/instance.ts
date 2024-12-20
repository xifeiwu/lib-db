import fs from 'fs';
import path from 'path';
import {
  MysqlConfig,
  customDeepMerge,
  getDbConfig,
  isString,
  logColorful,
  selectOption,
  toCamelCase,
} from './external';
import {ModelMatch, Sequelize, SequelizeOptions} from 'sequelize-typescript';
import {DbSource, MysqlDbSource, SequelizeOptionsShortCut, SqliteDbSource} from './types';
import {PROJECT_DIR} from './utils';
const mysqlDbConfig: {
  [key in MysqlDbSource]: MysqlConfig;
} = {
  local_explorer_explore: getDbConfig({site: 'local', username: 'explorer', database: 'explore'}),
  local_project_assist: getDbConfig({site: 'local', username: 'project', database: 'assist'}),
};
const dbSources: {
  [db in DbSource]: null;
} = {
  explore: null,
  assist: null,
  local_explorer_explore: null,
  local_project_assist: null,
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

function getModelMatch(options: SequelizeOptions) {
  const {dialect} = options;
  const modelMatch: ModelMatch = (filename: string, member: string) => {
    const basename = filename.replace(/\.model/, '');
    const classname = toCamelCase(basename, {includeFirstLetter: true});
    const classnameWithDbSuffix = `${classname}On${toCamelCase(dialect, {includeFirstLetter: true})}`;
    return [classname, classnameWithDbSuffix].includes(member);
  };
  return modelMatch;
}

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
export function getSequelizeOptions(options?: SequelizeOptions, shortCut?: SequelizeOptionsShortCut) {
  // options = options ?? {};
  let sequelizeOptions = {...(options ?? {})};
  let {dbSource, modelDir} = shortCut ?? {};
  if (dbSource) {
    sequelizeOptions = appendDbOptions(dbSource, sequelizeOptions);
  }
  if (Array.isArray(modelDir)) {
    const {models = []} = sequelizeOptions;
    if (models.some(it => !isString(it))) {
      throw new Error(`In param models array, path string can not exist together with ModelCtor`);
    }
    for (const dir of modelDir) {
      (models as string[]).push(appendGlobForModelFile(dir));
    }
    sequelizeOptions.models = models;
  }
  return {
    modelMatch: getModelMatch(sequelizeOptions),
    ...sequelizeOptions,
  };
}

export function getInstance(options?: SequelizeOptions, shortCut?: SequelizeOptionsShortCut) {
  const sequelizeOptions = getSequelizeOptions(options, shortCut);
  const sequelize = new Sequelize(sequelizeOptions);
  // const {models, options: option1} = sequelize;
  return sequelize;
}

/**
 * A more easy to get instance which include most common setting
 * 1. include all models in models dir
 * 2. get db info by param dbSource provided.
 * 3. can also set SequelizeOptions using the second param
 */
/**
 * Async way
 */
export async function getInstanceByShortCut(shortCut?: SequelizeOptionsShortCut, options?: SequelizeOptions) {
  // const deepMerge = customDeepMerge({mergeArraySolution: 'concat'});
  // options = deepMerge({}, {models: [appendGlobForModelFile()]});
  let {dbSource, modelDir} = shortCut ?? {};
  if (!dbSourceList.includes(dbSource)) {
    const {label} = await selectOption<{label: DbSource}>(
      dbSourceList.map(it => {
        return {
          label: it as DbSource,
        };
      }),
      {
        tip: 'Please select target db',
      }
    );
    dbSource = label;
  }
  return getInstanceWithShortCut({dbSource, modelDir}, options);
}
/**
 * Sync way, shortCut is required.
 */
export function getInstanceWithShortCut(shortCut: SequelizeOptionsShortCut, options?: SequelizeOptions) {
  let {dbSource, modelDir} = shortCut ?? {};
  if (!Array.isArray(modelDir)) {
    modelDir = [];
  }
  modelDir = [...modelDir, path.resolve(PROJECT_DIR, 'models')];
  const sequelize = getInstance(options, {
    dbSource,
    modelDir,
  });
  return sequelize;
}
