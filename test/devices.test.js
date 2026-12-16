import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { buildDiscoveredDevices, buildMeter } from '../src/devices/meter.js';

const gladys = createFakeGladys();

test('one meter per POD, keyed by the POD', () => {
  const config = normalizeConfig({ pods: 'IT001E1, IT001E2' });
  const devices = buildDiscoveredDevices(gladys, config);
  assert.equal(devices.length, 2);
  assert.equal(devices[0].external_id, gladys.externalIds('meter', 'IT001E1').device);
});

test('every feature carries the mandatory fields', () => {
  for (const feature of buildMeter(gladys, 'IT001E1').features) {
    assert.ok(feature.name);
    assert.equal(typeof feature.min, 'number');
    assert.equal(typeof feature.max, 'number');
    assert.equal(feature.read_only, true);
    assert.equal(feature.has_feedback, false);
  }
});

test('the fake Gladys accepts the discovered devices', async () => {
  await gladys.publishDiscoveredDevices(
    buildDiscoveredDevices(gladys, normalizeConfig({ pods: 'IT1' })),
  );
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});
