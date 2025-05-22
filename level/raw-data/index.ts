import {ModelStatic} from 'sequelize';
import {Level, LevelBase} from '../models';
import {LevelItemInfoForAdd} from '../types';

export async function insertLevelItem(Level: ModelStatic<LevelBase>, item: LevelItemInfoForAdd, pid?: number) {
  const {name, children} = item;
  const inst = await Level.create({name, pid});
  if (!Array.isArray(children)) {
    return inst;
  }
  for (const child of children) {
    const subTag = await insertLevelItem(Level, child, inst.id);
    console.log(subTag.toJSON());
  }
  return inst;
}

export async function generateLevelByDbData(Level: ModelStatic<LevelBase>) {
  const levelList = await Level.findAll();
  const levelObj = levelList.reduce<{
    [id: number]: LevelBase;
  }>((sum, it) => {
    const {id, name, pid} = it;
    return {
      ...sum,
      [it.id]: it,
    };
  }, {});

  let rootList: LevelBase[] = [];
  for (const inst of levelList) {
    const {pid} = inst;
    if (pid === null) {
      rootList.push(inst);
    } else {
      const parent = levelObj[pid];
      if (!parent) {
        throw new Error(`level item with parent id ${pid} not exist`);
      }
      if (!Array.isArray(parent.children)) {
        parent.children = [];
      }
      parent.children.push(inst);
    }
  }
  return rootList;
}
