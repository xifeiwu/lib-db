import {Sequelize} from 'sequelize';
import {getInstanceByShortCut} from '../../service';
import {assetModels} from '../models';

let inst: Sequelize;
export async function getDefaultSequelize() {
  if (inst) {
    return inst;
  }
  inst = await getInstanceByShortCut({
    models: assetModels,
  });
  return inst;
}
