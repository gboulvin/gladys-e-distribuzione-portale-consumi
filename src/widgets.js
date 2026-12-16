// -----------------------------------------------------------------------------
// Dashboard widget: the essentials of the meter(s) at a glance.
// Declarative content, rendered by the core (see the SDK README, "widgets").
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { FEATURE, meterIds } from './devices/meter.js';
import { t } from './i18n.js';

const logger = createLogger({ name: 'widgets' });

export const CONSUMPTION_WIDGET = 'consumption';
const REFRESH_ACTION = 'refresh';

function portalStatus(state) {
  if (state.portalOk === true) {
    return { value: t('portal_ok'), color: WIDGET_COLORS.SUCCESS };
  }
  if (state.portalOk === false) {
    return { value: t('portal_ko'), color: WIDGET_COLORS.DANGER };
  }
  return { value: t('portal_waiting'), color: WIDGET_COLORS.NEUTRAL };
}

export const WIDGETS = {
  [CONSUMPTION_WIDGET]: {
    async get(gladys, { config, sync }) {
      logger.debug(`onWidgetGet <- ${CONSUMPTION_WIDGET}`);
      if (config.podList.length === 0) {
        return { ttl_seconds: 300, components: [{ type: 'text', text: t('no_meter') }] };
      }
      const [pod] = config.podList;
      const { state } = sync;
      const lastHour = state.lastHours.get(pod);
      const components = [
        // Live tile: follows the states Gladys stores for the feature.
        {
          type: 'value',
          label: t('label_daily'),
          icon: 'zap',
          device_feature: meterIds(gladys, pod).feature(FEATURE.DAILY),
        },
        {
          type: 'status',
          items: [
            { label: t('label_portal'), icon: 'cloud', ...portalStatus(state) },
            {
              label: t('label_last_hour'),
              icon: 'clock',
              value: lastHour ? lastHour.slice(0, 16).replace('T', ' ') : '-',
              color: WIDGET_COLORS.NEUTRAL,
            },
          ],
        },
      ];
      if (isConfigured(config)) {
        components.push({
          type: 'button',
          label: t('label_refresh'),
          icon: 'refresh-cw',
          style: 'secondary',
          action: { key: REFRESH_ACTION },
        });
      }
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config, sync }) {
      logger.info(`onWidgetAction <- ${CONSUMPTION_WIDGET}.${actionKey}`);
      if (actionKey !== REFRESH_ACTION) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const { hours } = await sync.run(config);
      return t('refreshed', { hours });
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
