import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { buildDiscoveredDevices, FEATURE, meterIds } from '../src/devices/meter.js';
import { PortalError } from '../src/portal.js';
import {
  createSync,
  NEW_CONSUMPTION_TRIGGER,
  PORTAL_ERROR_TRIGGER,
  toIntervals,
} from '../src/sync.js';

const config = normalizeConfig({ username: 'u', password: 'p', pods: 'IT001E1' });
const POD = 'IT001E1';

// 24 hourly readings of one Italian winter day (UTC+1): 2026-01-10 00:00 local
// = 2026-01-09T23:00Z.
const day = (isoDay, kwh = 0.5) =>
  Array.from({ length: 24 }, (_, h) => ({
    start: new Date(Date.parse(`${isoDay}T00:00:00Z`) - 3_600_000 + h * 3_600_000).toISOString(),
    kwh,
  }));

test('toIntervals splits hours in halves and totals only complete days', () => {
  const now = new Date('2026-01-12T12:00:00Z');
  const { thirtyMinutes, daily, lastHour } = toIntervals(day('2026-01-10'), now);
  assert.equal(thirtyMinutes.length, 48);
  assert.equal(thirtyMinutes[0].kwh, 0.25);
  assert.deepEqual(daily, [{ date: '2026-01-10', kwh: 12 }]);
  assert.equal(lastHour.start, '2026-01-10T22:00:00.000Z');
});

test('toIntervals skips the running hour, the running day and a partial first day', () => {
  const now = new Date('2026-01-10T12:30:00Z');
  const readings = day('2026-01-10').filter((r) => r.start >= '2026-01-10T06:00:00.000Z');
  const { thirtyMinutes, daily } = toIntervals(readings, now);
  // Hours 06:00Z to 11:00Z are over, the 12:00Z one is running.
  assert.equal(thirtyMinutes.length, 12);
  assert.deepEqual(daily, []);
  // A day that ended but starts at noon is partial too.
  const later = toIntervals(readings, new Date('2026-01-12T12:00:00Z'));
  assert.deepEqual(later.daily, []);
});

function setup(clientImpl) {
  const gladys = createFakeGladys();
  return { gladys, sync: createSync({ gladys, client: { getHourlyConsumption: clientImpl } }) };
}

async function createDevices(gladys) {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  gladys.fake.devices.splice(0);
  for (const device of gladys.fake.discoveredDevices) {
    await gladys.fake.deviceCreated(device);
  }
}

test('publishes the 30-minute and daily consumption of the meter', async () => {
  const { gladys, sync } = setup(async () => day('2026-01-10'));
  await createDevices(gladys);
  const result = await sync.run(config, new Date('2026-01-12T12:00:00Z'));
  assert.equal(result.hours, 24);
  const ids = meterIds(gladys, POD);
  assert.equal(gladys.fake.energyConsumption[ids.feature(FEATURE.THIRTY_MINUTES)].length, 48);
  assert.equal(gladys.fake.energyConsumption[ids.feature(FEATURE.DAILY)].length, 1);
  assert.equal(sync.state.portalOk, true);
});

test('a meter the user has not created yet is not an error', async () => {
  const { gladys, sync } = setup(async () => day('2026-01-10'));
  await sync.run(config, new Date('2026-01-12T12:00:00Z'));
  assert.equal(sync.state.portalOk, true);
  assert.deepEqual(gladys.fake.energyConsumption, {});
});

test('new_consumption fires for a later hour, never on the first reading', async () => {
  let readings = day('2026-01-10');
  const { gladys, sync } = setup(async () => readings);
  await createDevices(gladys);
  await sync.run(config, new Date('2026-01-11T12:00:00Z'));
  assert.equal(gladys.fake.sceneEvents.length, 0, 'history is not news');
  await sync.run(config, new Date('2026-01-11T12:30:00Z'));
  assert.equal(gladys.fake.sceneEvents.length, 0, 'nothing new');
  readings = [...readings, { start: '2026-01-11T00:00:00.000Z', kwh: 0.7 }];
  await sync.run(config, new Date('2026-01-11T12:30:00Z'));
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, NEW_CONSUMPTION_TRIGGER);
  assert.deepEqual(event.data, {
    device: meterIds(gladys, POD).device,
    pod: POD,
    kwh: 0.7,
    hour: '2026-01-11T00:00:00.000Z',
  });
});

test('portal_error fires once per outage and re-arms after a success', async () => {
  let fail = true;
  const { gladys, sync } = setup(async () => {
    if (fail) {
      throw new PortalError('HTTP 500');
    }
    return [];
  });
  const now = new Date('2026-01-12T12:00:00Z');
  await assert.rejects(sync.run(config, now), /HTTP 500/);
  await assert.rejects(sync.run(config, now), /HTTP 500/);
  assert.equal(sync.state.portalOk, false);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [PORTAL_ERROR_TRIGGER],
  );
  assert.deepEqual(gladys.fake.sceneEvents[0].data, { error: 'HTTP 500' });
  fail = false;
  await sync.run(config, now);
  fail = true;
  await assert.rejects(sync.run(config, now));
  assert.equal(gladys.fake.sceneEvents.length, 2);
});

test('nothing is read until the integration is configured', async () => {
  let called = false;
  const { sync } = setup(async () => {
    called = true;
    return [];
  });
  assert.deepEqual(await sync.run(normalizeConfig()), { skipped: true, hours: 0 });
  assert.equal(called, false);
});
