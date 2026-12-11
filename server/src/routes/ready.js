// Readiness check: 200 only when the session store and Internal Auth both answer.
import { Router } from 'express';
import axios from 'axios';
import { env } from '../config/env.js';
import { redisClient } from '../lib/redisClient.js';

const router = Router();

// Internal Auth serves its health on the public port at /actuator/health, outside the /api/v1 prefix.
const authHealthUrl = new URL('/actuator/health', env.authServerBaseUrl).toString();

async function check(probe) {
  try {
    await probe();
    return 'UP';
  } catch {
    return 'DOWN';
  }
}

router.get('/', async (req, res) => {
  const [redis, auth] = await Promise.all([
    check(() => redisClient.ping()),
    check(() => axios.get(authHealthUrl, { timeout: 3_000 })),
  ]);
  const up = redis === 'UP' && auth === 'UP';
  res.set('Cache-Control', 'no-store');
  res.status(up ? 200 : 503).json({ status: up ? 'UP' : 'DOWN', services: { redis, auth } });
});

export default router;
