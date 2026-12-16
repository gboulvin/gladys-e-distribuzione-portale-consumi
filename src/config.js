// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the object
// received from the SDK so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  username: '',
  password: '',
  // One or several POD (Point of Delivery, e.g. IT001E12345678), separated by
  // commas, spaces or line breaks.
  pods: '',
  // Seconds between two readings of the portal. The portal publishes hourly
  // data after the fact, so reading more often than every 15 minutes is useless.
  poll_frequency: 3600,
};

export const MIN_POLL_FREQUENCY = 900;

/**
 * Split the `pods` field. The POD is the meter's permanent id: upper-cased
 * and deduplicated so the same meter never yields two devices.
 */
export function parsePods(raw) {
  const pods = String(raw ?? '')
    .split(/[\s,;]+/)
    .map((pod) => pod.trim().toUpperCase())
    .filter(Boolean);
  return [...new Set(pods)];
}

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    username: String(raw.username ?? DEFAULT_CONFIG.username).trim(),
    password: String(raw.password ?? DEFAULT_CONFIG.password),
    pods: String(raw.pods ?? DEFAULT_CONFIG.pods),
    podList: parsePods(raw.pods),
    poll_frequency: Number.isFinite(frequency)
      ? Math.max(MIN_POLL_FREQUENCY, frequency)
      : DEFAULT_CONFIG.poll_frequency,
  };
}

/** True when the portal can be queried. */
export function isConfigured(config) {
  return config.username !== '' && config.password !== '' && config.podList.length > 0;
}
