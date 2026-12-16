import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, isConfigured, normalizeConfig, parsePods } from '../src/config.js';

test('normalizeConfig falls back to the defaults', () => {
  const config = normalizeConfig();
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
  assert.deepEqual(config.podList, []);
  assert.equal(isConfigured(config), false);
});

test('parsePods splits, upper-cases and deduplicates', () => {
  assert.deepEqual(parsePods('it001e1, IT001E1\nit002e2;  '), ['IT001E1', 'IT002E2']);
  assert.deepEqual(parsePods(undefined), []);
});

test('the refresh interval is coerced and never below 15 minutes', () => {
  assert.equal(normalizeConfig({ poll_frequency: '1800' }).poll_frequency, 1800);
  assert.equal(normalizeConfig({ poll_frequency: 60 }).poll_frequency, 900);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 3600);
});

test('isConfigured needs credentials and a POD', () => {
  assert.equal(isConfigured(normalizeConfig({ username: 'a', password: 'b' })), false);
  assert.equal(isConfigured(normalizeConfig({ username: 'a', password: 'b', pods: 'IT1' })), true);
});
