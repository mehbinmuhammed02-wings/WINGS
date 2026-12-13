import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import express from 'express';
import cors from 'cors';
import healthRoutes from './routes/healthRoutes.js';
import tradeRoutes from './routes/tradeRoutes.js';
import { closeDatabase, getDatabaseStatus, initDatabase } from './db/database.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

function normalizeOrigin(value) {
  return String(value || '').trim().replace(/\/+$/, '');
}

const configuredOrigins = String(process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const ALLOWED_ORIGINS = new Set([
  'http://localhost:5173',
  'http://localhost:4173',
  'https://wings-cyan.vercel.app',
  ...configuredOrigins,
]);

// Allow requests from local Vite dev/preview servers and the deployed Vercel frontend
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || ALLOWED_ORIGINS.has(normalizeOrigin(origin))) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
  })
);

// Parse incoming JSON request bodies safely
app.use(express.json({ limit: '32kb' }));

// Mount API routes under /api
app.use('/api', healthRoutes);
app.use('/api', tradeRoutes);

// Friendly root response when someone visits the backend URL directly
app.get('/', (_req, res) => {
  res.json({
    project: 'Peer-to-Peer Solar Energy Trading System',
    message: 'Express backend is running. Check /api/health for database status.',
  });
});

// Structured 404 handler for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ status: 'error', message: 'API endpoint not found.' });
});

// Global JSON error-handling middleware (prevents raw HTML stack traces on malformed JSON or runtime errors)
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({
      status: 'error',
      message: 'Malformed JSON payload in request body.',
    });
  }
  const statusCode = Number(err?.status || err?.statusCode) || 500;
  return res.status(statusCode).json({
    status: 'error',
    message: err?.message || 'Internal server error.',
  });
});

async function startServer() {
  await initDatabase();
  const dbStatus = await getDatabaseStatus();

  const server = app.listen(PORT, () => {
    console.log(`Backend server running at http://localhost:${PORT}`);
    console.log(
      `${dbStatus.engine} ready (${dbStatus.databaseFile}, stored transactions: ${dbStatus.transactionCount})`
    );
  });

  const shutdown = async () => {
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((error) => {
  console.error('Failed to start WINGS backend:', error);
  process.exit(1);
});
