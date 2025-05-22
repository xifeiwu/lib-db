import {InferAttributes} from 'sequelize';
import {Level} from './models';
import {PartialExcept} from '../service/external';

type OneLevelItemInfo = Omit<InferAttributes<Level>, 'children'>;

type OneLevelItemForAdd = PartialExcept<
  Omit<InferAttributes<Level>, 'id' | 'children' | 'pid' | 'parent'>,
  'name'
>;
export interface LevelItemInfoForAdd extends OneLevelItemForAdd {
  children?: LevelItemInfoForAdd[];
}
