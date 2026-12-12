import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { Cpu, Globe2, ShieldCheck } from 'lucide-react';
import SolarScenePreview from './SolarScenePreview';
import DashboardSection from './DashboardSection';
import MarketplaceSection from './MarketplaceSection';
import {
  AnimatedCounter,
  DepthCard,
  RevealBlock,
  TechTooltip,
  TechnicalSpecFrame,
} from './MotionPrimitives';
import {
  MaskedRevealHeading,
  ScrollFloatNumeral,
  ScrollRevealParagraph,
} from './KineticTypography';
import {
  AnalyticsPulseIcon,
  BatteryStorageIcon,
  GridTransmissionIcon,
  HouseNodeIcon,
  IconFrame,
  InverterModuleIcon,
  SmartMeterIcon,
  SolarPanelIcon,
  TradeExchangeIcon,
} from './SolarIconSystem';

gsap.registerPlugin(Flip);

const STORY_CHAPTERS = [
  {
    id: 'solar',
    step: '01',
    title: 'Solar Generation',
    subtitle: 'Rooftop PV & Hybrid Inverter',
    metricLabel: 'Peak Output',
    metricValue: 5.2,
    metricSuffix: ' kW',
    tooltip: 'Simulated peak generation for House A rooftop array',
    accent: 'text-solarAmber',
    frameAccent: 'amber',
    tone: 'amber',
    Icon: SolarPanelIcon,
    SecondaryIcon: InverterModuleIcon,
    summary:
      'Monocrystalline rooftop arrays capture daylight across three architectural residences, converting DC solar yield into grid-synchronized AC power via hybrid inverters.',
    spec: '410W N-Type Cells • 97.6% MPPT Inverter Efficiency',
  },
  {
    id: 'battery',
    step: '02',
    title: 'Battery Storage',
    subtitle: 'Residential Lithium Banks',
    metricLabel: 'Average Charge',
    metricValue: 65,
    metricDecimals: 0,
    metricSuffix: '%',
    tooltip: 'Average initial State of Charge across Houses A, B & C (84% / 38% / 72%)',
    accent: 'text-softCyan',
    frameAccent: 'cyan',
    tone: 'cyan',
    Icon: BatteryStorageIcon,
    SecondaryIcon: SmartMeterIcon,
    summary:
      'Surplus midday energy buffers inside wall-mounted lithium storage modules prior to export, absorbing appliance spikes and covering evening residential demand.',
    spec: '13.5 kWh LFP Module • Bidirectional BMS Protection',
  },
  {
    id: 'transmission',
    step: '03',
    title: 'P2P Energy Transmission',
    subtitle: 'Smart Meter Microgrid Dispatch',
    metricLabel: 'Dispatch Latency',
    metricValue: 14,
    metricDecimals: 0,
    metricSuffix: ' ms',
    tooltip: 'Simulated peer-to-peer meter dispatch handshake time',
    accent: 'text-teal',
    frameAccent: 'teal',
    tone: 'teal',
    Icon: GridTransmissionIcon,
    SecondaryIcon: HouseNodeIcon,
    summary:
      'Bidirectional smart meters route excess kilowatts directly along the shared local bus from surplus producers to neighboring homes at transparent community rates.',
    spec: '240V Local Micro-Bus • Real SQLite Settlement Schema',
  },
];

const BENEFITS = [
  {
    title: 'Lower Community Tariffs',
    detail: 'Neighbors acquire clean solar below utility tariffs while producers earn above grid feed-in rates.',
    tag: '01 / ECONOMICS',
    tone: 'amber',
    color: 'text-solarAmber',
    Icon: TradeExchangeIcon,
  },
  {
    title: 'Minimal Line Loss',
    detail: 'Short street-level transmission bypasses long-distance substation and transformer losses.',
    tag: '02 / EFFICIENCY',
    tone: 'teal',
    color: 'text-teal',
    Icon: AnalyticsPulseIcon,
  },
  {
    title: 'Microgrid Resilience',
    detail: 'Distributed LFP battery storage buffers sudden appliance loads across all three homes.',
    tag: '03 / STABILITY',
    tone: 'cyan',
    color: 'text-softCyan',
    Icon: HouseNodeIcon,
  },
  {
    title: 'Auditable Local Ledger',
    detail: 'Node.js + Express + SQLite maintains verifiable kilowatt-hour settlement records.',
    tag: '04 / LEDGER',
    tone: 'white',
    color: 'text-warmWhite',
    Icon: SmartMeterIcon,
  },
];

/**
 * Interactive architectural cutaway schematic illustration reacting dynamically
 * to the active story stage (01 Solar -> 02 Battery -> 03 P2P Dispatch).
 */
function AnimatedEnergySchematic({ activeId }) {
  const reduceMotion = useReducedMotion();
  const isSolar = activeId === 'solar';
  const isBattery = activeId === 'battery';
  const isP2p = activeId === 'transmission';

  return (
    <DepthCard
      cursorType="media"
      maxTilt={2.6}
      className="chamfer-panel flex h-full flex-col justify-between p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slateBlue/60 pb-4">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-mutedGrey">
          FIG. 02 — ARCHITECTURAL ENERGY CUTAWAY
        </span>
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-solarAmber">
          ACTIVE: {activeId.toUpperCase()}
        </span>
      </div>

      {/* Crisp SVG Architectural Process Diagram */}
      <div className="my-6">
        <svg
          viewBox="0 0 600 280"
          className="h-auto w-full"
          role="img"
          aria-label="Solar PV to Inverter to Battery to P2P Smart Meter schematic"
        >
          <motion.g
            animate={
              reduceMotion
                ? undefined
                : { opacity: isSolar ? [0.65, 1, 0.65] : 0.35 }
            }
            transition={{ duration: 2.2, repeat: Infinity }}
          >
            <circle cx="92" cy="46" r="18" fill="#F4B942" fillOpacity="0.22" stroke="#F4B942" strokeWidth="1.5" />
            <line x1="112" y1="62" x2="152" y2="96" stroke="#F4B942" strokeWidth="1.4" strokeDasharray="4 4" />
            <line x1="94" y1="70" x2="124" y2="104" stroke="#F4B942" strokeWidth="1.4" strokeDasharray="4 4" />
          </motion.g>

          <path
            d="M78 145 L155 96 L232 145 L232 232 L78 232 Z"
            fill="rgba(38, 59, 77, 0.36)"
            stroke="rgba(170, 183, 194, 0.5)"
            strokeWidth="1.5"
          />
          <path
            d="M90 132 L152 93 L210 129 L198 138 L148 106 L100 138 Z"
            fill={isSolar ? 'rgba(244, 185, 66, 0.32)' : 'rgba(41, 199, 183, 0.16)'}
            stroke={isSolar ? '#F4B942' : '#29C7B7'}
            strokeWidth="1.6"
          />
          <text x="155" y="176" textAnchor="middle" fill="#F2F4F1" fontSize="11" fontFamily="IBM Plex Mono, monospace">
            HOUSE 01
          </text>
          <text x="155" y="194" textAnchor="middle" fill="#AAB7C2" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
            5.2 kW PV
          </text>

          <path
            d="M232 170 L300 170"
            fill="none"
            stroke={isSolar || isBattery ? '#F4B942' : 'rgba(170,183,194,0.3)'}
            strokeWidth="2"
          />

          <rect
            x="300"
            y="128"
            width="92"
            height="104"
            rx="4"
            fill={isBattery ? 'rgba(131, 229, 222, 0.14)' : 'rgba(20, 37, 54, 0.72)'}
            stroke={isBattery ? '#83E5DE' : 'rgba(170, 183, 194, 0.45)'}
            strokeWidth="1.6"
          />
          <rect
            x="318"
            y="156"
            width="56"
            height="54"
            rx="2"
            fill="rgba(16, 24, 32, 0.85)"
            stroke="#29C7B7"
            strokeWidth="1.2"
          />
          <motion.rect
            x="323"
            y="168"
            width="46"
            height="36"
            fill="#29C7B7"
            fillOpacity={isBattery ? 0.55 : 0.25}
            animate={reduceMotion ? undefined : { opacity: isBattery ? [0.35, 0.72, 0.35] : 0.28 }}
            transition={{ duration: 1.8, repeat: Infinity }}
          />
          <text x="346" y="146" textAnchor="middle" fill="#F2F4F1" fontSize="10" fontFamily="IBM Plex Mono, monospace">
            LFP + INV
          </text>
          <text x="346" y="191" textAnchor="middle" fill="#F2F4F1" fontSize="11" fontFamily="Sora, sans-serif" fontWeight="700">
            65%
          </text>

          <motion.path
            d="M392 170 L468 170"
            fill="none"
            stroke="#29C7B7"
            strokeWidth={isP2p ? 2.6 : 1.8}
            strokeDasharray="6 4"
            animate={reduceMotion ? undefined : { strokeDashoffset: [0, -20] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
          />

          <path
            d="M468 152 L516 122 L564 152 L564 232 L468 232 Z"
            fill={isP2p ? 'rgba(41, 199, 183, 0.16)' : 'rgba(38, 59, 77, 0.34)'}
            stroke={isP2p ? '#83E5DE' : 'rgba(170, 183, 194, 0.45)'}
            strokeWidth="1.5"
          />
          <text x="516" y="182" textAnchor="middle" fill="#F2F4F1" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
            PEER H2
          </text>
          <text x="516" y="198" textAnchor="middle" fill="#83E5DE" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
            14 ms P2P
          </text>

          <line x1="40" y1="232" x2="578" y2="232" stroke="rgba(131, 229, 222, 0.32)" strokeWidth="1" />
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slateBlue/60 pt-4 font-mono text-xs">
        <span className="text-mutedGrey">
          {STORY_CHAPTERS.find((c) => c.id === activeId)?.spec}
        </span>
        <span className="text-softCyan">LIVE MICROGRID TOPOLOGY</span>
      </div>
    </DepthCard>
  );
}

export default function SectionPlaceholders({ demoActive, onResetDemo, healthState, simulation }) {
  const {
    sim,
    derived,
    houseRows,
    hardwareReadings,
    transactions,
    chartHistory,
    isRecording,
    actions,
  } = simulation;
  const [activeStory, setActiveStory] = useState('solar');
  const railRef = useRef(null);
  const reduceMotion = useReducedMotion();

  const handleSelectStory = (nextId) => {
    if (nextId === activeStory) return;
    if (!reduceMotion && railRef.current) {
      const marker = railRef.current.querySelector('[data-flip-id="story-dot"]');
      if (marker) {
        const state = Flip.getState(marker);
        setActiveStory(nextId);
        requestAnimationFrame(() => {
          const nextMarker = railRef.current?.querySelector('[data-flip-id="story-dot"]');
          if (nextMarker) {
            Flip.from(state, { targets: nextMarker, duration: 0.42, ease: 'power3.out' });
          }
        });
        return;
      }
    }
    setActiveStory(nextId);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-28 px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
      {/* CHAPTER 1: THREE-HOUSE 3D ENVIRONMENT */}
      <section id="model-3d" className="scroll-mt-24">
        <div className="relative mb-10 grid items-end gap-6 lg:grid-cols-12">
          <div className="relative lg:col-span-7">
            <ScrollFloatNumeral
              numeral="01"
              className="absolute -left-2 -top-10 text-[5.5rem] sm:-top-14 sm:text-[7.5rem]"
            />
            <span className="relative font-mono text-xs uppercase tracking-[0.24em] text-solarAmber">
              Interactive 3D Architecture
            </span>
            <MaskedRevealHeading
              text="Smart Solar Neighbourhood Digital Twin"
              className="relative mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-warmWhite sm:text-5xl"
            />
          </div>

          <div className="flex flex-col items-start gap-3 lg:col-span-5 lg:items-end lg:text-right">
            <ScrollRevealParagraph className="max-w-md text-sm leading-relaxed text-mutedGrey">
              Explore 25+ uniquely architected residential villas stretching into the horizon,
              industrial House A solar infrastructure, Laser-Flow conduits, and live ₹6.50/kWh transfers.
            </ScrollRevealParagraph>
            {demoActive && (
              <span className="surface-metal rounded-md border border-teal/45 px-4 py-1.5 font-mono text-xs text-softCyan">
                DEMO MODE ACTIVE
              </span>
            )}
          </div>
        </div>

        <RevealBlock delay={0.08}>
          <SolarScenePreview
            demoActive={demoActive}
            onResetDemo={onResetDemo}
            sim={sim}
            derived={derived}
            isRecording={isRecording}
            actions={actions}
          />
        </RevealBlock>
      </section>

      <div className="tech-divider" />

      {/* CHAPTER 2: GUIDED MICROGRID STORY */}
      <section id="how-it-works" className="scroll-mt-24">
        <div className="relative mb-12 max-w-4xl">
          <ScrollFloatNumeral
            numeral="02"
            className="absolute -left-2 -top-10 text-[5.5rem] sm:-top-14 sm:text-[7.5rem]"
          />
          <span className="relative font-mono text-xs uppercase tracking-[0.24em] text-softCyan">
            Guided System Engineering Story
          </span>
          <MaskedRevealHeading
            text="From rooftop photons to peer-to-peer kilowatts."
            className="relative mt-2 font-display text-3xl font-bold leading-[1.05] tracking-[-0.03em] text-warmWhite sm:text-5xl"
          />
        </div>

        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          <div ref={railRef} className="space-y-4 lg:col-span-5">
            {STORY_CHAPTERS.map((chapter) => {
              const Icon = chapter.Icon;
              const SecondaryIcon = chapter.SecondaryIcon;
              const isSelected = activeStory === chapter.id;

              return (
                <TechnicalSpecFrame
                  key={chapter.id}
                  accent={chapter.frameAccent}
                  active={isSelected}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectStory(chapter.id)}
                    className="relative flex w-full flex-col p-5 pl-6 text-left focus-visible:outline-none active:scale-[0.99]"
                  >
                    <div className="flex w-full items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <IconFrame tone={chapter.tone} size="sm">
                          <Icon className="h-5 w-5" />
                        </IconFrame>
                        <div>
                          <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-mutedGrey">
                            STAGE {chapter.step}
                          </span>
                          <h3 className="font-display text-lg font-bold text-warmWhite">
                            {chapter.title}
                          </h3>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <SecondaryIcon className={`h-4 w-4 ${chapter.accent} opacity-80`} />
                        {isSelected && (
                          <span
                            data-flip-id="story-dot"
                            className="h-2.5 w-2.5 rounded-full bg-solarAmber"
                          />
                        )}
                      </div>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-mutedGrey">{chapter.summary}</p>

                    <div className="mt-4 flex w-full items-baseline justify-between border-t border-slateBlue/50 pt-3">
                      <TechTooltip label={chapter.tooltip} align="left">
                        <span className="cursor-help font-mono text-[10px] uppercase tracking-[0.18em] text-mutedGrey underline decoration-slateBlue underline-offset-4">
                          {chapter.metricLabel}
                        </span>
                      </TechTooltip>
                      <span className={`font-display text-xl font-bold ${chapter.accent}`}>
                        <AnimatedCounter
                          value={chapter.metricValue}
                          decimals={chapter.metricDecimals ?? 1}
                          suffix={chapter.metricSuffix}
                        />
                      </span>
                    </div>
                  </button>
                </TechnicalSpecFrame>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            <AnimatedEnergySchematic activeId={activeStory} />
          </div>
        </div>
      </section>

      <div className="tech-divider" />

      {/* CHAPTER 3: LIVE DASHBOARD */}
      <DashboardSection
        healthState={healthState}
        sim={sim}
        derived={derived}
        houseRows={houseRows}
        hardwareReadings={hardwareReadings}
        transactions={transactions}
        chartHistory={chartHistory}
      />

      <div className="tech-divider" />

      {/* CHAPTER 4: MARKETPLACE */}
      <MarketplaceSection
        healthState={healthState}
        sim={sim}
        derived={derived}
        transactions={transactions}
        isRecording={isRecording}
        actions={actions}
      />

      <div className="tech-divider" />

      {/* CHAPTER 5: PROJECT BENEFITS & ARCHITECTURAL MANIFESTO */}
      <section id="about" className="scroll-mt-24">
        <div className="relative mb-12 flex flex-wrap items-end justify-between gap-6">
          <div className="relative max-w-3xl">
            <ScrollFloatNumeral
              numeral="05"
              className="absolute -left-2 -top-10 text-[5.5rem] sm:-top-14 sm:text-[7.5rem]"
            />
            <span className="relative font-mono text-xs uppercase tracking-[0.24em] text-solarAmber">
              WINGS // Architecture &amp; Impact
            </span>
            <MaskedRevealHeading
              text="Decentralized clean energy engineered for real streets."
              className="relative mt-2 font-display text-3xl font-bold leading-[1.06] tracking-[-0.03em] text-warmWhite sm:text-5xl"
            />
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-mutedGrey">
            <Globe2 className="h-4 w-4 text-teal" strokeWidth={1.65} />
            WINGS • College Engineering Showcase
          </div>
        </div>

        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          <RevealBlock className="lg:col-span-6">
            <DepthCard
              cursorType="media"
              maxTilt={2.6}
              className="chamfer-panel flex h-full flex-col justify-between p-6 sm:p-8"
            >
              <div className="flex items-center justify-between border-b border-slateBlue/60 pb-4 font-mono text-[11px] uppercase tracking-[0.18em] text-mutedGrey">
                <span>FIG. 03 — STREET ELEVATION MODEL</span>
                <span className="text-softCyan">3 RESIDENTIAL NODES</span>
              </div>

              <svg
                viewBox="0 0 540 220"
                className="my-6 h-auto w-full"
                role="img"
                aria-label="Architectural street elevation of three solar houses"
              >
                {[
                  { x: 40, h: 95, label: 'H1', color: '#F4B942', role: 'PRODUCER' },
                  { x: 205, h: 112, label: 'H2', color: '#29C7B7', role: 'BUYER' },
                  { x: 370, h: 88, label: 'H3', color: '#83E5DE', role: 'STORAGE' },
                ].map((unit) => (
                  <g key={unit.label}>
                    <rect
                      x={unit.x}
                      y={175 - unit.h}
                      width="120"
                      height={unit.h}
                      fill="rgba(38, 59, 77, 0.42)"
                      stroke="rgba(170, 183, 194, 0.45)"
                      strokeWidth="1.4"
                    />
                    <polygon
                      points={`${unit.x - 8},${175 - unit.h} ${unit.x + 60},${145 - unit.h} ${unit.x + 128},${175 - unit.h}`}
                      fill="rgba(16, 24, 32, 0.9)"
                      stroke={unit.color}
                      strokeWidth="1.6"
                    />
                    <rect
                      x={unit.x + 22}
                      y={175 - unit.h + 26}
                      width="34"
                      height="24"
                      fill={unit.color}
                      fillOpacity="0.28"
                      stroke={unit.color}
                      strokeWidth="1"
                    />
                    <text
                      x={unit.x + 60}
                      y={162}
                      textAnchor="middle"
                      fill="#F2F4F1"
                      fontSize="11"
                      fontFamily="Sora, sans-serif"
                      fontWeight="700"
                    >
                      {unit.label} • {unit.role}
                    </text>
                  </g>
                ))}

                <line x1="100" y1="192" x2="430" y2="192" stroke="#29C7B7" strokeWidth="2" />
                <circle cx="100" cy="192" r="4" fill="#F4B942" />
                <circle cx="265" cy="192" r="4" fill="#29C7B7" />
                <circle cx="430" cy="192" r="4" fill="#83E5DE" />
                <line x1="20" y1="175" x2="520" y2="175" stroke="rgba(131,229,222,0.35)" strokeWidth="1" />
              </svg>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slateBlue/60 pt-4 font-mono text-xs">
                <span className="inline-flex items-center gap-2 text-warmWhite">
                  <Cpu className="h-4 w-4 text-teal" strokeWidth={1.65} /> React + Three.js + GSAP
                </span>
                <span className="inline-flex items-center gap-2 text-warmWhite">
                  <ShieldCheck className="h-4 w-4 text-softCyan" strokeWidth={1.65} /> Express + SQLite
                </span>
              </div>
            </DepthCard>
          </RevealBlock>

          <div className="ledger-sheet flex flex-col justify-between divide-y divide-slateBlue/50 rounded-lg p-6 lg:col-span-6">
            {BENEFITS.map((benefit, idx) => {
              const BenefitIcon = benefit.Icon;
              return (
                <RevealBlock key={benefit.title} delay={idx * 0.05}>
                  <div className="group flex items-start justify-between gap-4 py-4 first:pt-1 last:pb-1">
                    <div>
                      <span className={`font-mono text-[10px] tracking-[0.22em] ${benefit.color}`}>
                        {benefit.tag}
                      </span>
                      <h3 className="mt-1 font-display text-lg font-semibold text-warmWhite transition-colors group-hover:text-softCyan">
                        {benefit.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-mutedGrey">
                        {benefit.detail}
                      </p>
                    </div>
                    <IconFrame tone={benefit.tone} size="sm" className="mt-1">
                      <BenefitIcon className="h-4 w-4" />
                    </IconFrame>
                  </div>
                </RevealBlock>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
