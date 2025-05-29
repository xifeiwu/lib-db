import path from "path";

export const DATA_DIR = path.resolve(__dirname, '../.tmp-data/initial');

/**
 * folder used for:
 * 1. from which import new asset
 * 2. backup and sync up with initial data
 */
export const DATA_DIR_2 = path.resolve(__dirname, '../.tmp-data/more');