import { ModelCtor } from "sequelize-typescript";
import { AssetFolderBase } from "../models";

export async function findAllAssetsOfDir(AssetFolder: ModelCtor<AssetFolderBase>, rootDir: string) {
  const results = await AssetFolder.findOne({
    where: {
      dirname: rootDir
    },
    include: []
  })

}