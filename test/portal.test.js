import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPortalClient, PortalError } from '../src/portal.js';

const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
const creds = { username: 'u', password: 'p' };
const from = new Date('2026-01-01T00:00:00Z');
const to = new Date('2026-01-02T00:00:00Z');

test('logs in once, then reads the hourly consumption with the token', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return url.includes('/login')
      ? json({ token: 'tok' })
      : json({
          readings: [
            { start: '2026-01-01T10:00:00Z', kwh: '0.4' },
            { start: 'bad', kwh: 1 },
            { start: '2026-01-01T11:00:00Z', kwh: -1 },
          ],
        });
  };
  const client = createPortalClient({ fetchImpl, baseUrl: 'https://portal.test' });
  const readings = await client.getHourlyConsumption(creds, 'IT1', from, to);
  assert.deepEqual(readings, [{ start: '2026-01-01T10:00:00.000Z', kwh: 0.4 }]);
  await client.getHourlyConsumption(creds, 'IT1', from, to);
  assert.equal(calls.filter((c) => c.url.includes('/login')).length, 1);
  assert.equal(calls.at(-1).init.headers.authorization, 'Bearer tok');
});

test('logs in again once when the session expired', async () => {
  let logins = 0;
  let first = true;
  const fetchImpl = async (url) => {
    if (url.includes('/login')) {
      logins += 1;
      return json({ token: `t${logins}` });
    }
    if (first) {
      first = false;
      return json({}, 401);
    }
    return json({ readings: [] });
  };
  const client = createPortalClient({ fetchImpl, baseUrl: 'https://portal.test' });
  assert.deepEqual(await client.getHourlyConsumption(creds, 'IT1', from, to), []);
  assert.equal(logins, 2);
});

test('network and HTTP failures become PortalError', async () => {
  const down = createPortalClient({
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });
  await assert.rejects(down.login(creds), PortalError);
  const refused = createPortalClient({ fetchImpl: async () => json({}, 403) });
  await assert.rejects(refused.login(creds), /HTTP 403/);
  const noToken = createPortalClient({ fetchImpl: async () => json({}) });
  await assert.rejects(noToken.login(creds), /without a token/);
});
