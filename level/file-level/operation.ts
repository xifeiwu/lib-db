import path from 'path';
import {FileInfoTreeItem, getFileInfoTree} from '../../service/external';
import {LevelBase, LevelItemProps} from '../service';
import {FileLevel} from './file-level.model';

export function convertFileTreeToLevelItem(fileItem: FileInfoTreeItem): LevelItemProps {
  // use relativePath/basename as name
  const {relativePath: name, children} = fileItem;
  const levelItem: LevelItemProps = {name};
  if (Array.isArray(children)) {
    levelItem.children = children.map(convertFileTreeToLevelItem);
  }
  return levelItem;
}

export function isSame(p1: LevelBase, p2: FileInfoTreeItem) {
  if (p1.name !== p2.basename) {
    throw new Error(`basename not equal: ${p1.name}, ${p2.basename}`);
  }
  const {children: p1child} = p1;
  const {children: p2child} = p2;
  // For some case, p1Child is undefined, but p2Child is empty array
  const checkChild =
    Number(Array.isArray(p1child) && p1child.length > 0) ^
    Number(Array.isArray(p2child) && p2child.length > 0);
  if (checkChild !== 0) {
    throw new Error(`One have child, but another not have`);
  }
  if (!Array.isArray(p1child)) {
    return true;
  }

  if (p1child.length !== p2child.length) {
    throw new Error(`children length not the same`);
  }
  return p1child.every((c1, index) => {
    const c2 = p2child[index];
    return isSame(c1, c2);
  });
}

// Related sql command:
/**
SELECT
  `Level`.*,
  `children`.`id` AS `children.id`,
  `children`.`name` AS `children.name`,
  `children`.`description` AS `children.description`,
  `children`.`order` AS `children.order`,
  `children`.`pid` AS `children.pid`,
  `children`.`createdAt` AS `children.createdAt`,
  `children`.`updatedAt` AS `children.updatedAt`,
  `parent`.`id` AS `parent.id`,
  `parent`.`name` AS `parent.name`,
  `parent`.`description` AS `parent.description`,
  `parent`.`order` AS `parent.order`,
  `parent`.`pid` AS `parent.pid`,
  `parent`.`createdAt` AS `parent.createdAt`,
  `parent`.`updatedAt` AS `parent.updatedAt` 
FROM
  (
  SELECT
    `Level`.`id`,
    `Level`.`name`,
    `Level`.`description`,
    `Level`.`order`,
    `Level`.`pid`,
    `Level`.`createdAt`,
    `Level`.`updatedAt` 
  FROM
    `level` AS `Level` 
  WHERE
    `Level`.`name` = 'node' 
    LIMIT 1 
  ) AS `Level`
  LEFT OUTER JOIN `level` AS `children` ON `Level`.`id` = `children`.`pid`
  LEFT OUTER JOIN `level` AS `parent` ON `Level`.`pid` = `parent`.`id`;
 */

/**
 * sqlite is case sensitive
 */
export async function findTreeByName() {
  const level = await FileLevel.findOne({
    where: {
      name: 'Zoom',
      // name: 'zoom',
    },
    include: [
      {
        model: FileLevel,
        as: 'children',
      },
      {
        model: FileLevel,
        as: 'parent',
      },
    ],
  });
  console.log(level.toJSON());
}
