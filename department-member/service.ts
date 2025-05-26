import {getInstanceByShortCut} from '../service';
import {Sequelize} from 'sequelize';
import { deptMemberModels } from './models';
/** Used for sequelize Model injection */
let inst: Sequelize;
/**
 * @deprecated by getDefaultSequelize in t
 * @returns
 */
export async function getDefaultSequelize() {
  if (inst) {
    return inst;
  }
  inst = await getInstanceByShortCut({
    models: deptMemberModels,
  });
  return inst;
}
