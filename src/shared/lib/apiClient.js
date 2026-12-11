// HTTP client for calls made directly to internal-auth-server.
import { sendWhenAwake } from './wakeStatus';

const BASE_URL = import.meta.env.VITE_AUTH_API_BASE_URL;

if (!BASE_URL) {
  throw new Error(
    'VITE_AUTH_API_BASE_URL is not set - copy .env.example to .env.local and point it at internal-auth-server.',
  );
}

export async function apiPost(path, body) {
  const res = await sendWhenAwake(() =>
    fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.success) {
    throw new Error(payload?.message || 'Request failed');
  }
  return payload.data;
}
