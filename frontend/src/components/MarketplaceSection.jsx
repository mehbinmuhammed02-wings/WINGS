import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Database,
  Trash2,
  TrendingDown,
} from 'lucide-react';
import {
  BorderTrail,
  ControlButton,
  RevealBlock,
  SegmentedControl,
  SpotlightCard,
  TechTooltip,
  ToggleSwitch,
} from './MotionPrimitives';
import {
  MaskedRevealHeading,
  ScrollFloatNumeral,
  ScrollRevealParagraph,
} from './KineticTypography';
import { HouseNodeIcon, IconFrame, TradeExchangeIcon } from './SolarIconSystem';
import { getSellerMaxDeliverableKwh } from '../hooks/useMicrogridSimulation';

const UTILITY_RATE_INR = 9.5;
const UTILITY_FEEDIN_INR = 3.5;

export default function MarketplaceSection({
  healthState,
  sim,
  derived,
  transactions,
  isRecording,
  actions,
}) {
  const [tradeMode, setTradeMode] = useState('buy');
  const [selectedPairId, setSelectedPairId] = useState('a-b');
  const [autoBestRate, setAutoBestRate] = useState(false);
  const [notice, setNotice] = useState(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [isClearingDb, setIsClearingDb] = useState(false);
  const reduceMotion = useReducedMotion();

  const houseAAvailKwh = useMemo(
    () => getSellerMaxDeliverableKwh('House A', sim, derived),
    [sim, derived]
  );
  const houseCAvailKwh = useMemo(
    () => getSellerMaxDeliverableKwh('House C', sim, derived),
    [sim, derived]
  );

  // Authentic corridor rates & real kWh energy reserves (zero artificial kW minimums)
  const pairs = useMemo(
    () => [
      {
        id: 'a-b',
        label: 'House A → House B',
        seller: 'House A',
        buyer: 'House B',
        rate: sim.pricePerKwh,
        maxAvailableKwh: houseAAvailKwh,
        buyerDemandKw: derived.bDeficitKw,
        sellerLiveExcessKw: derived.aExcessKw,
      },
      {
        id: 'a-c',
        label: 'House A → House C',
        seller: 'House A',
        buyer: 'House C',
        rate: Number(Math.max(4.0, sim.pricePerKwh - 0.3).toFixed(2)),
        maxAvailableKwh: houseAAvailKwh,
        buyerDemandKw: Number(Math.max(-derived.cNetKw, 0).toFixed(2)),
        sellerLiveExcessKw: derived.aExcessKw,
      },
      {
        id: 'c-b',
        label: 'House C → House B',
        seller: 'House C',
        buyer: 'House B',
        rate: Number(Math.min(9.0, sim.pricePerKwh + 0.25).toFixed(2)),
        maxAvailableKwh: houseCAvailKwh,
        buyerDemandKw: derived.bDeficitKw,
        sellerLiveExcessKw: Number(Math.max(derived.cNetKw, 0).toFixed(2)),
      },
    ],
    [sim.pricePerKwh, houseAAvailKwh, houseCAvailKwh, derived]
  );

  const selectedPair = pairs.find((p) => p.id === selectedPairId) || pairs[0];
  const isSellMode = tradeMode === 'sell';

  const handleModeChange = (nextMode) => {
    setTradeMode(nextMode);
    if (nextMode === 'sell') {
      // In Sell Mode, auto-focus a corridor whose seller actively has surplus/reserve
      const activeSellerPair =
        pairs.find((p) => p.sellerLiveExcessKw > 0) ||
        pairs.find((p) => p.maxAvailableKwh >= sim.requestedKwh) ||
        pairs[0];
      if (activeSellerPair) setSelectedPairId(activeSellerPair.id);
    }
  };

  const handleToggleBestRate = (enabled) => {
    setAutoBestRate(enabled);
    if (enabled) {
      const target = isSellMode
        ? pairs.reduce((best, curr) => (curr.rate > best.rate ? curr : best), pairs[0])
        : pairs.reduce((best, curr) => (curr.rate < best.rate ? curr : best), pairs[0]);
      setSelectedPairId(target.id);
    }
  };

  const energyKwh = sim.requestedKwh;
  const hasSufficientEnergy = energyKwh <= selectedPair.maxAvailableKwh;
  const canTrade = sim.p2pConnected && hasSufficientEnergy && !isRecording;

  const p2pCost = energyKwh * selectedPair.rate;
  const benchmarkCost = isSellMode
    ? energyKwh * UTILITY_FEEDIN_INR
    : energyKwh * UTILITY_RATE_INR;
  const benefitDelta = isSellMode ? p2pCost - benchmarkCost : benchmarkCost - p2pCost;
  const benefitPct =
    benchmarkCost > 0 ? Math.round((benefitDelta / benchmarkCost) * 100) : 0;

  const showNotice = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4800);
  };

  const handleExecuteTrade = async () => {
    const res = await actions.executeTrade({
      seller: selectedPair.seller,
      buyer: selectedPair.buyer,
      kwh: energyKwh,
      pricePerKwh: selectedPair.rate,
    });

    if (res?.ok) {
      const verb = isSellMode ? 'Sold' : 'Bought';
      const suffix = res.persisted
        ? `Persisted in SQLite (#${res.record.id})`
        : 'Recorded Locally (API Offline)';
      showNotice(
        res.persisted ? 'ok' : 'warn',
        `${verb} ${energyKwh.toFixed(1)} kWh (${selectedPair.label}) • ₹${p2pCost.toFixed(2)} — ${suffix}`
      );
    } else {
      showNotice('warn', res?.reason || 'Trade blocked — verify P2P link & seller kWh reserve.');
    }
  };

  const handleConfirmClearLedger = async () => {
    setIsClearingDb(true);
    try {
      const res = await actions.clearPersistedLedger();
      setConfirmClearOpen(false);
      showNotice(
        'ok',
        `Cleared ${res?.deletedCount ?? 0} saved SQLite ledger entries for fresh demo.`
      );
    } catch (err) {
      showNotice('warn', err?.message || 'Could not reset SQLite ledger.');
    } finally {
      setIsClearingDb(false);
    }
  };

  return (
    <section id="marketplace" className="scroll-mt-24">
      <div className="relative mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="relative">
          <ScrollFloatNumeral
            numeral="04"
            className="absolute -left-2 -top-10 text-[5.5rem] sm:-top-14 sm:text-[7.5rem]"
          />
          <span className="relative font-mono text-xs uppercase tracking-[0.24em] text-teal">
            WINGS // Local Energy Exchange
          </span>
          <MaskedRevealHeading
            text="Peer-to-Peer Marketplace"
            className="relative mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-warmWhite sm:text-5xl"
          />
          <ScrollRevealParagraph className="mt-2 max-w-xl text-sm text-mutedGrey">
            Execute live simulated P2P trades (example: 2.0 kWh @ ₹6.50/kWh = ₹13.00) synced with
            the 3D Smart Neighbourhood and recorded directly into SQLite.
          </ScrollRevealParagraph>
        </div>

        <div className="flex flex-col items-start gap-4 sm:items-end">
          <div className="flex items-baseline gap-3 font-mono">
            <span className="text-xs uppercase tracking-[0.18em] text-mutedGrey">
              {isSellMode ? 'Producer P2P Tariff' : 'Buyer P2P Rate'}
            </span>
            <span className="font-display text-3xl font-extrabold tabular-nums text-softCyan sm:text-4xl">
              ₹{selectedPair.rate.toFixed(2)}
            </span>
            <span className="text-xs text-mutedGrey">
              {isSellMode
                ? `vs ₹${UTILITY_FEEDIN_INR.toFixed(2)} grid feed-in`
                : `vs ₹${UTILITY_RATE_INR.toFixed(2)} grid tariff`}
            </span>
          </div>

          <SegmentedControl
            layoutGroupId="market-action-mode"
            value={tradeMode}
            onChange={handleModeChange}
            tone={tradeMode === 'buy' ? 'teal' : 'amber'}
            options={[
              { value: 'buy', label: 'BUY ENERGY' },
              { value: 'sell', label: 'SELL ENERGY' },
            ]}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <RevealBlock delay={0.08} className="lg:col-span-7">
          <SpotlightCard className="chamfer-panel p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slateBlue/60 pb-4">
              <div className="flex items-center gap-3">
                <IconFrame tone={tradeMode === 'buy' ? 'teal' : 'amber'}>
                  <TradeExchangeIcon className="h-5 w-5" />
                </IconFrame>
                <div>
                  <h3 className="font-display text-lg font-semibold text-warmWhite">
                    {isSellMode ? 'Dispatch Producer Surplus' : 'Acquire Local Solar Surplus'}
                  </h3>
                  <p className="font-mono text-xs text-mutedGrey">
                    {isSellMode
                      ? 'Export surplus solar/BESS kWh directly to neighbouring consumers above feed-in rates'
                      : 'Select corridor, adjust requested kWh, and execute verified P2P settlement'}
                  </p>
                </div>
              </div>
              <TechTooltip
                label={
                  isSellMode
                    ? 'Utility grid feed-in pays only ₹3.50/kWh'
                    : 'Utility grid consumer tariff is ₹9.50/kWh'
                }
              >
                <span className="cursor-help rounded border border-slateBlue bg-midnightGraphite/80 px-2.5 py-1 font-mono text-[11px] text-mutedGrey">
                  {isSellMode
                    ? `Grid Feed-In: ₹${UTILITY_FEEDIN_INR.toFixed(2)}/kWh`
                    : `Grid Tariff: ₹${UTILITY_RATE_INR.toFixed(2)}/kWh`}
                </span>
              </TechTooltip>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {pairs.map((pair) => {
                const active = selectedPair.id === pair.id;
                const depleted = pair.maxAvailableKwh < 0.5;
                return (
                  <button
                    key={pair.id}
                    type="button"
                    onClick={() => {
                      setSelectedPairId(pair.id);
                      if (autoBestRate) setAutoBestRate(false);
                    }}
                    className={`group relative flex flex-col overflow-hidden rounded-lg border text-left transition-all active:scale-[0.98] ${
                      active
                        ? 'border-teal/70 bg-slateBlue/55 shadow-tealSoft'
                        : 'border-slateBlue/60 bg-midnightGraphite/70 hover:border-softCyan/45'
                    }`}
                  >
                    {active && <BorderTrail color={isSellMode ? '#F4B942' : '#29C7B7'} />}
                    <div className="flex w-full items-center justify-between border-b border-slateBlue/60 bg-deepNavy/85 px-3 py-2 font-mono text-[11px]">
                      <span className="flex items-center gap-1.5 text-warmWhite">
                        <HouseNodeIcon className="h-3.5 w-3.5 text-solarAmber" />
                        {pair.label}
                      </span>
                      <span
                        className={
                          depleted
                            ? 'text-red-400'
                            : active
                              ? 'text-softCyan'
                              : 'text-mutedGrey'
                        }
                      >
                        {pair.maxAvailableKwh.toFixed(1)} kWh
                      </span>
                    </div>
                    <div className="px-3 py-2.5">
                      <p className="font-display text-lg font-bold tabular-nums text-warmWhite transition-colors group-hover:text-softCyan">
                        ₹{pair.rate.toFixed(2)}
                        <span className="ml-1 font-mono text-[11px] font-normal text-mutedGrey">
                          /kWh
                        </span>
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-mutedGrey">
                        {isSellMode
                          ? `Surplus: ${pair.sellerLiveExcessKw.toFixed(1)} kW`
                          : `Demand: ${pair.buyerDemandKw.toFixed(1)} kW`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Volume & Configurable Tariff Sliders */}
            <div className="mt-5 space-y-4 rounded-lg border border-slateBlue/60 bg-midnightGraphite/70 p-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
                  <label htmlFor="kwh-slider" className="text-mutedGrey">
                    Requested Energy ({selectedPair.label})
                  </label>
                  <div className="flex items-center gap-4">
                    <ToggleSwitch
                      id="auto-best-rate"
                      checked={autoBestRate}
                      onChange={handleToggleBestRate}
                      label={isSellMode ? 'Highest Seller Return' : 'Lowest Buyer Tariff'}
                    />
                    <span className="text-base font-semibold tabular-nums text-solarAmber">
                      {energyKwh.toFixed(1)} kWh
                    </span>
                  </div>
                </div>
                <input
                  id="kwh-slider"
                  type="range"
                  min="0.5"
                  max="8"
                  step="0.5"
                  value={energyKwh}
                  onChange={(e) => actions.setRequestedKwh(e.target.value)}
                  className="mt-2.5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slateBlue accent-solarAmber"
                />
                <div className="mt-1.5 flex items-center justify-between font-mono text-[10.5px]">
                  <span className="text-mutedGrey">
                    {selectedPair.seller} Reserve: {selectedPair.maxAvailableKwh.toFixed(2)} kWh
                  </span>
                  {!hasSufficientEnergy && (
                    <span className="text-red-400">
                      Exceeds available seller energy ({selectedPair.maxAvailableKwh.toFixed(2)} kWh max)
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between font-mono text-xs">
                  <label htmlFor="price-slider" className="text-mutedGrey">
                    Base Agreed Price (₹/kWh)
                  </label>
                  <span className="text-sm font-semibold tabular-nums text-softCyan">
                    ₹{sim.pricePerKwh.toFixed(2)} / kWh
                  </span>
                </div>
                <input
                  id="price-slider"
                  type="range"
                  min="4.0"
                  max="9.0"
                  step="0.25"
                  value={sim.pricePerKwh}
                  onChange={(e) => actions.setPricePerKwh(e.target.value)}
                  className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slateBlue accent-teal"
                />
              </div>
            </div>

            {/* Comparison Bars */}
            <div className="mt-5 space-y-3.5">
              <div>
                <div className="mb-1.5 flex justify-between font-mono text-xs">
                  <span className="text-softCyan">
                    {isSellMode
                      ? `P2P Export Earnings (${selectedPair.seller})`
                      : `Local P2P (${selectedPair.seller} → ${selectedPair.buyer})`}
                  </span>
                  <span className="font-semibold tabular-nums text-warmWhite">
                    ₹{p2pCost.toFixed(2)}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-sm bg-midnightGraphite">
                  <motion.div
                    initial={false}
                    animate={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (isSellMode
                            ? p2pCost / Math.max(p2pCost, benchmarkCost, 1)
                            : p2pCost / Math.max(benchmarkCost, 1)) * 100
                        )
                      )}%`,
                    }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 220, damping: 26 }
                    }
                    className={`h-full rounded-sm ${
                      isSellMode
                        ? 'bg-gradient-to-r from-solarAmber to-teal'
                        : 'bg-gradient-to-r from-teal to-softCyan'
                    }`}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex justify-between font-mono text-xs">
                  <span className="text-mutedGrey">
                    {isSellMode
                      ? 'Utility Feed-In Reference (₹3.50/kWh)'
                      : 'Utility Grid Reference (₹9.50/kWh)'}
                  </span>
                  <span className="tabular-nums text-mutedGrey">₹{benchmarkCost.toFixed(2)}</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-sm bg-midnightGraphite">
                  <div
                    className="h-full rounded-sm bg-slateBlue"
                    style={{
                      width: isSellMode
                        ? `${Math.min(100, Math.round((benchmarkCost / Math.max(p2pCost, 1)) * 100))}%`
                        : '100%',
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slateBlue/60 pt-5">
              <div className="flex items-center gap-2 font-mono text-xs text-softCyan">
                <TrendingDown className="h-4 w-4 text-teal" strokeWidth={1.75} />
                <span className="tabular-nums">
                  {isSellMode ? 'Earn extra ' : 'Save '}
                  <strong>₹{benefitDelta.toFixed(2)}</strong> ({benefitPct}% vs.{' '}
                  {isSellMode ? 'feed-in' : 'grid'})
                </span>
              </div>

              <ControlButton
                variant={tradeMode === 'buy' ? 'buy' : 'sell'}
                loading={isRecording}
                disabled={!canTrade}
                onClick={handleExecuteTrade}
              >
                {tradeMode === 'buy' ? (
                  <>
                    <ArrowDownLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>BUY ENERGY</span>
                  </>
                ) : (
                  <>
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>SELL ENERGY</span>
                  </>
                )}
              </ControlButton>
            </div>

            <AnimatePresence>
              {notice && (
                <motion.div
                  initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                  className={`mt-4 flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 font-mono text-xs ${
                    notice.type === 'warn'
                      ? 'border-solarAmber/50 bg-solarAmber/15 text-solarAmber'
                      : 'border-teal/45 bg-teal/15 text-softCyan'
                  }`}
                >
                  {notice.type === 'warn' ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-solarAmber" strokeWidth={1.75} />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-teal" strokeWidth={1.75} />
                  )}
                  <span>{notice.text}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </SpotlightCard>
        </RevealBlock>

        <RevealBlock delay={0.14} className="lg:col-span-5">
          <div className="ledger-sheet flex h-full flex-col justify-between rounded-lg p-6">
            <div>
              <div className="flex items-center justify-between border-b border-slateBlue/60 pb-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-warmWhite">
                    Live SQLite Transaction Ledger
                  </h3>
                  <p className="font-mono text-[11px] text-mutedGrey">
                    Real-time persistence in <code className="text-softCyan">solar_trading.db</code>
                  </p>
                </div>
                <IconFrame tone="cyan" size="sm">
                  <Database className="h-4 w-4" />
                </IconFrame>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left font-mono text-xs">
                  <thead>
                    <tr className="border-b border-slateBlue/60 text-[10px] uppercase tracking-[0.16em] text-mutedGrey">
                      <th className="pb-2.5 pr-2">Ref</th>
                      <th className="pb-2.5 pr-2">Route</th>
                      <th className="pb-2.5 pr-2 text-right">kWh</th>
                      <th className="pb-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slateBlue/45 tabular-nums">
                    <AnimatePresence initial={false}>
                      {transactions.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-5 text-center text-mutedGrey">
                            No transactions recorded. Execute a trade to populate SQLite.
                          </td>
                        </tr>
                      ) : (
                        transactions.slice(0, 6).map((row) => (
                          <motion.tr
                            key={row.id}
                            initial={reduceMotion ? false : { opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={reduceMotion ? undefined : { opacity: 0 }}
                            transition={{ duration: 0.25 }}
                            className="group transition-colors hover:bg-slateBlue/25"
                          >
                            <td className="py-2.5 pr-2 text-mutedGrey">#{row.id}</td>
                            <td className="py-2.5 pr-2">
                              <span className="block text-warmWhite transition-colors group-hover:text-softCyan">
                                {row.seller_house} → {row.buyer_house}
                              </span>
                              <span
                                className={`text-[10px] ${
                                  row.localOnly ? 'text-solarAmber' : 'text-teal'
                                }`}
                              >
                                {row.status} • ₹{Number(row.price_per_kwh).toFixed(2)}/kWh
                              </span>
                            </td>
                            <td className="py-2.5 pr-2 text-right text-softCyan">
                              {Number(row.energy_kwh).toFixed(1)}
                            </td>
                            <td className="py-2.5 text-right font-semibold text-warmWhite">
                              ₹{Number(row.total_cost).toFixed(2)}
                            </td>
                          </motion.tr>
                        ))
                      )}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-5 space-y-2 border-t border-slateBlue/60 pt-4 font-mono text-xs">
              <div className="flex items-center justify-between text-mutedGrey">
                <span>SQLite File</span>
                <span className="text-softCyan">
                  {healthState.data?.database?.databaseFile || 'solar_trading.db'}
                </span>
              </div>
              <div className="flex items-center justify-between text-mutedGrey">
                <span>Active Ledger Entries</span>
                <span className="font-semibold tabular-nums text-teal">
                  {transactions.length} records
                </span>
              </div>

              {/* Deliberate Protected Exhibition Reset Control (requires 2-click confirmation) */}
              {healthState.connected && transactions.length > 0 && (
                <div className="pt-2">
                  {!confirmClearOpen ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClearOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded border border-white/10 bg-midnightGraphite/70 px-2.5 py-1 text-[10.5px] text-mutedGrey hover:border-solarAmber/50 hover:text-solarAmber transition"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Clear Demo DB History...</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-red-400/45 bg-red-500/10 px-2.5 py-1.5 text-[10.5px]">
                      <span className="text-red-200">Delete all saved SQLite trades?</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isClearingDb}
                          onClick={handleConfirmClearLedger}
                          className="rounded bg-red-500/80 px-2 py-0.5 font-semibold text-white hover:bg-red-500 disabled:opacity-50"
                        >
                          {isClearingDb ? 'Clearing...' : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearOpen(false)}
                          className="rounded border border-white/15 px-2 py-0.5 text-mutedGrey hover:text-warmWhite"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}
