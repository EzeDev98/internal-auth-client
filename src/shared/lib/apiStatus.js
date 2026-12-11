// Tracks whether the servers are awake. It starts waking them at once (and any other servers it
// depends on, listed in alsoWake), keeps checking until the server reports it is ready,
// and lets any action wait for that with ensureReady().
export function createApiStatus({
  readyUrl = '/bff/ready',
  alsoWake = [],
  intervalMs = 3_000,
  requestTimeoutMs = 8_000,
  maxWaitMs = 180_000,
  giveUpMs = 10 * 60_000,
  freshForMs = 10 * 60_000,
  gateDelayMs = 400,
  keepAwakeMs = 0,
} = {}) {
  // status: 'unknown' | 'waking' | 'slow' | 'ready' | 'failed'
  // 'slow' means the countdown ran out but we keep checking; 'failed' only after giveUpMs.
  let state = { status: 'unknown', gateOpen: false, startedAt: 0, maxWaitMs, services: null };
  let readyAt = 0;
  let servicesAt = 0;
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

  // True when every service in `required` was reported UP by a recent readiness answer
  // (for example ['redis'] means "the console server and its session store are up", even if Internal Auth is not).
  function servicesUp(required) {
    return (
      state.services !== null &&
      Date.now() - servicesAt < freshForMs &&
      required.every((name) => state.services[name] === 'UP')
    );
  }

  // Background checks (silent) wait without ever showing the waiting screen.
  function hasVisibleWaiters() {
    return [...waiters].some((waiter) => !waiter.silent);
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

  // Lets through every waiting action whose needs are met. With `all` set, everyone is let through.
  function releaseWaiters(all) {
    waiters.forEach((waiter) => {
      if (all || (waiter.required && servicesUp(waiter.required))) {
        waiter.resolve();
        waiters.delete(waiter);
      }
    });
    if (!hasVisibleWaiters()) {
      clearTimeout(gateTimer);
      gateTimer = null;
      if (state.gateOpen) {
        emit({ gateOpen: false });
      }
    }
  }

  function settleReady() {
    readyAt = Date.now();
    emit({ status: 'ready' });
    releaseWaiters(true);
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
    while (Date.now() - startedAt < giveUpMs) {
      const { ok, services } = await probe();
      if (services) {
        servicesAt = Date.now();
      }
      if (ok) {
        polling = false;
        if (services) {
          emit({ services });
        }
        settleReady();
        return;
      }
      if (JSON.stringify(services) !== JSON.stringify(state.services)) {
        emit({ services });
        releaseWaiters(false);
      }
      if (state.status === 'waking' && Date.now() - startedAt >= maxWaitMs) {
        emit({ status: 'slow' });
      }
      // After the countdown, keep checking but less often.
      await sleep(state.status === 'slow' ? intervalMs * 2 : intervalMs);
    }
    polling = false;
    emit({ status: 'failed' });
  }

  // Resolves once the server is awake. Resolves at once when it was seen awake recently or the device is offline
  // (the request then fails by itself, as it always did).
  // Pass { services: ['redis'] } to wait only for those services (the rest may still be waking).
  // Pass { silent: true } for a check the visitor did not start: it waits but never shows the waiting screen.
  function ensureReady({ services: required, silent = false } = {}) {
    if (isFresh() || globalThis.navigator?.onLine === false || (required && servicesUp(required))) {
      return Promise.resolve();
    }
    start();
    return new Promise((resolve, reject) => {
      waiters.add({ resolve, reject, required, silent });
      if (!silent && !gateTimer) {
        // The waiting screen appears only when an action the visitor started has waited this long.
        gateTimer = setTimeout(() => {
          gateTimer = null;
          if (hasVisibleWaiters()) {
            emit({ gateOpen: true });
          }
        }, gateDelayMs);
      }
    });
  }

  // Stops the visitor's waiting actions (they pressed Cancel). Background checks keep waiting,
  // and the server keeps waking.
  function cancelGate() {
    waiters.forEach((waiter) => {
      if (!waiter.silent) {
        waiter.reject(new DOMException('Cancelled', 'AbortError'));
        waiters.delete(waiter);
      }
    });
    clearTimeout(gateTimer);
    gateTimer = null;
    emit({ gateOpen: false });
  }

  // Call this when a real request failed because the server looked asleep (network error, 502, 503, 504).
  function markAsleep() {
    readyAt = 0;
    servicesAt = 0;
    if (state.status === 'ready') {
      emit({ status: 'unknown', services: null });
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

  // While the console is open on screen, asks the server for its readiness so that it, and the servers it
  // checks in turn, never sit idle long enough to be put to sleep.
  async function keepAwake() {
    if (polling || globalThis.navigator?.onLine === false || document.visibilityState !== 'visible') {
      return;
    }
    const { ok, services } = await probe();
    if (!ok) {
      markAsleep();
      return;
    }
    if (services) {
      servicesAt = Date.now();
      emit({ services });
    }
    settleReady();
  }

  // Wake again when the visitor returns to the tab or the connection comes back.
  if (typeof document !== 'undefined') {
    if (keepAwakeMs > 0) {
      setInterval(keepAwake, keepAwakeMs);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        start();
      }
    });
    globalThis.addEventListener('online', start);
  }

  return { start, ensureReady, cancelGate, markAsleep, retry, subscribe, getSnapshot };
}
