import fs from 'fs';
import path from 'path';
import {MysqlConfig, customDeepMerge, getDbConfig, isString, logColorful, toCamelCase} from './external';
import {ModelMatch, Sequelize, SequelizeOptions} from 'sequelize-typescript';
import {DbSource, MysqlDbSource, SequelizeCustomizedConfig, SqliteDbSource} from './types';
import {PROJECT_DIR} from './utils';
const mysqlDbConfig: {
  [key in MysqlDbSource]: MysqlConfig;
} = {
  local_explorer_explore: getDbConfig({site: 'local', username: 'explorer', database: 'explore'}),
  local_project_assist: getDbConfig({site: 'local', username: 'project', database: 'assist'}),
};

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

const defaultModelMatch: ModelMatch = (filename: string, member: string) => {
  const matched = (member + '.model').toLowerCase() === toCamelCase(filename).toLowerCase();
  if (matched) {
    logColorful({color: 'red'}, `${filename} -> ${member}`);
  }
  return matched;
};

function appendModelFileFilter(dirPath: string) {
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
export function getSequelizeOptions(options?: SequelizeOptions, customize?: SequelizeCustomizedConfig) {
  // options = options ?? {};
  let sequelizeOptions = {...(options ?? {})};
  let {dbSource, modelDir} = customize ?? {};
  if (dbSource) {
    sequelizeOptions = appendDbOptions(dbSource, sequelizeOptions);
  }
  if (modelDir) {
    const {models = []} = sequelizeOptions;
    if (fs.existsSync(modelDir)) {
      if (models.some(it => !isString(it))) {
        throw new Error(`In param models array, path string can not exist together with ModelCtor`);
      }
      if (modelDir.endsWith('/')) {
        modelDir = modelDir.substring(-1);
      }
      (models as string[]).push(appendModelFileFilter(modelDir));
    }
    sequelizeOptions.models = models;
  }
  return {
    modelMatch: defaultModelMatch,
    ...sequelizeOptions,
  };
}

export function getInstance(
  options?: SequelizeOptions,
  customize?: {dbSource?: DbSource; modelDir?: string}
) {
  const sequelizeOptions = getSequelizeOptions(options, customize);
  const sequelize = new Sequelize(sequelizeOptions);
  return sequelize;
}

export function getInstanceWithDefaultConfig(
  options?: SequelizeOptions,
  customize?: {dbSource?: DbSource; modelDir?: string}
) {
  const deepMerge = customDeepMerge({mergeArraySolution: 'concat'});
  options = deepMerge({}, {models: [appendModelFileFilter(path.resolve(PROJECT_DIR, 'models'))]});
  const sequelize = getInstance(options, customize);
  return sequelize;
}
