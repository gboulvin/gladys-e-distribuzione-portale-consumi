// -----------------------------------------------------------------------------
// Device type: ELECTRICITY METER, one per POD.
//
// The portal publishes the consumption after the fact, hour by hour: the
// device carries no live state but two consumption features the integration
// feeds with `publishEnergyConsumption` (30-minute and daily, in kWh).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'meter';

export const FEATURE = {
  THIRTY_MINUTES: 'consumption-30min',
  DAILY: 'consumption-daily',
};

// Upper bound of a feature value: a 3 kW contract never goes near it.
const MAX_KWH = 1_000_000;

/** External ids of a meter: the POD is the platform's permanent id. */
export function meterIds(gladys, pod) {
  return gladys.externalIds(DEVICE_TYPE, pod);
}

/** Discovery payload of the meter of one POD. */
export function buildMeter(gladys, pod) {
  const ids = meterIds(gladys, pod);
  const base = {
    category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
    unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
    min: 0,
    max: MAX_KWH,
    read_only: true,
    has_feedback: false,
    keep_history: true,
  };
  return {
    name: `Contatore ${pod}`,
    external_id: ids.device,
    // Fed by the integration's own timer (see src/sync.js), not by Gladys' poll.
    should_poll: false,
    features: [
      {
        ...base,
        name: 'Consumption (30 min)',
        external_id: ids.feature(FEATURE.THIRTY_MINUTES),
        type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.THIRTY_MINUTES_CONSUMPTION,
      },
      {
        ...base,
        name: 'Consumption (daily)',
        external_id: ids.feature(FEATURE.DAILY),
        type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.DAILY_CONSUMPTION,
      },
    ],
  };
}

/** Discovery payload of every configured POD. */
export function buildDiscoveredDevices(gladys, config) {
  return config.podList.map((pod) => buildMeter(gladys, pod));
}
