// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. Scene TRIGGERS are fired by
// the sync (src/sync.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { t } from './i18n.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the portal now and publish what it has. Throwing fails this action
  // only; the scene author reads `hours` to decide what to do next.
  async refresh_consumption(gladys, { config, sync }) {
    logger.info('Scene action refresh_consumption');
    if (!isConfigured(config)) {
      throw new Error(t('not_configured').en);
    }
    const { hours } = await sync.run(config);
    return { hours };
  },
};
