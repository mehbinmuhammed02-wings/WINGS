import { motion, useReducedMotion } from 'framer-motion';

const STROKE_PROPS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.55,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

const DRAW_TRANSITION = {
  duration: 0.78,
  ease: [0.22, 1, 0.36, 1],
};

/**
 * Chamfered architectural icon container with octagonal cut geometry
 * tuned for Midnight Graphite, Deep Navy, Slate Blue, Teal, Soft Cyan, and Solar Amber.
 */
export function IconFrame({ children, tone = 'amber', size = 'md', className = '' }) {
  const toneClass =
    tone === 'teal'
      ? 'text-teal border-teal/35 bg-teal/10'
      : tone === 'cyan'
        ? 'text-softCyan border-softCyan/35 bg-softCyan/10'
        : tone === 'white'
          ? 'text-warmWhite border-mutedGrey/35 bg-slateBlue/40'
          : 'text-solarAmber border-solarAmber/35 bg-solarAmber/10';

  const sizeClass =
    size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-12 w-12 p-2.5' : 'h-11 w-11';

  return (
    <span
      className={`icon-chamfer relative inline-flex shrink-0 items-center justify-center border transition-colors duration-300 ${toneClass} ${sizeClass} ${className}`}
    >
      {children}
    </span>
  );
}

/**
 * Duotone Solar Irradiance Icon with rotating rays and core illumination.
 */
export function SolarSunIcon({ className = 'h-5 w-5', active = false }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      whileHover={reduceMotion ? undefined : { rotate: 24 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      {...STROKE_PROPS}
    >
      <circle cx="12" cy="12" r="4.2" fill="currentColor" fillOpacity="0.2" stroke="none" />
      <motion.circle
        cx="12"
        cy="12"
        r="4.2"
        initial={reduceMotion ? false : { pathLength: 0.2 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={DRAW_TRANSITION}
      />
      <motion.path
        d="M12 2v2.4M12 19.6V22M4.93 4.93l1.7 1.7M17.37 17.37l1.7 1.7M2 12h2.4M19.6 12H22M4.93 19.07l1.7-1.7M17.37 6.63l1.7-1.7"
        initial={reduceMotion ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        animate={active && !reduceMotion ? { opacity: [0.72, 1, 0.72] } : undefined}
        viewport={{ once: true }}
        transition={{ ...DRAW_TRANSITION, delay: 0.14 }}
      />
    </motion.svg>
  );
}

/**
 * Duotone Solar PV Array Icon with precision cell matrix draw-in.
 */
export function SolarPanelIcon({ className = 'h-5 w-5' }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      whileHover={reduceMotion ? undefined : { y: -1.5 }}
      transition={{ duration: 0.25 }}
      {...STROKE_PROPS}
    >
      <path d="M4 15L6.5 5h11L20 15H4z" fill="currentColor" fillOpacity="0.16" stroke="none" />
      <motion.path
        d="M4 15L6.5 5h11L20 15H4z"
        initial={reduceMotion ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={DRAW_TRANSITION}
      />
      <motion.path
        d="M5.2 10h13.6M12 5v10M8.5 5l-1 10M15.5 5l1 10M12 15v5M8 20h8"
        initial={reduceMotion ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ ...DRAW_TRANSITION, delay: 0.18 }}
      />
    </motion.svg>
  );
}

/**
 * Duotone Battery Storage Icon with internal charge fill and rising bolt stroke.
 */
export function BatteryStorageIcon({ className = 'h-5 w-5' }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      whileHover={reduceMotion ? undefined : { scale: 1.07 }}
      transition={{ duration: 0.22 }}
      {...STROKE_PROPS}
    >
      <rect x="6.5" y="10" width="11" height="10.5" rx="1" fill="currentColor" fillOpacity="0.18" stroke="none" />
      <rect x="6" y="5" width="12" height="16" rx="1.8" />
      <path d="M10 2.5h4" />
      <motion.path
        d="M12.6 9.2L10 13h4l-2.6 3.8"
        initial={reduceMotion ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ ...DRAW_TRANSITION, delay: 0.12 }}
      />
    </motion.svg>
  );
}

/**
 * Duotone Hybrid Inverter Module Icon (DC input to AC sine conversion).
 */
export function InverterModuleIcon({ className = 'h-5 w-5' }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      whileHover={reduceMotion ? undefined : { scale: 1.05 }}
      {...STROKE_PROPS}
    >
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <path d="M7 9.5h4M7 14.5h1.5m2 0H12" />
      <motion.path
        d="M13 12c.7-2 1.8-2 2.5 0s1.8 2 2.5 0"
        initial={reduceMotion ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={DRAW_TRANSITION}
      />
    </motion.svg>
  );
}

/**
 * Duotone Bidirectional P2P Electricity Transmission Icon.
 */
export function GridTransmissionIcon({ className = 'h-5 w-5' }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      whileHover={reduceMotion ? undefined : { x: 1.5 }}
      transition={{ duration: 0.25 }}
      {...STROKE_PROPS}
    >
      <circle cx="5" cy="12" r="2.3" fill="currentColor" fillOpacity="0.22" />
      <circle cx="19" cy="12" r="2.3" fill="currentColor" fillOpacity="0.22" />
      <motion.path
        d="M7.5 10.2C10 7.6 14 7.6 16.5 10.2M16.5 13.8C14 16.4 10 16.4 7.5 13.8"
        initial={reduceMotion ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={DRAW_TRANSITION}
      />
      <path d="M14.5 9.8h2.2V7.6M9.5 14.2H7.3v2.2" />
    </motion.svg>
  );
}

/**
 * Duotone Smart Meter & Telemetry Dial Icon with needle sweep on hover.
 */
export function SmartMeterIcon({ className = 'h-5 w-5' }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      {...STROKE_PROPS}
    >
      <path d="M7.5 13a4.5 4.5 0 019 0H7.5z" fill="currentColor" fillOpacity="0.18" stroke="none" />
      <rect x="4" y="3.5" width="16" height="17" rx="2" />
      <path d="M7.5 13a4.5 4.5 0 019 0" />
      <motion.path
        d="M12 13l2.6-2.8"
        style={{ originX: '12px', originY: '13px' }}
        whileHover={reduceMotion ? undefined : { rotate: -28 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      />
      <path d="M8 17h8" />
    </motion.svg>
  );
}

/**
 * Duotone Architectural House Node Icon with solar roofline trace.
 */
export function HouseNodeIcon({ className = 'h-5 w-5' }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      whileHover={reduceMotion ? undefined : { y: -1 }}
      {...STROKE_PROPS}
    >
      <path d="M5.5 9.5L12 4.5l6.5 5V20h-13V9.5z" fill="currentColor" fillOpacity="0.14" stroke="none" />
      <motion.path
        d="M3.5 10.5L12 4l8.5 6.5M5.5 9.5V20h13V9.5"
        initial={reduceMotion ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={DRAW_TRANSITION}
      />
      <path d="M10 20v-5.5h4V20" />
    </motion.svg>
  );
}

/**
 * Duotone P2P Buy/Sell Exchange Icon.
 */
export function TradeExchangeIcon({ className = 'h-5 w-5' }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      {...STROKE_PROPS}
    >
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.1" stroke="none" />
      <motion.path
        d="M4.5 9h15l-3-3"
        whileHover={reduceMotion ? undefined : { x: 2 }}
        transition={{ duration: 0.25 }}
      />
      <motion.path
        d="M19.5 15h-15l3 3"
        whileHover={reduceMotion ? undefined : { x: -2 }}
        transition={{ duration: 0.25 }}
      />
    </motion.svg>
  );
}

/**
 * Duotone Analytics Waveform Icon with curve stroke draw.
 */
export function AnalyticsPulseIcon({ className = 'h-5 w-5' }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      {...STROKE_PROPS}
    >
      <path d="M6.5 19.5V15l3.8-4.2 3.2 2.4 5-6v12.3H6.5z" fill="currentColor" fillOpacity="0.15" stroke="none" />
      <path d="M3.5 4.5v15h17" />
      <motion.path
        d="M6.5 15l3.8-4.2 3.2 2.4 5-6"
        initial={reduceMotion ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ ...DRAW_TRANSITION, delay: 0.12 }}
      />
    </motion.svg>
  );
}
