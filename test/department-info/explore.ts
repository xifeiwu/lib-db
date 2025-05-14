import {syncDeptTables} from '../../operation';
import {DIR_MODELS, getInstanceByShortCut} from '../../service';
import { logColorful } from '../../service/external';

export async function createTables() {
  const sequelize = await getInstanceByShortCut({
    models: [DIR_MODELS],
  });
  logColorful({}, {});
  await syncDeptTables({force: true});
}
