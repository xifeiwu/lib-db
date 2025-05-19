import {Sequelize} from 'sequelize';
import {getInstanceByShortCut} from '../../service';
import {models} from '../models';

let inst: Sequelize;
export async function getDefaultSequelize() {
  if (inst) {
    return inst;
  }
  inst = await getInstanceByShortCut({
    models,
  });
  return inst;
}
