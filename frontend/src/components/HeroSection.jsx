import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowDownRight, Database, Play, Server, WifiOff } from 'lucide-react';
import Fig01PrototypeShowcase from './fig01/Fig01PrototypeShowcase';
import { IS_REMOTE_API } from '../services/api';
import { MagneticButton, TechTooltip } from './MotionPrimitives';
import {
  BlurFocusText,
  ScrambledMonoLabel,
  ScrollRevealParagraph,
  ScrollVelocityStrip,
  ShinyGradientText,
  TrueFocusTagline,
  VariableProximityText,
} from './KineticTypography';

export default function HeroSection({
  onStartDemo,
  isRecording = false,
  transactionCount,
  healthState,
}) {
  const { loading, connected, data, error } = healthState;
  const displayTxCount =
    typeof transactionCount === 'number'
      ? transactionCount
      : data?.database?.transactionCount ?? 0;
  const heroRef = useRef(null);
  const [isVisible, setIsVisible] = useState(true);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const titleParallaxY = useTransform(scrollYProgress, [0, 1], [0, 18]);

  // Pause hero 3D render loop when scrolled off-screen
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="home"
      ref={heroRef}
      className="relative scroll-mt-20 overflow-hidden pt-6 sm:pt-10 lg:pt-12"
    >
      <div className="relative mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
        {/* Top Architectural Spec Ruler */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-slateBlue/65 pb-4"
        >
          <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.24em] text-mutedGrey">
            <span className="inline-block h-2 w-2 rounded-full bg-solarAmber" />
            <ScrambledMonoLabel text="WINGS // RENEWABLE INFRASTRUCTURE SPEC 01" />
          </div>

          <TechTooltip label="Live Express REST API & SQLite transaction ledger check" align="right">
            <div className="surface-metal inline-flex items-center gap-3 rounded-lg px-3.5 py-1.5 font-mono text-[11px]">
              <span className="flex items-center gap-1.5 text-warmWhite">
                <Server className="h-3.5 w-3.5 text-teal" strokeWidth={1.65} />
                {loading ? 'API Checking' : connected ? 'API Online' : 'API Offline'}
              </span>
              <span className="h-3 w-px bg-slateBlue" />
              <span className="flex items-center gap-1.5 text-warmWhite">
                <Database className="h-3.5 w-3.5 text-softCyan" strokeWidth={1.65} />
                {connected && data?.database
                  ? `${data.database.databaseFile} (${displayTxCount})`
                  : 'SQLite Standby'}
              </span>
              <span
                className={`h-2 w-2 rounded-full ${
                  connected ? 'bg-teal' : 'bg-solarAmber'
                }`}
              />
            </div>
          </TechTooltip>
        </motion.div>

        {/* Full-Width Staggered Editorial Display Headline */}
        <motion.div
          style={reduceMotion ? undefined : { y: titleParallaxY }}
          className="mb-10 sm:mb-14"
        >
          <h1 className="font-display font-bold leading-[0.92] tracking-[-0.04em] text-warmWhite">
            <span className="block text-[2.45rem] sm:text-[4.2rem] lg:text-[5.4rem]">
              <VariableProximityText text="PEER-TO-PEER" delay={0.04} />
            </span>

            <span className="mt-2 flex flex-wrap items-center gap-4 text-[2.45rem] sm:mt-3 sm:gap-6 sm:text-[4.2rem] lg:pl-16 lg:text-[5.4rem]">
              <span className="hidden items-center gap-3 font-mono text-xs font-medium tracking-[0.22em] text-softCyan/85 sm:inline-flex">
                <span>01 — 03</span>
                <span className="h-px w-14 bg-softCyan/45" />
              </span>
              <ShinyGradientText text="SOLAR ENERGY" delay={0.2} />
            </span>

            <span className="mt-2 block text-[2.45rem] sm:mt-3 sm:text-[4.2rem] lg:pl-6 lg:text-[5.4rem]">
              <BlurFocusText text="TRADING SYSTEM" delay={0.34} />
            </span>
          </h1>
        </motion.div>

        {/* Asymmetric Lower Stage: 5-col Manifesto & Telemetry Spine + 7-col 3D Depth Showcase */}
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Left 5 Columns */}
          <div className="lg:col-span-5">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
            >
              <TrueFocusTagline />
            </motion.div>

            <ScrollRevealParagraph
              delay={0.15}
              className="mt-5 text-sm leading-relaxed text-mutedGrey sm:text-base"
            >
              Three interconnected architectural residences harvesting rooftop irradiance, buffering
              surplus power in residential lithium banks, and clearing peer-to-peer kilowatt trades
              over a real SQLite ledger.
            </ScrollRevealParagraph>

            {/* Primary Magnetic CTA + Editorial Link */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.7 }}
              className="mt-8 flex flex-wrap items-center gap-5"
            >
              <MagneticButton
                onClick={onStartDemo}
                disabled={isRecording}
                className="group rounded-full border border-solarAmber/70 bg-solarAmber px-8 py-4 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-midnightGraphite shadow-amberSoft transition-colors hover:border-softCyan hover:bg-softCyan"
              >
                <Play className="h-4 w-4 fill-midnightGraphite transition-transform duration-300 group-hover:scale-110" />
                <span>{isRecording ? 'RECORDING...' : 'START DEMO'}</span>
              </MagneticButton>

              <a
                href="#how-it-works"
                className="group relative inline-flex items-center gap-2 py-2 font-mono text-xs uppercase tracking-[0.16em] text-warmWhite transition hover:text-softCyan active:scale-[0.98]"
              >
                <span>System Architecture</span>
                <ArrowDownRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
                <span className="absolute bottom-0 left-0 h-[1px] w-full origin-left scale-x-50 bg-gradient-to-r from-solarAmber to-teal transition-transform duration-300 group-hover:scale-x-100" />
              </a>
            </motion.div>

            {!loading && !connected && (
              <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-solarAmber/40 bg-deepNavy/85 p-3.5 text-xs text-solarAmber backdrop-blur-md">
                <WifiOff className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.65} />
                {IS_REMOTE_API ? (
                  <span>
                    Backend API unreachable ({error || 'connecting'}). Deployed Render services may
                    take 30–50s to wake on first request — local simulation remains active.
                  </span>
                ) : (
                  <span>
                    Backend server unreachable ({error || 'port 5000'}). Run{' '}
                    <code className="font-mono text-warmWhite">npm.cmd run dev</code> inside{' '}
                    <code className="font-mono text-warmWhite">backend/</code> to connect SQLite.
                  </span>
                )}
              </div>
            )}

            {/* Vertical Architectural Telemetry Spine */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.8 }}
              className="mt-10 divide-y divide-slateBlue/60 border-y border-slateBlue/60"
            >
              <div className="group flex items-baseline justify-between py-3.5">
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-mutedGrey transition-colors group-hover:text-softCyan">
                  Microgrid Topology
                </span>
                <span className="font-display text-lg font-bold tabular-nums text-warmWhite">
                  03 Linked Homes
                </span>
              </div>
              <div className="group flex items-baseline justify-between py-3.5">
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-mutedGrey transition-colors group-hover:text-solarAmber">
                  Peak Array Capacity
                </span>
                <span className="font-display text-lg font-bold tabular-nums text-solarAmber">
                  8.8 kW PV (A+C)
                </span>
              </div>
              <div className="group flex items-baseline justify-between py-3.5">
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-mutedGrey transition-colors group-hover:text-teal">
                  Settlement Layer
                </span>
                <span className="font-display text-lg font-bold text-teal">
                  SQLite Ledger
                </span>
              </div>
            </motion.div>
          </div>

          {/* Right 7 Columns: Interactive 3D Hardware Prototype Bench Showcase (FIG. 01) */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7"
          >
            <Fig01PrototypeShowcase isVisible={isVisible} healthState={healthState} />
          </motion.div>
        </div>
      </div>

      {/* Scroll-velocity-reactive architectural kinetic ribbon */}
      <ScrollVelocityStrip
        items={[
          'GENERATE',
          'SHARE',
          'TRADE',
          'POWER THE FUTURE',
          'PEER-TO-PEER SOLAR MICROGRID',
          'SQLITE VERIFIED LEDGER',
        ]}
      />
    </section>
  );
}
