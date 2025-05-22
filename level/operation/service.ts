import {Sequelize} from 'sequelize';
import {getInstanceByShortCut} from '../../service';
import {models} from '../models';

/**
 * @deprecated as not used
 */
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
