// Tracks whether the servers are awake. It starts waking them at once (and any other servers it
// depends on, listed in alsoWake), keeps checking until the server reports it is ready,
// and lets any action wait for that with ensureReady().
export function createApiStatus({
  readyUrl = '/bff/ready',
  alsoWake = [],
  intervalMs = 3_000,
  requestTimeoutMs = 8_000,
  maxWaitMs = 180_000,
  freshForMs = 10 * 60_000,
  gateDelayMs = 400,
} = {}) {
  // status: 'unknown' | 'waking' | 'ready' | 'failed'
  let state = { status: 'unknown', gateOpen: false, startedAt: 0, maxWaitMs, services: null };
  let readyAt = 0;
  let polling = false;
  let gateTimer = null;
  const listeners = new Set();
  const waiters = new Set();

  function emit(patch) {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  }

  function isFresh() {
    return state.status === 'ready' && Date.now() - readyAt < freshForMs;
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Asks the server whether it is ready. Any error, timeout or non-200 answer counts as "not yet".
  async function probe() {
    try {
      const response = await fetch(readyUrl, { cache: 'no-store', signal: AbortSignal.timeout(requestTimeoutMs) });
      let services = null;
      try {
        services = (await response.json()).services ?? null;
      } catch {
        // The body is not JSON, for example a proxy's error page while the server starts.
      }
      return { ok: response.ok, services };
    } catch {
      return { ok: false, services: null };
    }
  }

  // Sends one request to each other server the app depends on, only to start it waking.
  // The answer is hidden by the browser (no-cors) and ignored, so those servers need no CORS setup.
  function wakeCompanions() {
    alsoWake.forEach((url) => {
      fetch(url, { mode: 'no-cors', cache: 'no-store' }).catch(() => {});
    });
  }

  function settleReady() {
    readyAt = Date.now();
    clearTimeout(gateTimer);
    gateTimer = null;
    waiters.forEach((waiter) => waiter.resolve());
    waiters.clear();
    emit({ status: 'ready', gateOpen: false });
  }

  // Starts waking the server and checking until it answers or the time limit passes.
  async function start() {
    if (polling || isFresh() || globalThis.navigator?.onLine === false) {
      return;
    }
    polling = true;
    const startedAt = Date.now();
    emit({ status: 'waking', startedAt, services: null });
    wakeCompanions();
    while (Date.now() - startedAt < maxWaitMs) {
      const { ok, services } = await probe();
      if (ok) {
        polling = false;
        settleReady();
        return;
      }
      if (JSON.stringify(services) !== JSON.stringify(state.services)) {
        emit({ services });
      }
      await sleep(intervalMs);
    }
    polling = false;
    emit({ status: 'failed' });
  }

  // Resolves once the server is awake. Resolves at once when it was seen awake recently or the device is offline
  // (the request then fails by itself, as it always did).
  function ensureReady() {
    if (isFresh() || globalThis.navigator?.onLine === false) {
      return Promise.resolve();
    }
    start();
    return new Promise((resolve, reject) => {
      waiters.add({ resolve, reject });
      if (!gateTimer) {
        // Only show the waiting screen if the wait is noticeable, so a quick check never flashes it.
        gateTimer = setTimeout(() => {
          gateTimer = null;
          if (waiters.size > 0) {
            emit({ gateOpen: true });
          }
        }, gateDelayMs);
      }
    });
  }

  // Stops anyone waiting (the visitor pressed Cancel). The server keeps waking in the background.
  function cancelGate() {
    waiters.forEach((waiter) => waiter.reject(new DOMException('Cancelled', 'AbortError')));
    waiters.clear();
    clearTimeout(gateTimer);
    gateTimer = null;
    emit({ gateOpen: false });
  }

  // Call this when a real request failed because the server looked asleep (network error, 502, 503, 504).
  function markAsleep() {
    readyAt = 0;
    if (state.status === 'ready') {
      emit({ status: 'unknown' });
    }
    start();
  }

  // Starts over after a timeout.
  function retry() {
    if (state.status === 'failed') {
      emit({ status: 'unknown' });
    }
    start();
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function getSnapshot() {
    return state;
  }

  // Wake again when the visitor returns to the tab or the connection comes back.
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        start();
      }
    });
    globalThis.addEventListener('online', start);
  }

  return { start, ensureReady, cancelGate, markAsleep, retry, subscribe, getSnapshot };
}
