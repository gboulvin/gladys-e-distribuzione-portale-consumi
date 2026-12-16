import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { createSync } from '../src/sync.js';
import { CONSUMPTION_WIDGET, WIDGETS } from '../src/widgets.js';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { buildDiscoveredDevices, FEATURE, meterIds } from '../src/devices/meter.js';

const config = normalizeConfig({ username: 'u', password: 'p', pods: 'IT1' });
const gladys = createFakeGladys();
const readings = [{ start: '2026-01-10T10:00:00.000Z', kwh: 0.4 }];
const syncWith = (impl) => createSync({ gladys, client: { getHourlyConsumption: impl } });

test('refresh_consumption reads the portal and returns the hours', async () => {
  const sync = syncWith(async () => readings);
  assert.deepEqual(await SCENE_ACTIONS.refresh_consumption(gladys, { config, sync }), { hours: 1 });
});

test('refresh_consumption fails when not configured or when the portal fails', async () => {
  const sync = syncWith(async () => {
    throw new Error('HTTP 500');
  });
  await assert.rejects(
    SCENE_ACTIONS.refresh_consumption(gladys, { config: normalizeConfig(), sync }),
    /username/,
  );
  await assert.rejects(SCENE_ACTIONS.refresh_consumption(gladys, { config, sync }), /HTTP 500/);
});

test('the widget content is valid and its live tile targets a published feature', async () => {
  const sync = syncWith(async () => readings);
  await sync.run(config);
  const content = await WIDGETS[CONSUMPTION_WIDGET].get(gladys, { config, sync });
  assert.deepEqual(validateWidgetContent(content), []);
  const features = buildDiscoveredDevices(gladys, config).flatMap((d) =>
    d.features.map((f) => f.external_id),
  );
  const tile = content.components.find((c) => c.device_feature);
  assert.ok(features.includes(tile.device_feature));
  assert.equal(tile.device_feature, meterIds(gladys, 'IT1').feature(FEATURE.DAILY));
});

test('the widget invites to add a POD when none is configured', async () => {
  const sync = syncWith(async () => readings);
  const content = await WIDGETS[CONSUMPTION_WIDGET].get(gladys, {
    config: normalizeConfig(),
    sync,
  });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the widget shows the portal in error and its refresh button works', async () => {
  let fail = true;
  const sync = syncWith(async () => {
    if (fail) {
      throw new Error('HTTP 500');
    }
    return readings;
  });
  await assert.rejects(sync.run(config));
  const widget = WIDGETS[CONSUMPTION_WIDGET];
  const content = await widget.get(gladys, { config, sync });
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'danger');
  const button = content.components.find((c) => c.type === 'button');
  fail = false;
  const toast = await widget.action(gladys, { actionKey: button.action.key, config, sync });
  assert.match(toast.en, /refreshed/);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', config, sync }), /Unknown/);
});
