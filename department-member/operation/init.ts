import {Model, SyncOptions} from 'sequelize';
import {models} from '../service';

export async function syncDeptMemberTables(options?: SyncOptions) {
  const results: Model[] = [];
  for (const model of models) {
    results.push(await model.sync(options));
  }
  return results;
}
