// Shared wake-up status for the BFF and Internal Auth, plus a wrapper that waits for them before a request.
import { createApiStatus } from './apiStatus.js';

const BFF_BASE_URL = import.meta.env.VITE_BFF_BASE_URL ?? '';
const AUTH_API_BASE_URL = import.meta.env.VITE_AUTH_API_BASE_URL;

// Internal Auth serves its health on the public port at /actuator/health, outside the /api/v1 prefix.
function authHealthUrl() {
  try {
    return new URL('/actuator/health', AUTH_API_BASE_URL).toString();
  } catch {
    return null;
  }
}

// The BFF's readiness answer covers the session store and Internal Auth. Internal Auth is also woken
// directly, at the same moment, so it does not wait for the BFF to wake first and then call it.
export const apiStatus = createApiStatus({
  readyUrl: `${BFF_BASE_URL}/bff/ready`,
  alsoWake: [authHealthUrl()].filter(Boolean),
});

const WAKING_STATUSES = new Set([502, 503, 504]);

// Waits for the servers, sends the request, and tries once more if they fell asleep in between.
// needs, for example { services: ['redis'] }, limits the wait to those services. By default it waits for everything.
export async function sendWhenAwake(send, needs) {
  await apiStatus.ensureReady(needs);
  try {
    const response = await send();
    if (!WAKING_STATUSES.has(response.status)) {
      return response;
    }
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error;
    }
  }
  apiStatus.markAsleep();
  await apiStatus.ensureReady(needs);
  return send();
}
