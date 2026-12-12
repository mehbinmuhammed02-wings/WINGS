import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import gsap from 'gsap';

const EASE_STUDIO = [0.22, 1, 0.36, 1];

/**
 * Scroll-triggered architectural section/card entrance.
 */
export function RevealBlock({ children, delay = 0, y = 24, className = '' }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.68, delay, ease: EASE_STUDIO }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Editorial clipped-line reveal for large display headings.
 */
export function StaggerHeadingLine({ children, delay = 0, className = '' }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <span className={`block ${className}`}>{children}</span>;
  }

  return (
    <span className="block overflow-hidden">
      <motion.span
        initial={{ y: '108%', opacity: 0 }}
        animate={{ y: '0%', opacity: 1 }}
        transition={{ duration: 0.72, delay, ease: EASE_STUDIO }}
        className={`block ${className}`}
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * Magnetic desktop CTA button with pointer attraction, tactile ripple burst, and crisp focus ring.
 */
export function MagneticButton({
  children,
  onClick,
  className = '',
  type = 'button',
  ariaLabel,
  disabled = false,
  strength = 0.22,
}) {
  const btnRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, { stiffness: 260, damping: 20, mass: 0.5 });
  const springY = useSpring(rawY, { stiffness: 260, damping: 20, mass: 0.5 });
  const [ripples, setRipples] = useState([]);

  const handlePointerMove = (event) => {
    if (reduceMotion || disabled || event.pointerType !== 'mouse' || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const relX = event.clientX - (rect.left + rect.width / 2);
    const relY = event.clientY - (rect.top + rect.height / 2);
    rawX.set(relX * strength);
    rawY.set(relY * strength);
  };

  const resetOffset = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const handlePointerDown = (event) => {
    if (!btnRef.current || reduceMotion || disabled) return;
    const rect = btnRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-3), { id, x, y }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item.id !== id));
    }, 680);
  };

  return (
    <motion.button
      ref={btnRef}
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetOffset}
      onPointerDown={handlePointerDown}
      style={reduceMotion ? undefined : { x: springX, y: springY }}
      whileTap={reduceMotion || disabled ? undefined : { scale: 0.96 }}
      className={`relative overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-softCyan focus-visible:ring-offset-2 focus-visible:ring-offset-midnightGraphite disabled:cursor-not-allowed disabled:opacity-65 ${className}`}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          className="ripple-wave"
          style={{ left: `${r.x}px`, top: `${r.y}px` }}
        />
      ))}
      <span className="relative z-10 inline-flex items-center gap-2.5">{children}</span>
    </motion.button>
  );
}

/**
 * Tactile precision control button for PLAY, PAUSE, RESET, BUY ENERGY, and SELL ENERGY actions.
 */
export function ControlButton({
  children,
  onClick,
  variant = 'neutral',
  active = false,
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
}) {
  const reduceMotion = useReducedMotion();

  const variantStyles =
    variant === 'buy'
      ? 'border-teal/55 bg-teal/15 text-softCyan hover:bg-teal hover:text-midnightGraphite'
      : variant === 'sell'
        ? 'border-solarAmber/55 bg-solarAmber/15 text-solarAmber hover:bg-solarAmber hover:text-midnightGraphite'
        : active
          ? 'border-solarAmber/70 bg-solarAmber text-midnightGraphite shadow-amberSoft'
          : 'border-slateBlue bg-deepNavy/85 text-warmWhite/90 hover:border-softCyan/60 hover:text-softCyan';

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      whileHover={reduceMotion || disabled ? undefined : { y: -1 }}
      whileTap={reduceMotion || disabled ? undefined : { y: 1, scale: 0.97 }}
      transition={{ duration: 0.16 }}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-softCyan focus-visible:ring-offset-2 focus-visible:ring-offset-midnightGraphite disabled:cursor-not-allowed disabled:opacity-55 ${variantStyles} ${className}`}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </motion.button>
  );
}

/**
 * Smooth spring-animated segmented control pill.
 */
export function SegmentedControl({ options, value, onChange, layoutGroupId, tone = 'amber' }) {
  const reduceMotion = useReducedMotion();
  const groupId = useId();
  const activeBg =
    tone === 'teal'
      ? 'bg-teal text-midnightGraphite'
      : tone === 'cyan'
        ? 'bg-softCyan text-midnightGraphite'
        : 'bg-solarAmber text-midnightGraphite';

  return (
    <div
      role="tablist"
      className="surface-metal inline-flex flex-wrap items-center gap-1 rounded-lg p-1"
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.value)}
            className={`relative rounded-md px-3.5 py-1.5 font-mono text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-softCyan ${
              isActive ? 'font-semibold text-midnightGraphite' : 'text-mutedGrey hover:text-warmWhite'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={`${layoutGroupId || groupId}-pill`}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 380, damping: 30 }
                }
                className={`absolute inset-0 rounded-md ${activeBg}`}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Restrained architectural hover/focus tooltip.
 */
export function TechTooltip({ label, children, align = 'center' }) {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  const alignClass =
    align === 'right' ? 'right-0' : align === 'left' ? 'left-0' : 'left-1/2 -translate-x-1/2';

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      <AnimatePresence>
        {open && (
          <motion.span
            role="tooltip"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 2, scale: 0.97 }}
            transition={{ duration: 0.16, ease: EASE_STUDIO }}
            className={`pointer-events-none absolute bottom-full z-40 mb-2 w-max max-w-[240px] rounded-md border border-softCyan/40 bg-midnightGraphite/95 px-2.5 py-1.5 font-mono text-[11px] leading-snug text-warmWhite shadow-studio backdrop-blur-md ${alignClass}`}
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/**
 * Professional spring toggle switch with accessible role="switch" state.
 */
export function ToggleSwitch({ checked, onChange, label, id }) {
  const reduceMotion = useReducedMotion();

  return (
    <label
      htmlFor={id}
      className="inline-flex cursor-pointer items-center gap-2.5 select-none"
    >
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-softCyan focus-visible:ring-offset-2 focus-visible:ring-offset-midnightGraphite ${
          checked
            ? 'border-teal/65 bg-teal/25'
            : 'border-slateBlue bg-midnightGraphite/85'
        }`}
      >
        <motion.span
          layout
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 420, damping: 28 }
          }
          className={`inline-block h-3.5 w-3.5 rounded-full transition-colors ${
            checked ? 'translate-x-[18px] bg-teal' : 'translate-x-[2px] bg-mutedGrey'
          }`}
        />
      </button>
      {label && (
        <span className="font-mono text-xs text-mutedGrey transition-colors hover:text-warmWhite">
          {label}
        </span>
      )}
    </label>
  );
}

/**
 * Restrained SVG perimeter trace using standard SVG coordinates.
 */
export function BorderTrail({ color = '#29C7B7' }) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return null;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <motion.rect
        x="0.5"
        y="0.5"
        width="99"
        height="99"
        rx="4"
        ry="4"
        fill="none"
        stroke={color}
        strokeWidth="1.25"
        vectorEffect="non-scaling-stroke"
        strokeDasharray="48 220"
        initial={{ strokeDashoffset: 0, opacity: 0.45 }}
        animate={{ strokeDashoffset: -268 }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
      />
    </svg>
  );
}

/**
 * Distinct engineering spec container with vertical accent strip.
 */
export function TechnicalSpecFrame({ children, accent = 'amber', active = false, className = '' }) {
  const barColor =
    accent === 'teal'
      ? 'bg-teal'
      : accent === 'cyan'
        ? 'bg-softCyan'
        : 'bg-solarAmber';

  return (
    <div
      className={`group relative overflow-hidden rounded-lg border border-slateBlue/75 bg-deepNavy/75 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-softCyan/45 ${
        active ? 'border-softCyan/60 shadow-studio' : ''
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`absolute bottom-0 left-0 top-0 w-[3px] transition-opacity duration-300 ${barColor} ${
          active ? 'opacity-100' : 'opacity-65 group-hover:opacity-100'
        }`}
      />
      {children}
    </div>
  );
}

/**
 * DepthCard (GSAP quickTo perspective tilt + GlareHover directional sheen).
 */
export function DepthCard({ children, className = '', cursorType = 'media', maxTilt = 3.0 }) {
  const cardRef = useRef(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const el = cardRef.current;
    if (!el || reduceMotion) return undefined;
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;

    const rotX = gsap.quickTo(el, 'rotationX', { duration: 0.32, ease: 'power3.out' });
    const rotY = gsap.quickTo(el, 'rotationY', { duration: 0.32, ease: 'power3.out' });

    gsap.set(el, { transformPerspective: 1000, transformStyle: 'preserve-3d' });

    if (maxTilt <= 0) {
      rotX(0);
      rotY(0);
    }

    const onMove = (e) => {
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
      const py = (e.clientY - rect.top) / Math.max(rect.height, 1);

      rotY(maxTilt > 0 ? (px - 0.5) * maxTilt * 2 : 0);
      rotX(maxTilt > 0 ? (0.5 - py) * maxTilt * 2 : 0);

      el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
    };

    const onLeave = () => {
      rotX(0);
      rotY(0);
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [maxTilt, reduceMotion]);

  return (
    <div
      ref={cardRef}
      data-cursor={cursorType}
      className={`glare-surface will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * GlareSurface (Glare Hover):
 * Directional specular reflection following cursor position across architectural media & panels.
 */
export function GlareSurface({ children, className = '', cursorType }) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();

  const handleMove = (event) => {
    if (reduceMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
    const y = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
    ref.current.style.setProperty('--gx', `${x.toFixed(1)}%`);
    ref.current.style.setProperty('--gy', `${y.toFixed(1)}%`);
  };

  return (
    <div
      ref={ref}
      data-cursor={cursorType}
      onPointerMove={handleMove}
      className={`glare-surface ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Interactive architectural card with subtle pointer-following highlight.
 */
export function SpotlightCard({ children, className = '' }) {
  const cardRef = useRef(null);
  const reduceMotion = useReducedMotion();

  const handleMouseMove = (event) => {
    if (reduceMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    cardRef.current.style.setProperty('--mx', `${x}px`);
    cardRef.current.style.setProperty('--my', `${y}px`);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className={`spotlight-card transition-colors duration-300 ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Smooth numerical counter with subtle hover emphasis.
 */
export function AnimatedCounter({ value, decimals = 1, suffix = '', prefix = '' }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const reduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(reduceMotion ? value : 0);

  useEffect(() => {
    if (!isInView) return;
    if (reduceMotion) {
      setDisplayValue(value);
      return;
    }

    const controls = animate(displayValue, value, {
      duration: 0.85,
      ease: EASE_STUDIO,
      onUpdate(latest) {
        setDisplayValue(latest);
      },
    });

    return () => controls.stop();
  }, [isInView, reduceMotion, value]);

  const formatted = Number(displayValue).toFixed(decimals);

  return (
    <span
      ref={ref}
      className="inline-block tabular-nums transition-transform duration-200 hover:scale-[1.03]"
    >
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
