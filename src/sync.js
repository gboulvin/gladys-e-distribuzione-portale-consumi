// -----------------------------------------------------------------------------
// Synchronization: read the hourly consumption on the portal and feed Gladys.
//
// The portal reports one reading per hour. Gladys' consumption features are
// 30-minute and daily, so each completed hour is published as two half-hours
// (the portal does not say how the hour split: half and half is the honest
// guess) and each completed day as a daily total. Publishing is an upsert by
// instant: re-reading the same window every time is safe and also picks up the
// portal's late corrections.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { FEATURE, meterIds } from './devices/meter.js';
import { PortalError } from './portal.js';

const logger = createLogger({ name: 'sync' });

// Scene triggers fired by the sync (declared in the manifest).
export const NEW_CONSUMPTION_TRIGGER = 'new_consumption';
export const PORTAL_ERROR_TRIGGER = 'portal_error';
export const SCENE_TRIGGER_KEYS = [NEW_CONSUMPTION_TRIGGER, PORTAL_ERROR_TRIGGER];

// Italy's day: the portal reports hours of the Italian clock.
const TIME_ZONE = 'Europe/Rome';
const HOUR_MS = 3_600_000;
const HALF_HOUR_MS = HOUR_MS / 2;
// Days read back at each sync: covers the portal's delay and a few offline days.
const WINDOW_DAYS = 3;

const partsFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
});

function romeParts(date) {
  const parts = Object.fromEntries(partsFormat.formatToParts(date).map((p) => [p.type, p.value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

/**
 * Turn the portal's hourly readings into what Gladys stores.
 * Only completed hours are published, and only completed days: a partial day
 * (window starting at noon, day still running) would store a wrong total.
 */
export function toIntervals(readings, now = new Date()) {
  const elapsed = readings
    .filter((reading) => new Date(reading.start).getTime() + HOUR_MS <= now.getTime())
    .sort((a, b) => a.start.localeCompare(b.start));

  const thirtyMinutes = elapsed.flatMap((reading) => {
    const start = new Date(reading.start).getTime();
    return [0, HALF_HOUR_MS].map((offset) => ({
      starts_at: new Date(start + offset).toISOString(),
      kwh: reading.kwh / 2,
    }));
  });

  const days = new Map();
  for (const reading of elapsed) {
    const { day, hour } = romeParts(new Date(reading.start));
    const entry = days.get(day) ?? { kwh: 0, count: 0, hasMidnight: false };
    entry.kwh += reading.kwh;
    entry.count += 1;
    entry.hasMidnight ||= hour === 0;
    days.set(day, entry);
  }
  const today = romeParts(now).day;
  const daily = [...days.entries()]
    // 23 or 25 hours on the days the clocks change.
    .filter(([day, entry]) => day < today && entry.hasMidnight && entry.count >= 23)
    .map(([day, entry]) => ({ date: day, kwh: Math.round(entry.kwh * 1000) / 1000 }));

  return { thirtyMinutes, daily, lastHour: elapsed.at(-1) ?? null };
}

/**
 * @param {{ gladys: object, client: object }} deps
 */
export function createSync({ gladys, client }) {
  const state = {
    portalOk: null, // null until the first attempt
    lastSyncAt: null,
    lastError: null,
    // Start of the latest hour seen per POD: "new" means later than this.
    lastHours: new Map(),
    // Day totals of the last sync, per POD, for the widget.
    lastDaily: new Map(),
  };
  let errorNotified = false;
  let running = null;

  async function syncPod(config, pod, now) {
    const to = now;
    const from = new Date(now.getTime() - WINDOW_DAYS * 24 * HOUR_MS);
    const readings = await client.getHourlyConsumption(config, pod, from, to);
    const { thirtyMinutes, daily, lastHour } = toIntervals(readings, now);
    const ids = meterIds(gladys, pod);

    for (const [feature, intervals] of [
      [FEATURE.THIRTY_MINUTES, thirtyMinutes],
      [FEATURE.DAILY, daily],
    ]) {
      if (intervals.length === 0) {
        continue;
      }
      try {
        await gladys.publishEnergyConsumption(ids.feature(feature), intervals);
      } catch (err) {
        // 404: the user has not created the device yet. The next sync retries.
        if (err.status !== 404) {
          throw err;
        }
        logger.info(`Meter ${pod} not created yet, nothing published`);
      }
    }

    if (daily.length > 0) {
      state.lastDaily.set(pod, daily.at(-1));
    }
    const previous = state.lastHours.get(pod);
    if (lastHour && (!previous || lastHour.start > previous)) {
      state.lastHours.set(pod, lastHour.start);
      // The first reading after startup is history, not news.
      if (previous) {
        await gladys.publishSceneEvent(NEW_CONSUMPTION_TRIGGER, {
          device: ids.device,
          pod,
          kwh: lastHour.kwh,
          hour: lastHour.start,
        });
      }
    }
    return readings.length;
  }

  async function runOnce(config, now) {
    if (!isConfigured(config)) {
      return { skipped: true, hours: 0 };
    }
    let hours = 0;
    const errors = [];
    for (const pod of config.podList) {
      try {
        hours += await syncPod(config, pod, now);
      } catch (err) {
        logger.warn(`Sync of ${pod} failed: ${err.message}`);
        errors.push(err);
      }
    }
    state.lastSyncAt = now.toISOString();
    if (errors.length === 0) {
      state.portalOk = true;
      state.lastError = null;
      errorNotified = false;
      return { skipped: false, hours };
    }
    state.portalOk = false;
    state.lastError = errors[0].message;
    // One event per outage, not one per retry.
    if (!errorNotified) {
      errorNotified = true;
      await gladys
        .publishSceneEvent(PORTAL_ERROR_TRIGGER, { error: state.lastError })
        .catch((err) => logger.warn(`portal_error event not sent: ${err.message}`));
    }
    throw errors[0] instanceof PortalError ? errors[0] : new PortalError(errors[0].message);
  }

  return {
    state,
    /** Read the portal and publish. Concurrent calls share one run. */
    run(config, now = new Date()) {
      running ??= runOnce(config, now).finally(() => {
        running = null;
      });
      return running;
    },
  };
}
