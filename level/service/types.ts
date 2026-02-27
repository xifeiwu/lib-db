import {InferAttributes} from 'sequelize';
import {LevelBase} from './level-base.model';
import {PartialExcept} from '../../service/external';

export type LevelItemProps = PartialExcept<
  Omit<InferAttributes<LevelBase>, 'id' | 'children' | 'pid' | 'parent'>,
  'name'
> & {
  children?: LevelItemProps[];
};
