/**
 * Initial 19 historical demo transactions preserved from backend/data/solar_trading.db
 * for one-time idempotent migration into a newly provisioned PostgreSQL database.
 */
export const INITIAL_DEMO_TRANSACTIONS = [
  { id: 1, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 18:19:52' },
  { id: 2, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 18:22:00' },
  { id: 3, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 18:22:02' },
  { id: 4, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 19:13:38' },
  { id: 5, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 19:13:49' },
  { id: 6, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 19:13:51' },
  { id: 7, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 19:13:53' },
  { id: 8, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 19:13:53' },
  { id: 9, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 19:13:56' },
  { id: 10, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 19:14:00' },
  { id: 11, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 19:14:01' },
  { id: 12, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 19:14:01' },
  { id: 13, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 19:14:01' },
  { id: 14, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 19:14:06' },
  { id: 15, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 19:14:22' },
  { id: 16, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 19:14:26' },
  { id: 17, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 19:14:36' },
  { id: 18, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 20:47:08' },
  { id: 20, seller_house: 'House A', buyer_house: 'House B', energy_kwh: 2, price_per_kwh: 6.5, total_cost: 13, status: 'COMPLETED', created_at: '2026-12-12 21:59:17' },
];
