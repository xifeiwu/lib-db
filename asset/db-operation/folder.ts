import { ModelCtor } from "sequelize-typescript";
import { AssetFolder } from "../models";

export async function findAllAssetsOfDir(AssetFolder: ModelCtor<AssetFolder>, rootDir: string) {
  const results = await AssetFolder.findOne({
    where: {
      dirname: rootDir
    },
    include: []
  })

}