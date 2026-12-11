// Waiting screen with a countdown while the servers wake up. Mounted once at the app root.
import { useEffect, useState } from 'react';
import { apiStatus } from '../lib/wakeStatus.js';
import { useApiStatus } from '../lib/useApiStatus.js';
import { useInstallState } from '../lib/useInstallState.js';
import styles from './WakeOverlay.module.css';

const RING_RADIUS = 54;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const STATUS_LABELS = { waking: 'waking up', ready: 'ready', failed: 'not responding' };
const SERVICE_LABELS = { redis: 'Session store', auth: 'Internal Auth' };

// Formats seconds as m:ss.
function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export default function WakeOverlay() {
  const { gateOpen, status, startedAt, maxWaitMs, services } = useApiStatus();
  const { blocked } = useInstallState();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!gateOpen) {
      return undefined;
    }
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [gateOpen]);

  // The install screen stays usable while the servers wake up behind it.
  if (!gateOpen || blocked) {
    return null;
  }

  const failed = status === 'failed';
  const slow = status === 'slow';
  const elapsedSeconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  const remainingMs = Math.max(0, maxWaitMs - (now - startedAt));
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const progress = remainingMs / maxWaitMs;
  // The BFF is reachable once it has answered with its list of services.
  const rows = [
    { key: 'bff', label: 'Console server', up: services !== null },
    ...Object.entries(SERVICE_LABELS)
      .filter(([key]) => services && key in services)
      .map(([key, label]) => ({ key, label, up: services[key] === 'UP' })),
  ].map((row) => ({ ...row, status: row.up ? 'ready' : failed ? 'failed' : 'waking' }));

  return (
    <div className={styles.overlay} role="alertdialog" aria-modal="true" aria-labelledby="wake-title" aria-describedby="wake-text">
      <div className={styles.card}>
        <div className={styles.ring} aria-hidden="true">
          <svg viewBox="0 0 120 120">
            <circle className={styles.track} cx="60" cy="60" r={RING_RADIUS} />
            <circle
              className={styles.progress}
              cx="60"
              cy="60"
              r={RING_RADIUS}
              strokeDasharray={RING_LENGTH}
              strokeDashoffset={RING_LENGTH * (1 - progress)}
            />
          </svg>
          <span className={styles.time}>{formatTime(slow || failed ? elapsedSeconds : remainingSeconds)}</span>
        </div>
        <h2 id="wake-title">{slow || failed ? 'Still waking up' : 'Waking up the servers'}</h2>
        <p id="wake-text">
          {failed && 'The servers did not respond. You can try again, or come back in a few minutes.'}
          {slow && 'This is taking longer than usual. We are still trying and will continue automatically. You can wait here or cancel.'}
          {!slow && !failed && 'Please be patient. This can take a few minutes the first time. We will continue automatically as soon as it is ready.'}
        </p>
        <ul className={styles.servers}>
          {rows.map((row) => (
            <li key={row.key} data-status={row.status}>
              <span className={styles.dot} aria-hidden="true" />
              {row.label}: {STATUS_LABELS[row.status]}
            </li>
          ))}
        </ul>
        <div className={styles.actions}>
          {failed && (
            <button type="button" className={styles.primary} onClick={() => apiStatus.retry()}>
              Try again
            </button>
          )}
          <button type="button" className={styles.secondary} onClick={() => apiStatus.cancelGate()}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
