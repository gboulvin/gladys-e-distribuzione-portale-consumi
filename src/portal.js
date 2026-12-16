// -----------------------------------------------------------------------------
// Client of the e-distribuzione customer portal ("Portale Consumi").
//
// WARNING: the portal has no documented public API. The endpoints below
// (`/login`, `/consumption/hourly`) and the Bearer token are ASSUMPTIONS, kept
// in this single file so they can be corrected against the real portal without
// touching the rest of the code. The tests run against a fake `fetch`.
// -----------------------------------------------------------------------------

export const PORTAL_BASE_URL = 'https://www.e-distribuzione.it/api';
const REQUEST_TIMEOUT_MS = 20_000;

export class PortalError extends Error {
  constructor(message, { status } = {}) {
    super(message);
    this.name = 'PortalError';
    this.status = status;
  }
}

/**
 * @param {{ fetchImpl?: typeof fetch, baseUrl?: string }} options
 */
export function createPortalClient({
  fetchImpl = globalThis.fetch,
  baseUrl = PORTAL_BASE_URL,
} = {}) {
  let token = null;

  async function request(path, init = {}) {
    let response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        ...init,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      throw new PortalError(`portal unreachable (${err.message})`);
    }
    if (!response.ok) {
      throw new PortalError(`HTTP ${response.status}`, { status: response.status });
    }
    return response.json();
  }

  async function login({ username, password }) {
    const body = await request('/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    if (!body?.token) {
      throw new PortalError('login answered without a token');
    }
    token = body.token;
  }

  /**
   * Hourly consumption of one POD between two instants.
   * @returns {Promise<{ start: string, kwh: number }[]>} `start` is the ISO
   *   instant the hour begins, `kwh` what was consumed over it.
   */
  async function getHourlyConsumption(credentials, pod, from, to) {
    const query = new URLSearchParams({ pod, from: from.toISOString(), to: to.toISOString() });
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (!token) {
        await login(credentials);
      }
      try {
        const body = await request(`/consumption/hourly?${query}`, {
          headers: { authorization: `Bearer ${token}` },
        });
        return (body?.readings ?? [])
          .map((reading) => ({ date: new Date(reading.start), kwh: Number(reading.kwh) }))
          .filter(
            ({ date, kwh }) => !Number.isNaN(date.getTime()) && Number.isFinite(kwh) && kwh >= 0,
          )
          .map(({ date, kwh }) => ({ start: date.toISOString(), kwh }));
      } catch (err) {
        // Expired session: log in again once.
        if (err.status === 401 && attempt === 0) {
          token = null;
          continue;
        }
        throw err;
      }
    }
    throw new PortalError('unreachable');
  }

  return { login, getHourlyConsumption };
}
