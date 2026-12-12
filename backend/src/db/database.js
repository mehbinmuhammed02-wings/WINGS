import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../..');

// Resolve database file path (defaults to backend/data/solar_trading.db)
const configuredPath = process.env.DB_PATH || './data/solar_trading.db';
const dbPath = path.isAbsolute(configuredPath)
  ? configuredPath
  : path.resolve(backendRoot, configuredPath);

// Ensure the data directory exists before opening SQLite
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

// Open SQLite database using Node's built-in node:sqlite module
const db = new DatabaseSync(dbPath);

// Enable Write-Ahead Logging for safer concurrent reads/writes
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// Create the foundational transactions table for P2P energy trades
db.exec(`
  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_house TEXT NOT NULL,
    buyer_house TEXT NOT NULL,
    energy_kwh REAL NOT NULL CHECK (energy_kwh > 0),
    price_per_kwh REAL NOT NULL CHECK (price_per_kwh >= 0),
    total_cost REAL NOT NULL CHECK (total_cost >= 0),
    status TEXT NOT NULL DEFAULT 'COMPLETED',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

/**
 * Returns basic SQLite health and row count for API verification.
 */
export function getDatabaseStatus() {
  const row = db.prepare('SELECT COUNT(*) AS count FROM transactions').get();
  return {
    connected: true,
    engine: 'SQLite (node:sqlite)',
    databaseFile: path.basename(dbPath),
    transactionCount: row.count,
  };
}

export default db;
