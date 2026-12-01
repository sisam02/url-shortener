/**
 * src/index.js
 * Express application bootstrap.
 */
import express   from 'express';
import cors      from 'cors';
import dotenv    from 'dotenv';
import { initDb, pool } from './db/index.js';
import urlRoutes  from './routes/urls.js';

dotenv.config();

const app  = express();
const PORT = process.env.PORT || 4000;

/* ── Middleware ── */
// Number of reverse proxies in front of the app (0 = none, ignore X-Forwarded-For)
app.set('trust proxy', parseInt(process.env.TRUST_PROXY || '0', 10));

app.use(cors({
  // Comma-separated list, e.g. http://localhost:3000,http://localhost:3001
  origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(',').map(s => s.trim()),
  methods: ['GET', 'POST'],
}));

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

/* ── Health check ── */
app.get('/health', (_req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

/* ── URL shortener routes ── */
app.use('/', urlRoutes);

/* ── 404 catch-all ── */
app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));

/* ── Global error handler ── */
app.use((err, _req, res, _next) => {
  // body-parser errors (invalid JSON, payload too large) carry a 4xx status
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({
      error: err.type === 'entity.parse.failed' ? 'Malformed JSON body.' : (err.message || 'Bad request.'),
    });
  }
  console.error('[Unhandled error]', err);
  res.status(500).json({ error: 'Unexpected server error.' });
});

/* ── Start ── */
async function start() {
  try {
    await initDb();
    const server = app.listen(PORT, () => {
      console.log(`[Server] Running on port ${PORT}`);
    });
    const shutdown = () => server.close(() => pool.end().then(() => process.exit(0)));
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[Server] Failed to start:', err.message);
    process.exit(1);
  }
}

start();