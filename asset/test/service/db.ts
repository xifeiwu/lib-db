import {SyncOptions} from 'sequelize';
import {AssetFolder as AssetFolderBase, Asset as AssetBase} from '../../models';
import {getInstanceByShortCut} from '../../../service';
import {BelongsTo, Column, DataType, ForeignKey, HasMany, Sequelize, Table} from 'sequelize-typescript';

@Table({
  tableName: 'asset_folder',
  timestamps: true,
})
export class AssetFolder extends AssetFolderBase<AssetFolder> {
  @HasMany(() => Asset)
  declare assets: Asset[];
}

@Table({
  tableName: 'asset',
  timestamps: true,
  paranoid: true,
})
export class Asset extends AssetBase<Asset> {
  @ForeignKey(() => AssetFolder)
  @Column({
    type: DataType.INTEGER,
    field: 'folder_id',
    primaryKey: true,
  })
  declare folderId: number;
  @BelongsTo(() => AssetFolder, {
    foreignKey: 'folderId',
    targetKey: 'id',
  })
  declare folder: AssetFolder;
}

const models = [AssetFolder, Asset];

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
