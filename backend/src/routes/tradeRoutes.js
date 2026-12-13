import { Router } from 'express';
import {
  clearTransactions,
  createTransaction,
  findRecentDuplicateTransaction,
  listTransactions,
} from '../db/database.js';

const router = Router();
const VALID_HOUSES = new Set(['House A', 'House B', 'House C']);
const VALID_STATUSES = new Set(['COMPLETED', 'PENDING', 'SETTLED']);

function normalizeHouseName(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  for (const house of VALID_HOUSES) {
    if (house.toLowerCase() === trimmed.toLowerCase()) {
      return house;
    }
  }
  return '';
}

// List stored peer-to-peer solar transactions (newest first)
router.get('/transactions', async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 40, 1), 100);
    const rows = await listTransactions(limit);

    res.json({
      status: 'ok',
      count: rows.length,
      transactions: rows,
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Persist a validated peer-to-peer energy transaction
router.post('/transactions', async (req, res) => {
  try {
    const { seller_house, buyer_house, energy_kwh, price_per_kwh, status } = req.body || {};

    const seller = normalizeHouseName(seller_house);
    const buyer = normalizeHouseName(buyer_house);

    if (!seller || !buyer) {
      return res.status(400).json({
        status: 'error',
        message: 'Valid seller_house and buyer_house (House A, House B, or House C) are required.',
      });
    }

    if (seller.toLowerCase() === buyer.toLowerCase()) {
      return res.status(400).json({
        status: 'error',
        message: 'seller_house and buyer_house must be distinct houses.',
      });
    }

    const rawKwh = Number(energy_kwh);
    const rawRate = Number(price_per_kwh);
    if (
      !Number.isFinite(rawKwh) ||
      rawKwh <= 0 ||
      rawKwh > 500 ||
      !Number.isFinite(rawRate) ||
      rawRate < 0 ||
      rawRate > 100
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'Valid energy_kwh (0 < kWh <= 500) and price_per_kwh (0 <= ₹ <= 100) are required.',
      });
    }

    const kwh = Number(rawKwh.toFixed(2));
    const rate = Number(rawRate.toFixed(2));
    const totalCost = Number((kwh * rate).toFixed(2));
    const cleanStatus = typeof status === 'string' ? status.trim().toUpperCase() : 'COMPLETED';
    const txStatus = VALID_STATUSES.has(cleanStatus) ? cleanStatus : 'COMPLETED';

    // Guard against accidental duplicate double-click submissions within 1 second
    const recentDup = await findRecentDuplicateTransaction({ seller, buyer, kwh, rate });

    if (recentDup) {
      return res.status(409).json({
        status: 'error',
        message: 'Duplicate rapid transaction ignored. Please wait a moment before submitting again.',
      });
    }

    const { transaction, transactionCount } = await createTransaction({
      seller,
      buyer,
      kwh,
      rate,
      totalCost,
      status: txStatus,
    });

    return res.status(201).json({
      status: 'ok',
      transaction,
      transactionCount,
    });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
});

// Deliberate, confirmation-protected route to clear exhibition demo history (never called silently)
router.delete('/transactions/demo-reset', async (req, res) => {
  try {
    const confirmToken = req.body?.confirm || req.headers['x-confirm-reset'];
    if (confirmToken !== 'CLEAR_DEMO_LEDGER') {
      return res.status(400).json({
        status: 'error',
        message: 'Explicit confirmation token (confirm: "CLEAR_DEMO_LEDGER") is required.',
      });
    }

    const { deletedCount, transactionCount } = await clearTransactions();
    return res.json({
      status: 'ok',
      message: 'Exhibition transaction ledger cleared intentionally.',
      deletedCount,
      transactionCount,
    });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
});

export default router;
