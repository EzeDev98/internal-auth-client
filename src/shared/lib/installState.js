// Knows whether the console is running as an installed app, and holds the browser's install offer.
const INSTALLED_DISPLAY_MODES = ['standalone', 'minimal-ui', 'window-controls-overlay'];
const WATCHED_DISPLAY_MODES = [...INSTALLED_DISPLAY_MODES, 'fullscreen', 'browser'];
const SESSION_KEY = 'installed-app-window';

// Set VITE_SKIP_INSTALL_GUARD=true to let the console open in a browser tab. Any other value keeps the guard on.
export const installRequired = import.meta.env.VITE_SKIP_INSTALL_GUARD !== 'true';

function displayModeQuery(mode) {
  return window.matchMedia(`(display-mode: ${mode})`);
}

function recallAppWindow() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function rememberAppWindow(isAppWindow) {
  try {
    if (isAppWindow) {
      sessionStorage.setItem(SESSION_KEY, '1');
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
  }
}

// An installed window shown full screen is still installed, while a browser tab shown full screen is not,
// so full screen keeps whatever this window was before.
function detectInstalled() {
  const isAppWindow = window.navigator.standalone === true
    || INSTALLED_DISPLAY_MODES.some((mode) => displayModeQuery(mode).matches);

  if (isAppWindow) {
    rememberAppWindow(true);
    return true;
  }
  if (displayModeQuery('fullscreen').matches) {
    return recallAppWindow();
  }
  rememberAppWindow(false);
  return false;
}

let state = { installed: detectInstalled(), canPrompt: false, justInstalled: false };
let deferredPrompt = null;
const listeners = new Set();

function emit(patch) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

// Keep the browser's install offer so the install page can show it when the visitor asks.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredPrompt = event;
  emit({ canPrompt: true });
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  emit({ canPrompt: false, justInstalled: true });
});

WATCHED_DISPLAY_MODES.forEach((mode) => {
  displayModeQuery(mode).addEventListener('change', () => {
    const installed = detectInstalled();
    if (installed !== state.installed) {
      emit({ installed });
    }
  });
});

export const installState = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  getSnapshot() {
    return state;
  },

  // Shows the browser's install dialog. Resolves to true when the visitor accepted it.
  async promptInstall() {
    if (!deferredPrompt) {
      return false;
    }
    const prompt = deferredPrompt;
    deferredPrompt = null;
    emit({ canPrompt: false });
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    const accepted = outcome === 'accepted';
    if (accepted) {
      emit({ justInstalled: true });
    }
    return accepted;
  },
};
