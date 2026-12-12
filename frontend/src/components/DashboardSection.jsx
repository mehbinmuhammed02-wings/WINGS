import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Database, Info, Server } from 'lucide-react';
import {
  AnimatedCounter,
  RevealBlock,
  SegmentedControl,
  SpotlightCard,
  TechTooltip,
} from './MotionPrimitives';
import {
  MaskedRevealHeading,
  ScrollFloatNumeral,
  ScrollRevealParagraph,
} from './KineticTypography';
import {
  AnalyticsPulseIcon,
  BatteryStorageIcon,
  HouseNodeIcon,
  IconFrame,
  SmartMeterIcon,
  SolarSunIcon,
} from './SolarIconSystem';

function buildSvgPath(points, key, width, height, padL, padR, padT, padB, maxVal) {
  const usableW = width - padL - padR;
  const usableH = height - padT - padB;

  return points
    .map((pt, index) => {
      const clamped = Math.min(Math.max(pt[key], 0), maxVal);
      const x = padL + (index / (points.length - 1)) * usableW;
      const y = height - padB - (clamped / maxVal) * usableH;
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

export default function DashboardSection({
  healthState,
  sim,
  derived,
  houseRows,
  hardwareReadings,
  transactions,
  chartHistory = [],
}) {
  const [mode, setMode] = useState('live');
  const [selectedIdx, setSelectedIdx] = useState(5);
  const [showPrimary, setShowPrimary] = useState(true);
  const [showSecondary, setShowSecondary] = useState(true);
  const reduceMotion = useReducedMotion();

  const totalSolarKw = Number((derived.aGen + derived.cGen).toFixed(1));
  const totalLoadKw = Number((derived.aLoad + derived.bLoad + derived.cLoad).toFixed(1));

  // Single non-overlapping source of truth: sum seller exports for current active session (exact match to settled kWh)
  const sessionTradedKwh = useMemo(
    () => Number((sim.houseA.exportedKwh + sim.houseC.exportedKwh).toFixed(2)),
    [sim.houseA.exportedKwh, sim.houseC.exportedKwh]
  );

  const totalLedgerKwh = useMemo(
    () =>
      Number(
        transactions.reduce((acc, row) => acc + Number(row.energy_kwh || 0), 0).toFixed(2)
      ),
    [transactions]
  );

  const totalRevenueInr = useMemo(
    () =>
      Number(
        transactions
          .reduce((acc, row) => acc + Number(row.total_cost || 0), 0)
          .toFixed(2)
      ),
    [transactions]
  );

  // Live time-series history buffered from simulation ticks (no static retro-scaling of historical samples)
  const chartModes = useMemo(() => {
    const samples =
      chartHistory.length >= 2
        ? chartHistory
        : [
            {
              label: 'INIT',
              solarKw: totalSolarKw,
              loadKw: totalLoadKw,
              houseABattPct: Math.round(sim.houseA.batteryPct),
              houseCBattPct: Math.round(sim.houseC.batteryPct),
              p2pFlowKw: derived.activeP2pFlowKw,
              gridImportKw: derived.gridImportKw,
            },
            {
              label: 'LIVE',
              solarKw: totalSolarKw,
              loadKw: totalLoadKw,
              houseABattPct: Math.round(sim.houseA.batteryPct),
              houseCBattPct: Math.round(sim.houseC.batteryPct),
              p2pFlowKw: derived.activeP2pFlowKw,
              gridImportKw: derived.gridImportKw,
            },
          ];

    return {
      live: {
        label: 'Solar vs Consumption',
        unit: 'kW',
        maxVal: 12,
        ticks: [0, 3, 6, 9, 12],
        primaryLabel: 'Solar Output (kW)',
        secondaryLabel: 'Load Demand (kW)',
        primaryColor: '#F4B942',
        secondaryColor: '#29C7B7',
        kpi1: { label: 'Solar Output', value: totalSolarKw, decimals: 1, suffix: ' kW' },
        kpi2: { label: 'Active Load', value: totalLoadKw, decimals: 1, suffix: ' kW' },
        kpi3: { label: 'P2P Dispatch', value: derived.activeP2pFlowKw, decimals: 2, suffix: ' kW' },
        points: samples.map((pt) => ({
          hour: pt.label,
          primary: pt.solarKw,
          secondary: pt.loadKw,
        })),
      },
      battery: {
        label: 'Battery SoC History',
        unit: '%',
        maxVal: 100,
        ticks: [0, 25, 50, 75, 100],
        primaryLabel: 'House A LFP (%)',
        secondaryLabel: 'House C Prosumer (%)',
        primaryColor: '#9B72FF',
        secondaryColor: '#83E5DE',
        kpi1: { label: 'House A SoC', value: Math.round(sim.houseA.batteryPct), decimals: 0, suffix: '%' },
        kpi2: { label: 'Stored Reserve', value: derived.aStoredKwh, decimals: 1, suffix: ' kWh' },
        kpi3: { label: 'House C SoC', value: Math.round(sim.houseC.batteryPct), decimals: 0, suffix: '%' },
        points: samples.map((pt) => ({
          hour: pt.label,
          primary: pt.houseABattPct,
          secondary: pt.houseCBattPct,
        })),
      },
      grid: {
        label: 'Imports vs Exports',
        unit: 'kW',
        maxVal: 10,
        ticks: [0, 2.5, 5, 7.5, 10],
        primaryLabel: 'P2P Export (kW)',
        secondaryLabel: 'Grid Import (kW)',
        primaryColor: '#22E58A',
        secondaryColor: '#E05252',
        kpi1: { label: 'P2P Active Flow', value: derived.activeP2pFlowKw, decimals: 2, suffix: ' kW' },
        kpi2: { label: 'Grid Import', value: derived.gridImportKw, decimals: 2, suffix: ' kW' },
        kpi3: { label: 'P2P Tariff', value: sim.pricePerKwh, decimals: 2, suffix: ' ₹/kWh' },
        points: samples.map((pt) => ({
          hour: pt.label,
          primary: pt.p2pFlowKw,
          secondary: pt.gridImportKw,
        })),
      },
    };
  }, [chartHistory, sim, derived, totalSolarKw, totalLoadKw]);

  const current = chartModes[mode] || chartModes.live;
  const selectedPoint = current.points[selectedIdx] ?? current.points[current.points.length - 1];

  const svgW = 560;
  const svgH = 228;
  const padL = 38;
  const padR = 20;
  const padT = 22;
  const padB = 28;
  const maxVal = current.maxVal;

  const primaryPath = buildSvgPath(current.points, 'primary', svgW, svgH, padL, padR, padT, padB, maxVal);
  const secondaryPath = buildSvgPath(
    current.points,
    'secondary',
    svgW,
    svgH,
    padL,
    padR,
    padT,
    padB,
    maxVal
  );
  const primaryArea = `${primaryPath} L ${svgW - padR} ${svgH - padB} L ${padL} ${svgH - padB} Z`;
  const secondaryArea = `${secondaryPath} L ${svgW - padR} ${svgH - padB} L ${padL} ${svgH - padB} Z`;

  const selectedX = padL + (selectedIdx / (current.points.length - 1)) * (svgW - padL - padR);
  const selectedY =
    svgH - padB - (Math.min(selectedPoint.primary, maxVal) / maxVal) * (svgH - padT - padB);
  const tooltipLeftPct = Math.min(Math.max((selectedX / svgW) * 100, 18), 78);
  const lastUpdatedStr = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <section id="dashboard" className="scroll-mt-24 space-y-6">
      {/* Header */}
      <div className="relative mb-6 flex flex-wrap items-end justify-between gap-6">
        <div className="relative">
          <ScrollFloatNumeral
            numeral="03"
            className="absolute -left-2 -top-10 text-[5.5rem] sm:-top-14 sm:text-[7.5rem]"
          />
          <span className="relative font-mono text-xs uppercase tracking-[0.24em] text-softCyan">
            WINGS // Live Telemetry Console
          </span>
          <MaskedRevealHeading
            text="Microgrid Analytics & Hardware State"
            className="relative mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-warmWhite sm:text-5xl"
          />
          <ScrollRevealParagraph className="mt-2 max-w-2xl text-sm text-mutedGrey">
            Unified simulation state synchronized in real time with the 3D Smart Neighbourhood,
            House A ESP32 bench sensors (simulated telemetry), and the SQLite transaction database.
          </ScrollRevealParagraph>
        </div>

        <div className="flex flex-col items-start gap-4 sm:items-end">
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-mutedGrey">
              Session P2P Shared
            </span>
            <span className="font-display text-3xl font-extrabold tracking-tight text-teal sm:text-4xl">
              <AnimatedCounter value={sessionTradedKwh} decimals={2} suffix=" kWh" />
            </span>
          </div>

          <SegmentedControl
            layoutGroupId="dashboard-cycle"
            value={mode}
            onChange={setMode}
            tone={mode === 'battery' ? 'teal' : 'amber'}
            options={[
              { value: 'live', label: 'Solar vs Load' },
              { value: 'battery', label: 'Battery SoC' },
              { value: 'grid', label: 'Imports / Exports' },
            ]}
          />
        </div>
      </div>

      {/* Charts + House Balance + Backend Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        <RevealBlock delay={0.08} className="lg:col-span-7">
          <SpotlightCard className="chamfer-panel h-full p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slateBlue/60 pb-4">
              <div className="flex items-center gap-3">
                <IconFrame tone={mode === 'battery' ? 'teal' : 'amber'}>
                  <AnalyticsPulseIcon className="h-5 w-5" />
                </IconFrame>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-lg font-semibold text-warmWhite">
                      {current.label}
                    </h3>
                    <TechTooltip label="Synchronized live with the 3D scene simulation state">
                      <span className="inline-flex cursor-help items-center gap-1 rounded border border-slateBlue bg-deepNavy/85 px-1.5 py-0.5 font-mono text-[10px] text-softCyan">
                        <Info className="h-3 w-3 text-teal" strokeWidth={1.65} />
                        SIMULATED TELEMETRY
                      </span>
                    </TechTooltip>
                  </div>
                  <p className="font-mono text-xs text-mutedGrey">
                    Hover or tap timestamps to compare instantaneous kW / battery %
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setShowPrimary((prev) => (prev && !showSecondary ? true : !prev))}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 transition ${
                    showPrimary
                      ? 'border-solarAmber/45 bg-solarAmber/10 text-warmWhite'
                      : 'border-slateBlue text-mutedGrey/50'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: current.primaryColor }}
                  />
                  {current.primaryLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSecondary((prev) => (prev && !showPrimary ? true : !prev))}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 transition ${
                    showSecondary
                      ? 'border-teal/45 bg-teal/10 text-softCyan'
                      : 'border-slateBlue text-mutedGrey/50'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: current.secondaryColor }}
                  />
                  {current.secondaryLabel}
                </button>
              </div>
            </div>

            {/* KPI Strip */}
            <div className="mt-5 grid grid-cols-3 divide-x divide-slateBlue/60 rounded-lg border border-slateBlue/60 bg-midnightGraphite/65">
              <div className="p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mutedGrey">
                  {current.kpi1.label}
                </p>
                <p
                  className="mt-1 font-display text-xl font-bold sm:text-2xl"
                  style={{ color: current.primaryColor }}
                >
                  <AnimatedCounter
                    value={current.kpi1.value}
                    decimals={current.kpi1.decimals}
                    suffix={current.kpi1.suffix}
                  />
                </p>
              </div>
              <div className="p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mutedGrey">
                  {current.kpi2.label}
                </p>
                <p className="mt-1 font-display text-xl font-bold text-softCyan sm:text-2xl">
                  <AnimatedCounter
                    value={current.kpi2.value}
                    decimals={current.kpi2.decimals}
                    suffix={current.kpi2.suffix}
                  />
                </p>
              </div>
              <div className="p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mutedGrey">
                  {current.kpi3.label}
                </p>
                <p className="mt-1 font-display text-xl font-bold text-teal sm:text-2xl">
                  <AnimatedCounter
                    value={current.kpi3.value}
                    decimals={current.kpi3.decimals}
                    suffix={current.kpi3.suffix}
                  />
                </p>
              </div>
            </div>

            {/* SVG Multi-Series Chart */}
            <div className="relative mt-5 rounded-lg border border-slateBlue/60 bg-midnightGraphite/80 p-4 pt-12">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${mode}-${selectedIdx}`}
                  initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  style={{ left: `${tooltipLeftPct}%` }}
                  className="pointer-events-none absolute top-2.5 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-softCyan/40 bg-deepNavy/95 px-2.5 py-1.5 font-mono text-[11px] shadow-studio backdrop-blur-md"
                >
                  <span className="text-warmWhite">{selectedPoint.hour}</span>
                  <span className="mx-1.5 text-slateBlue">|</span>
                  <span style={{ color: current.primaryColor }}>
                    {selectedPoint.primary}
                    {current.unit}
                  </span>
                  <span className="mx-1.5 text-slateBlue">•</span>
                  <span className="text-softCyan">
                    {selectedPoint.secondary}
                    {current.unit}
                  </span>
                </motion.div>
              </AnimatePresence>

              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="h-52 w-full overflow-visible sm:h-56"
                role="img"
                aria-label="Live simulated microgrid telemetry chart"
              >
                <defs>
                  <linearGradient id="primaryAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={current.primaryColor} stopOpacity="0.24" />
                    <stop offset="100%" stopColor={current.primaryColor} stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="secondaryAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={current.secondaryColor} stopOpacity="0.2" />
                    <stop offset="100%" stopColor={current.secondaryColor} stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {current.ticks.map((tick) => {
                  const y = svgH - padB - (tick / maxVal) * (svgH - padT - padB);
                  return (
                    <g key={tick}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={svgW - padR}
                        y2={y}
                        stroke="rgba(170, 183, 194, 0.14)"
                        strokeDasharray="3 5"
                      />
                      <text
                        x={padL - 8}
                        y={y + 3}
                        textAnchor="end"
                        fill="#AAB7C2"
                        fontSize="10"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}

                {showPrimary && (
                  <>
                    <path d={primaryArea} fill="url(#primaryAreaGrad)" />
                    <path
                      d={primaryPath}
                      fill="none"
                      stroke={current.primaryColor}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                )}

                {showSecondary && (
                  <>
                    <path d={secondaryArea} fill="url(#secondaryAreaGrad)" />
                    <path
                      d={secondaryPath}
                      fill="none"
                      stroke={current.secondaryColor}
                      strokeWidth="2.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                )}

                <line
                  x1={selectedX}
                  y1={padT}
                  x2={selectedX}
                  y2={svgH - padB}
                  stroke="rgba(131, 229, 222, 0.35)"
                />
                {showPrimary && (
                  <circle cx={selectedX} cy={selectedY} r="9" fill="rgba(244, 185, 66, 0.16)" />
                )}

                {current.points.map((pt, index) => {
                  const x = padL + (index / (current.points.length - 1)) * (svgW - padL - padR);
                  const yPrimary =
                    svgH - padB - (Math.min(pt.primary, maxVal) / maxVal) * (svgH - padT - padB);
                  const ySecondary =
                    svgH - padB - (Math.min(pt.secondary, maxVal) / maxVal) * (svgH - padT - padB);
                  const active = selectedIdx === index;

                  return (
                    <g
                      key={pt.hour}
                      className="cursor-pointer"
                      onMouseEnter={() => setSelectedIdx(index)}
                      onClick={() => setSelectedIdx(index)}
                    >
                      <rect
                        x={x - 24}
                        y={padT}
                        width="48"
                        height={svgH - padT - padB}
                        fill="transparent"
                      />
                      {showPrimary && (
                        <circle
                          cx={x}
                          cy={yPrimary}
                          r={active ? 5.5 : 3.5}
                          fill={current.primaryColor}
                          stroke="#101820"
                          strokeWidth="1.5"
                        />
                      )}
                      {showSecondary && (
                        <circle
                          cx={x}
                          cy={ySecondary}
                          r={active ? 5.5 : 3.5}
                          fill={current.secondaryColor}
                          stroke="#101820"
                          strokeWidth="1.5"
                        />
                      )}
                      <text
                        x={x}
                        y={svgH - 6}
                        textAnchor="middle"
                        fill={active ? '#F4B942' : '#AAB7C2'}
                        fontSize="10"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {pt.hour}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Unified House Balance Comparison */}
            <div className="mt-5 rounded-lg border border-slateBlue/60 bg-midnightGraphite/65 p-4">
              <div className="mb-3 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-mutedGrey">
                <span>House-Wise Solar vs Consumption</span>
                <span>Live Simulated kW</span>
              </div>
              <div className="space-y-2.5">
                {houseRows.map((house) => (
                  <div key={house.id} className="grid grid-cols-12 items-center gap-3 text-xs">
                    <span className="col-span-3 font-mono text-warmWhite">{house.id}</span>
                    <div className="col-span-6 space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-deepNavy">
                        <div
                          style={{ width: `${Math.min(100, Math.round((house.solarKw / 6.0) * 100))}%` }}
                          className="h-full rounded-full bg-solarAmber transition-all duration-300"
                        />
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-deepNavy">
                        <div
                          style={{
                            width: `${Math.min(100, Math.round((house.consumptionKw / 6.0) * 100))}%`,
                          }}
                          className="h-full rounded-full bg-teal transition-all duration-300"
                        />
                      </div>
                    </div>
                    <span className="col-span-3 text-right font-mono text-[11px] tabular-nums text-mutedGrey">
                      {house.solarKw.toFixed(1)} / {house.consumptionKw.toFixed(1)} kW
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </SpotlightCard>
        </RevealBlock>

        {/* Right: Quick Node Summary + Trading Totals + SQLite Health */}
        <RevealBlock delay={0.14} className="space-y-6 lg:col-span-5">
          <div className="ledger-sheet rounded-lg p-6">
            <div className="flex items-center justify-between border-b border-slateBlue/60 pb-4">
              <div className="flex items-center gap-2.5">
                <IconFrame tone="teal" size="sm">
                  <SmartMeterIcon className="h-4 w-4" />
                </IconFrame>
                <h3 className="font-display text-lg font-semibold text-warmWhite">
                  3-House Live Microgrid Summary
                </h3>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-mutedGrey">
                Simulated Units
              </span>
            </div>

            <div className="mt-2 divide-y divide-slateBlue/50">
              {houseRows.map((house) => (
                <div
                  key={house.id}
                  className="flex items-center justify-between py-3.5 transition-colors hover:bg-slateBlue/20"
                >
                  <div className="flex items-center gap-3">
                    <IconFrame
                      tone={
                        house.id === 'House A' ? 'amber' : house.id === 'House B' ? 'teal' : 'cyan'
                      }
                      size="sm"
                    >
                      <HouseNodeIcon className="h-4 w-4" />
                    </IconFrame>
                    <div>
                      <p className="font-display text-sm font-semibold text-warmWhite">{house.id}</p>
                      <p className="font-mono text-[10.5px] text-mutedGrey">
                        {house.role} • {house.status}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3.5 font-mono text-xs tabular-nums">
                    <span className="flex items-center gap-1 text-solarAmber">
                      <SolarSunIcon className="h-3.5 w-3.5" /> {house.solarKw.toFixed(1)}kW
                    </span>
                    <span className="flex items-center gap-1 text-softCyan">
                      <BatteryStorageIcon className="h-3.5 w-3.5" /> {house.batteryPct}%
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slateBlue/60 pt-4 font-mono text-xs">
              <div className="rounded-lg bg-midnightGraphite/70 p-3 border border-slateBlue/50">
                <span className="text-[10px] uppercase text-mutedGrey">P2P Tariff Rate</span>
                <p className="mt-1 text-base font-bold text-solarAmber">
                  ₹{sim.pricePerKwh.toFixed(2)}/kWh
                </p>
              </div>
              <div className="rounded-lg bg-midnightGraphite/70 p-3 border border-slateBlue/50">
                <span className="text-[10px] uppercase text-mutedGrey">Ledger Volume ({totalLedgerKwh.toFixed(1)} kWh)</span>
                <p className="mt-1 text-base font-bold text-softCyan">₹{totalRevenueInr.toFixed(2)}</p>
              </div>
            </div>
          </div>

          <SpotlightCard className="surface-metal rounded-xl p-6">
            <div className="flex items-center justify-between border-b border-slateBlue/60 pb-4">
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-mutedGrey">
                Backend API &amp; SQLite Database
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-mono text-[11px] ${
                  healthState.connected
                    ? 'border-teal/45 bg-teal/15 text-softCyan'
                    : 'border-solarAmber/45 bg-solarAmber/15 text-solarAmber'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    healthState.connected ? 'animate-pulse bg-teal' : 'bg-solarAmber'
                  }`}
                />
                {healthState.connected ? '200 OK' : 'OFFLINE'}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 font-mono text-xs">
              <div className="rounded-lg border border-slateBlue/60 bg-midnightGraphite/75 p-3">
                <div className="flex items-center gap-1.5 text-mutedGrey">
                  <Server className="h-3.5 w-3.5 text-teal" strokeWidth={1.65} />
                  Express API
                </div>
                <p className="mt-1.5 font-semibold text-warmWhite">
                  {healthState.connected ? 'Connected' : 'Standby'}
                </p>
              </div>
              <div className="rounded-lg border border-slateBlue/60 bg-midnightGraphite/75 p-3">
                <div className="flex items-center gap-1.5 text-mutedGrey">
                  <Database className="h-3.5 w-3.5 text-softCyan" strokeWidth={1.65} />
                  SQLite Trades
                </div>
                <p className="mt-1.5 font-semibold tabular-nums text-warmWhite">
                  {transactions.length} recorded
                </p>
              </div>
            </div>
          </SpotlightCard>
        </RevealBlock>
      </div>

      {/* Unified Table 1 & Table 2: House Energy Table & Hardware Monitoring Table */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-xl border border-slateBlue/65 bg-midnightGraphite/85 p-5 overflow-x-auto">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slateBlue/50">
            <h4 className="font-display text-base font-semibold text-warmWhite">
              House Energy Table (Simulated Live State)
            </h4>
            <span className="font-mono text-[10px] text-softCyan">kW vs kWh</span>
          </div>
          <table className="w-full text-left font-mono text-[11px]">
            <thead>
              <tr className="border-b border-slateBlue/50 text-[10px] uppercase text-mutedGrey">
                <th className="py-2 pr-2">House</th>
                <th className="py-2 pr-2">Gen</th>
                <th className="py-2 pr-2">Load</th>
                <th className="py-2 pr-2">Batt</th>
                <th className="py-2 pr-2">Excess</th>
                <th className="py-2 pr-2">In / Out</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slateBlue/35 tabular-nums text-warmWhite/90">
              {houseRows.map((h) => (
                <tr key={h.id}>
                  <td className="py-2.5 pr-2 font-semibold text-warmWhite">
                    {h.id}
                    <div className="text-[9.5px] font-normal text-mutedGrey">{h.role}</div>
                  </td>
                  <td className="py-2.5 pr-2 text-solarAmber">{h.solarKw.toFixed(1)} kW</td>
                  <td className="py-2.5 pr-2">{h.consumptionKw.toFixed(1)} kW</td>
                  <td className="py-2.5 pr-2 text-softCyan">{h.batteryPct}%</td>
                  <td className="py-2.5 pr-2 text-emerald-300">{h.excessKw.toFixed(1)} kW</td>
                  <td className="py-2.5 pr-2 text-mutedGrey">
                    {h.importedKwh.toFixed(1)} / {h.exportedKwh.toFixed(1)} kWh
                  </td>
                  <td className="py-2.5 text-[10px] text-teal">{h.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-slateBlue/65 bg-midnightGraphite/85 p-5 overflow-x-auto">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slateBlue/50">
            <h4 className="font-display text-base font-semibold text-warmWhite">
              Hardware Monitoring Table (House A Bench • Simulated)
            </h4>
            <span className="font-mono text-[10px] text-mutedGrey">Updated {lastUpdatedStr}</span>
          </div>
          <table className="w-full text-left font-mono text-[11px]">
            <thead>
              <tr className="border-b border-slateBlue/50 text-[10px] uppercase text-mutedGrey">
                <th className="py-2 pr-2">Component</th>
                <th className="py-2 pr-2">ID</th>
                <th className="py-2 pr-2">Reading</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slateBlue/35 tabular-nums text-warmWhite/90">
              {hardwareReadings.map((item) => (
                <tr key={item.id}>
                  <td className="py-2 pr-2">
                    <span className="text-warmWhite">{item.name}</span>
                    <div className="text-[9.5px] text-mutedGrey">{item.type}</div>
                  </td>
                  <td className="py-2 pr-2 text-softCyan">{item.id}</td>
                  <td className="py-2 pr-2 font-semibold text-solarAmber">
                    {item.reading} <span className="font-normal text-mutedGrey">{item.unit}</span>
                  </td>
                  <td className="py-2 text-[10px] text-emerald-300">{item.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Unified Table 3: Energy Trading Table (Synced with SQLite DB) */}
      <div className="rounded-xl border border-slateBlue/65 bg-midnightGraphite/85 p-5 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slateBlue/50">
          <h4 className="font-display text-base font-semibold text-warmWhite">
            Energy Trading Ledger Table (SQLite + Session)
          </h4>
          <span className="font-mono text-[10.5px] text-teal">
            GET /api/transactions • Persisted in solar_trading.db
          </span>
        </div>
        <table className="w-full text-left font-mono text-xs">
          <thead>
            <tr className="border-b border-slateBlue/50 text-[10px] uppercase text-mutedGrey">
              <th className="py-2 pr-3">ID</th>
              <th className="py-2 pr-3">Seller</th>
              <th className="py-2 pr-3">Buyer</th>
              <th className="py-2 pr-3 text-right">Qty (kWh)</th>
              <th className="py-2 pr-3 text-right">Agreed Price</th>
              <th className="py-2 pr-3 text-right">Total Payment</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slateBlue/35 tabular-nums text-warmWhite/90">
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-4 text-center text-mutedGrey">
                  No trades recorded yet — click START DEMO or BUY ENERGY to execute a verified P2P transfer.
                </td>
              </tr>
            ) : (
              transactions.slice(0, 8).map((tx) => (
                <tr key={tx.id}>
                  <td className="py-2 pr-3 text-mutedGrey">#{tx.id}</td>
                  <td className="py-2 pr-3 text-solarAmber">{tx.seller_house}</td>
                  <td className="py-2 pr-3 text-softCyan">{tx.buyer_house}</td>
                  <td className="py-2 pr-3 text-right">{Number(tx.energy_kwh).toFixed(2)} kWh</td>
                  <td className="py-2 pr-3 text-right">₹{Number(tx.price_per_kwh).toFixed(2)}</td>
                  <td className="py-2 pr-3 text-right font-semibold text-warmWhite">
                    ₹{Number(tx.total_cost).toFixed(2)}
                  </td>
                  <td className={`py-2 pr-3 text-[10.5px] ${tx.localOnly ? 'text-solarAmber' : 'text-emerald-300'}`}>
                    {tx.status}
                  </td>
                  <td className="py-2 text-[10.5px] text-mutedGrey">{tx.created_at}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
