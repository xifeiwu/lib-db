import assert, {equal} from 'assert';
import {DataType} from './models/data-type.model';
import {getInstance} from './service';
import {formatDate} from '@modules/lib/fe';
import {logColorful} from '@modules/lib/node';
import { forceSync } from '@modules/sequelize-models';

/**
 * For DateTime type: Date, number, datetime string
 * For TIMESTAMP: Date,
 */
export async function valueAssign() {
  const sequelize = await getInstance();
  const date = new Date();
  const ts = date.getTime();
  const dateStr = formatDate(date, 'yyyy-MM-dd hh:mm:ss+08:00');
  for (const value of [date, ts, dateStr] as Date[]) {
    const {id} = await DataType.create({
      dateTime: value,
      dateTimeFsp3: value,
      // timestamp: value,
    });
    const item = await DataType.findOne({
      where: {
        id,
      },
    });
    logColorful({}, item.toJSON());
  }
  await sequelize.close();
}

export async function timeZone() {
  const sequelize = await getInstance();
  const dtStr = '2024-08-04T14:58:43+08:00';
  const dtStrUTCTimeZone = '2024-08-04T06:58:43.000Z';
  const dtStrWithoutTimezone = '2024-08-04T14:58:43';
  for (const value of [dtStr, dtStrUTCTimeZone, dtStrWithoutTimezone] as unknown as Date[]) {
    const {id} = await DataType.create({
      dateTime: value,
      dateTimeFsp3: value,
      // timestamp: value,
    });
  }
  const items = await DataType.findAll();

  const dateTimeList = items.map(it => it.dateTime);
  assert(
    dateTimeList.every(it => {
      return it.getTime() === dateTimeList[0].getTime();
    })
  );
  await sequelize.close();
}

export async function precision() {
  const sequelize = await getInstance();
  const dtStr = '2024-08-04T14:58:43.567+08:00';
  const date = new Date(dtStr);
  const {id} = await DataType.create({
    dateTime: date,
    dateTimeFsp3: date,
  });
  const {dateTime, dateTimeFsp3} = await DataType.findOne({
    where: {
      id,
    },
  });
  /** 默认会丢掉ms的精度 */
  assert.equal(dateTime.getTime(), date.getTime() - 567);
  assert.equal(dateTimeFsp3.getTime(), date.getTime());
  await sequelize.close();
}

async function compareValueForDate(insertedData: Date) {
  const ts = insertedData.getTime();
  const {id} = await DataType.create({
    dateTime: insertedData,
    dateTimeFsp3: insertedData,
    timestamp: insertedData,
  });
  const {timestamp, dateTime, dateTimeFsp3} = await DataType.findOne({
    where: {
      id,
    },
  });
  assert(timestamp instanceof Date);
  assert(dateTime instanceof Date);
  const s1 = timestamp.getTime();
  const s2 = dateTime.getTime();
  const s3 = dateTimeFsp3.getTime();
  assert.equal(ts, s1);
  assert.notEqual(ts, s2);
  assert.equal(ts, s3);
}
async function compareValueForTs(insertedData: number) {
  const ts = insertedData;
  const {id} = await DataType.create({
    // @ts-ignore
    dateTime: insertedData,
    // @ts-ignore
    dateTimeFsp3: insertedData,
    // @ts-ignore
    // timestamp: insertedData,
  });
  const {dateTime, dateTimeFsp3} = await DataType.findOne({
    where: {
      id,
    },
  });
  assert(dateTime instanceof Date);
  const s2 = dateTime.getTime();
  const s3 = dateTimeFsp3.getTime();
  // assert(s1 === s2);
  assert.notEqual(ts, s2);
  assert.equal(ts, s3);
}

export async function valueCompare() {
  const sequelize = await getInstance({dbSource: 'explore'});
  await forceSync(sequelize);
  const date = new Date();
  await compareValueForDate(date);
  // await compareValueForTs(date.getTime());
  await sequelize.close();
}
