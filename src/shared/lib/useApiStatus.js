// Re-renders the component whenever the servers' wake-up status changes.
import { useSyncExternalStore } from 'react';
import { apiStatus } from './wakeStatus.js';

export function useApiStatus() {
  return useSyncExternalStore(apiStatus.subscribe, apiStatus.getSnapshot);
}
