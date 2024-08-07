import {Table, getIndexes} from 'sequelize-typescript';
import {Assets as AssetsBase} from '../assets/assets.model';
import {getInstance} from '../service';
import {forceSync} from '../service/utils';

@Table({
  tableName: 'assets',
})
class Assets extends AssetsBase<Assets> {}

export async function reCreateTable() {
  const sequelize = await getInstance({models: [Assets]}, {dbSource: 'local_explorer_explore'});
  await forceSync(sequelize);
  await sequelize.close();
}

export async function insertAssets() {
  
  
}