// Re-renders the component whenever the install state changes.
import { useSyncExternalStore } from 'react';
import { installRequired, installState } from './installState.js';

export function useInstallState() {
  const state = useSyncExternalStore(installState.subscribe, installState.getSnapshot);
  // blocked is true while the console is open in a browser tab instead of the installed app.
  return { ...state, blocked: installRequired && !state.installed };
}
EOFcat > src/shared/lib/useInstallState.js <<'EOF'
// Re-renders the component whenever the install state changes.
import { useSyncExternalStore } from 'react';
import { installRequired, installState } from './installState.js';

export function useInstallState() {
  const state = useSyncExternalStore(installState.subscribe, installState.getSnapshot);
  // blocked is true while the console is open in a browser tab instead of the installed app.
  return { ...state, blocked: installRequired && !state.installed };
}
