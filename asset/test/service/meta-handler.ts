import {getMetaHandlerToDb, getMetaHandlerToDir} from '../../raw-data';
import {AssetDbConfig, MetaHandlers} from '../../types';
import {Asset, AssetFolder, getDefaultSequelize} from './db';

const metaHandlerMap: Record<string, MetaHandlers> = {};
export async function getMetaHandlers(rootDir: string, useDb?: boolean) {
  const key = useDb ? 'db:' + rootDir : rootDir;
  if (!metaHandlerMap[key]) {
    let metaHandlers: MetaHandlers;
    if (useDb) {
      const sequelize = await getDefaultSequelize();
      const dbConfig: AssetDbConfig = {AssetFolder, Asset, sequelize};
      metaHandlers = await getMetaHandlerToDb(dbConfig)(rootDir);
    } else {
      metaHandlers = await getMetaHandlerToDir(rootDir);
    }
    metaHandlerMap[key] = metaHandlers;
  }
  return metaHandlerMap[key];
}
