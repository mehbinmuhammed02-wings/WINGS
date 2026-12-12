import { Router } from 'express';
import { getDatabaseStatus } from '../db/database.js';

const router = Router();

// Health check endpoint to verify Express and SQLite are working together
router.get('/health', (_req, res) => {
  try {
    const database = getDatabaseStatus();
    res.json({
      status: 'ok',
      service: 'Peer-to-Peer Solar Energy Trading System API',
      stage: 'WINGS Microgrid & SQLite Settlement API',
      timestamp: new Date().toISOString(),
      database,
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
});

export default router;
