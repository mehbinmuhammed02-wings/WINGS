/**
 * Resolves the WINGS Express API base URL cleanly across local development and Vercel production:
 * - Local dev (`npm run dev`): uses VITE_API_BASE_URL if set, otherwise Vite's `/api` proxy -> http://localhost:5000/api
 * - Production (`vite build` / Vercel): uses VITE_API_BASE_URL (normalized to include `/api`, no trailing slash),
 *   with fallback to the deployed Render backend when VITE_API_BASE_URL is omitted.
 */
function resolveApiBase() {
  const raw = String(import.meta.env.VITE_API_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');

  if (raw) {
    if (/^https?:\/\//i.test(raw) && !raw.endsWith('/api')) {
      return `${raw}/api`;
    }
    return raw;
  }

  return import.meta.env.PROD
    ? 'https://wings-59sf.onrender.com/api'
    : '/api';
}

export const API_BASE = resolveApiBase();
export const IS_REMOTE_API = /^https?:\/\/(?!localhost|127\.0\.0\.1)/i.test(API_BASE);

async function parseJsonSafe(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: `Unexpected server response (${response.status})` };
  }
}

/**
 * Fetches backend API and SQLite connection health.
 */
export async function fetchSystemHealth() {
  const response = await fetch(`${API_BASE}/health`);
  const data = await parseJsonSafe(response);

  if (!response.ok) {
    throw new Error(data.message || `Backend responded with status ${response.status}`);
  }

  return data;
}

/**
 * Fetches stored P2P solar transactions from SQLite.
 */
export async function fetchTransactions(limit = 30) {
  const response = await fetch(`${API_BASE}/transactions?limit=${encodeURIComponent(limit)}`);
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.message || `Failed to fetch transactions (${response.status})`);
  }
  return data;
}

/**
 * Persists a validated P2P energy trade into SQLite via Express.
 */
export async function recordTransaction(payload) {
  const response = await fetch(`${API_BASE}/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(response);

  if (!response.ok) {
    throw new Error(data.message || `Failed to save transaction (${response.status})`);
  }

  return data;
}

/**
 * Deliberately clears saved SQLite demo ledger rows when confirmed by exhibitor.
 */
export async function clearDemoTransactions() {
  const response = await fetch(`${API_BASE}/transactions/demo-reset`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ confirm: 'CLEAR_DEMO_LEDGER' }),
  });
  const data = await parseJsonSafe(response);

  if (!response.ok) {
    throw new Error(data.message || `Failed to reset demo ledger (${response.status})`);
  }

  return data;
}
