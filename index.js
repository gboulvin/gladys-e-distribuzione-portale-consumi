// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The work
// lives in src/ (portal client, sync, devices, scenes, widgets). Handlers are
// registered BEFORE connect().
//
// The Gladys supervisor provides GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN
// and GLADYS_INTEGRATION_SELECTOR; the SDK reads them itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { isConfigured, normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices } from './src/devices/meter.js';
import { t } from './src/i18n.js';
import { createPortalClient } from './src/portal.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { createSync } from './src/sync.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const sync = createSync({ gladys, client: createPortalClient() });

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();
let timer = null;

// Read the portal, then reflect the outcome in the Configuration screen and
// on the dashboards. Never throws: used by the timer and the lifecycle hooks.
async function syncAndReport() {
  if (!isConfigured(config)) {
    await gladys.setConnectionStatus(false, t('not_configured')).catch(() => {});
    return;
  }
  try {
    await sync.run(config);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error(`Portal sync failed: ${err.message}`);
    await gladys
      .setConnectionStatus(false, t('portal_error', { error: err.message }))
      .catch(() => {});
  }
  refreshWidgets(gladys);
}

function startTimer() {
  stopTimer();
  timer = setInterval(syncAndReport, config.poll_frequency * 1000);
}

function stopTimer() {
  clearInterval(timer);
  timer = null;
}

// --- Discovery: one meter per configured POD ---------------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

// --- Manifest actions: buttons of the Configuration screen -------------------
gladys.onAction('test_connection', async () => {
  if (!isConfigured(config)) {
    return t('not_configured');
  }
  try {
    const { hours } = await sync.run(config);
    return t('connection_ok', { hours, pods: config.podList.length });
  } catch (err) {
    // Message only: never the credentials.
    return t('portal_error', { error: err.message });
  }
});

// --- Scene actions and widgets -----------------------------------------------
for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, () => handler(gladys, { config, sync }));
}
for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, () => widget.get(gladys, { config, sync }));
  gladys.onWidgetAction(key, (actionKey, params) =>
    widget.action(gladys, { actionKey, params, config, sync }),
  );
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  startTimer();
  await syncAndReport();
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
    startTimer();
    await syncAndReport();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys.setConnectionStatus(false, t('init_failed')).catch(() => {});
  }
});

gladys.on('disconnected', stopTimer);

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  stopTimer();
});

logger.info('Starting the e-distribuzione Portale integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
