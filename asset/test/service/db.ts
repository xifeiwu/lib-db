import {SyncOptions} from 'sequelize';
import {AssetFolder, Asset} from '../../models';
import {getInstanceByShortCut} from '../../../service';
import {Sequelize} from 'sequelize-typescript';

const models = [AssetFolder, Asset];
export {AssetFolder, Asset};

export async function syncAssetsTables(options?: SyncOptions) {
  return Promise.all(models.map(it => it.sync(options)));
}

let inst: Sequelize;
export async function getDefaultSequelize() {
  if (inst) {
    return inst;
  }
  inst = await getInstanceByShortCut({
    models: [...models],
  });
  return inst;
}
