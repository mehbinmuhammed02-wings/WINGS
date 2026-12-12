import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const EASE_EDITORIAL = [0.22, 1, 0.36, 1];

/**
 * VariableProximityText:
 * Letters respond smoothly to pointer distance using Sora's variable weight axis,
 * gentle lift, and Soft Cyan accent without sacrificing readability.
 */
export function VariableProximityText({ text, delay = 0, className = '', radius = 140 }) {
  const containerRef = useRef(null);
  const charRefs = useRef([]);
  const centersRef = useRef([]);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) return undefined;
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (!isFinePointer) return undefined;

    const measureCenters = () => {
      centersRef.current = charRefs.current.map((el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
    };

    const timer = setTimeout(measureCenters, 650);
    window.addEventListener('resize', measureCenters);
    window.addEventListener('scroll', measureCenters, { passive: true });

    let rafPending = false;
    let pointerX = -9999;
    let pointerY = -9999;

    const updateChars = () => {
      rafPending = false;
      charRefs.current.forEach((el, idx) => {
        const c = centersRef.current[idx];
        if (!el || !c) return;
        const dx = pointerX - c.x;
        const dy = pointerY - c.y;
        const dist = Math.hypot(dx, dy);

        if (dist < radius) {
          const proximity = 1 - dist / radius;
          const scale = 1 + proximity * 0.12;
          const lift = -proximity * 3.5;
          const weight = Math.round(520 + proximity * 260);
          el.style.transform = `translate3d(0, ${lift.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
          el.style.fontVariationSettings = `'wght' ${weight}`;
          el.style.fontWeight = String(weight);
          el.style.color = proximity > 0.42 ? '#83E5DE' : '';
        } else {
          el.style.transform = 'translate3d(0, 0, 0) scale(1)';
          el.style.fontVariationSettings = "'wght' 700";
          el.style.fontWeight = '';
          el.style.color = '';
        }
      });
    };

    const handleMove = (e) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(updateChars);
      }
    };

    const handleLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(updateChars);
      }
    };

    const node = containerRef.current;
    if (node) {
      node.addEventListener('pointerenter', measureCenters);
      node.addEventListener('pointermove', handleMove);
      node.addEventListener('pointerleave', handleLeave);
    }

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', measureCenters);
      window.removeEventListener('scroll', measureCenters);
      if (node) {
        node.removeEventListener('pointerenter', measureCenters);
        node.removeEventListener('pointermove', handleMove);
        node.removeEventListener('pointerleave', handleLeave);
      }
    };
  }, [radius, reduceMotion]);

  const chars = Array.from(text);

  return (
    <span ref={containerRef} data-cursor="text" className={`inline-block ${className}`} aria-label={text}>
      {chars.map((char, index) => (
        <span key={index} className="inline-block overflow-hidden align-bottom">
          <motion.span
            ref={(el) => {
              charRefs.current[index] = el;
            }}
            initial={reduceMotion ? false : { y: '112%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{
              duration: 0.65,
              delay: delay + index * 0.024,
              ease: EASE_EDITORIAL,
            }}
            className="inline-block transition-[color] duration-150 will-change-transform"
          >
            {char === ' ' ? '\u00A0' : char}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/**
 * ShinyGradientText:
 * Subtle Solar Amber -> Warm White -> Soft Cyan -> Electric Teal light sweep.
 */
export function ShinyGradientText({ text, delay = 0.25, className = '' }) {
  const reduceMotion = useReducedMotion();
  const words = text.split(' ');

  return (
    <span data-cursor="text" className={`inline-block ${className}`} aria-label={text}>
      {words.map((word, index) => (
        <span key={index} className="mr-[0.26em] inline-block overflow-hidden align-bottom last:mr-0">
          <motion.span
            initial={reduceMotion ? false : { y: '115%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{
              duration: 0.72,
              delay: delay + index * 0.1,
              ease: EASE_EDITORIAL,
            }}
            className="shiny-gradient-text inline-block"
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/**
 * BlurFocusText + subtle TextPressure hover response.
 */
export function BlurFocusText({ text, delay = 0.42, className = '' }) {
  const reduceMotion = useReducedMotion();
  const words = text.split(' ');

  return (
    <span data-cursor="text" className={`inline-block ${className}`} aria-label={text}>
      {words.map((word, wordIdx) => (
        <span key={wordIdx} className="mr-[0.26em] inline-block last:mr-0">
          {Array.from(word).map((char, charIdx) => (
            <motion.span
              key={charIdx}
              initial={reduceMotion ? false : { opacity: 0, filter: 'blur(9px)', y: 12 }}
              animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
              whileHover={
                reduceMotion
                  ? undefined
                  : {
                      scaleY: 1.09,
                      scaleX: 0.96,
                      color: '#F4B942',
                      transition: { duration: 0.15 },
                    }
              }
              transition={{
                duration: 0.58,
                delay: delay + wordIdx * 0.12 + charIdx * 0.02,
                ease: EASE_EDITORIAL,
              }}
              className="inline-block origin-bottom will-change-transform"
            >
              {char}
            </motion.span>
          ))}
        </span>
      ))}
    </span>
  );
}

/**
 * TrueFocusTagline:
 * Cycles understated corner focus brackets across Generate / Share / Trade.
 */
export function TrueFocusTagline({ words = ['Generate.', 'Share.', 'Trade.'], tail = 'Power the Future.' }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [manualLock, setManualLock] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion || manualLock) return undefined;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % words.length);
    }, 2500);
    return () => clearInterval(timer);
  }, [manualLock, reduceMotion, words.length]);

  const accentColors = [
    'border-solarAmber text-solarAmber',
    'border-teal text-teal',
    'border-softCyan text-softCyan',
  ];

  return (
    <div
      onMouseLeave={() => setManualLock(false)}
      className="flex flex-wrap items-center gap-x-3 gap-y-2 font-display text-xl font-semibold tracking-tight sm:text-2xl"
    >
      {words.map((word, idx) => {
        const focused = activeIdx === idx;
        const accentClass = accentColors[idx % accentColors.length];

        return (
          <button
            key={word}
            type="button"
            onMouseEnter={() => {
              setManualLock(true);
              setActiveIdx(idx);
            }}
            onClick={() => {
              setManualLock(true);
              setActiveIdx(idx);
            }}
            className="relative px-2 py-0.5 transition-all duration-300 focus-visible:outline-none"
            style={{
              filter: reduceMotion || focused ? 'blur(0px)' : 'blur(1.2px)',
              opacity: focused ? 1 : 0.56,
            }}
          >
            <span className={focused ? 'text-warmWhite' : 'text-mutedGrey'}>{word}</span>
            {focused && (
              <motion.span
                layoutId="true-focus-brackets"
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 360, damping: 28 }
                }
                className={`pointer-events-none absolute inset-0 ${accentClass}`}
              >
                <span className="absolute left-0 top-0 h-2 w-2 border-l-2 border-t-2 border-current" />
                <span className="absolute right-0 top-0 h-2 w-2 border-r-2 border-t-2 border-current" />
                <span className="absolute bottom-0 left-0 h-2 w-2 border-b-2 border-l-2 border-current" />
                <span className="absolute bottom-0 right-0 h-2 w-2 border-b-2 border-r-2 border-current" />
              </motion.span>
            )}
          </button>
        );
      })}
      <span className="font-normal text-mutedGrey">{tail}</span>
    </div>
  );
}

/**
 * MaskedRevealHeading (GSAP ScrollTrigger Split Word Reveal):
 * Smooth word-by-word upward mask entrance with subtle hover colour lift.
 */
export function MaskedRevealHeading({ text, className = '', as: Tag = 'h2' }) {
  const headingRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const words = text.split(' ');

  useEffect(() => {
    const el = headingRef.current;
    if (!el || reduceMotion) return undefined;

    const wordNodes = el.querySelectorAll('[data-split-word]');
    const ctx = gsap.context(() => {
      gsap.fromTo(
        wordNodes,
        { yPercent: 110, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.76,
          stagger: 0.06,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 87%',
            once: true,
          },
        }
      );
    }, el);

    return () => ctx.revert();
  }, [reduceMotion, text]);

  return (
    <Tag
      ref={headingRef}
      data-cursor="text"
      className={`transition-colors duration-300 hover:text-warmWhite ${className}`}
      aria-label={text}
    >
      {words.map((word, idx) => (
        <span key={idx} className="mr-[0.26em] inline-block overflow-hidden align-bottom last:mr-0">
          <span
            data-split-word
            className="inline-block transition-colors duration-200 hover:text-softCyan will-change-transform"
          >
            {word}
          </span>
        </span>
      ))}
    </Tag>
  );
}

/**
 * ScrollRevealParagraph:
 * Understated readable scroll entrance and subtle focus illumination for body copy
 * without distracting per-letter distortion.
 */
export function ScrollRevealParagraph({ children, delay = 0, className = '' }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <p className={className}>{children}</p>;
  }

  return (
    <motion.p
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.55, delay, ease: EASE_EDITORIAL }}
      className={`transition-colors duration-300 hover:text-warmWhite ${className}`}
    >
      {children}
    </motion.p>
  );
}

/**
 * ScrollFloatNumeral (GSAP ScrollTrigger scrubbed parallax).
 */
export function ScrollFloatNumeral({ numeral, className = '' }) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduceMotion) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { y: 18 },
        {
          y: -18,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
        }
      );
    }, el);

    return () => ctx.revert();
  }, [reduceMotion]);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none select-none font-display font-extrabold leading-none tracking-tighter text-warmWhite/[0.06] ${className}`}
    >
      {numeral}
    </span>
  );
}

/**
 * InteractiveUnderlineWord:
 * Editorial keyword with animated gradient underline bar.
 */
export function InteractiveUnderlineWord({ children, accent = 'amber' }) {
  const barColor =
    accent === 'teal'
      ? 'from-teal via-softCyan to-teal'
      : 'from-solarAmber via-softCyan to-teal';

  return (
    <motion.span
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.97 }}
      className="group relative inline-block cursor-default font-semibold text-warmWhite transition-colors hover:text-softCyan"
    >
      <span>{children}</span>
      <span
        className={`absolute -bottom-0.5 left-0 h-[1.5px] w-full origin-left scale-x-75 bg-gradient-to-r ${barColor} opacity-75 transition-all duration-300 group-hover:scale-x-100 group-hover:opacity-100`}
      />
    </motion.span>
  );
}

/**
 * ScrambledMonoLabel:
 * Technical monospaced label with subtle glyph resolution on hover.
 */
const GLYPHS = '0123456789ABCDEF+-/';

export function ScrambledMonoLabel({ text, className = '' }) {
  const [output, setOutput] = useState(text);
  const reduceMotion = useReducedMotion();

  const triggerScramble = () => {
    if (reduceMotion) return;
    let frame = 0;
    const total = text.length + 6;
    const interval = setInterval(() => {
      frame += 1;
      const next = text
        .split('')
        .map((char, idx) => {
          if (char === ' ' || char === '—' || char === '.' || char === '/') return char;
          if (idx < frame - 3) return char;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join('');
      setOutput(next);
      if (frame >= total) {
        clearInterval(interval);
        setOutput(text);
      }
    }, 26);
  };

  useEffect(() => {
    setOutput(text);
  }, [text]);

  return (
    <span onMouseEnter={triggerScramble} className={`font-mono transition-colors hover:text-softCyan ${className}`}>
      {output}
    </span>
  );
}

/**
 * ScrollVelocityStrip:
 * Continuous smooth architectural ticker whose velocity responds to scroll speed.
 */
export function ScrollVelocityStrip({ items }) {
  const reduceMotion = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 68, stiffness: 170 });
  const velocityFactor = useTransform(smoothVelocity, [-1400, 0, 1400], [-1.6, 0, 1.6], {
    clamp: true,
  });
  const directionRef = useRef(1);

  useAnimationFrame((_, delta) => {
    if (reduceMotion) return;
    const vel = velocityFactor.get();
    if (vel < -0.05) directionRef.current = -1;
    else if (vel > 0.05) directionRef.current = 1;

    // Gentle, fluid velocity significantly slower while preserving scroll-up -> right / scroll-down -> left
    const speed = 2.6 + Math.min(Math.abs(vel) * 2.4, 7.2);
    const moveBy = directionRef.current * speed * (delta / 1000);
    let next = baseX.get() - moveBy;
    if (next <= -50) next += 50;
    if (next > 0) next -= 50;
    baseX.set(next);
  });

  const xTransform = useTransform(baseX, (v) => `${v}%`);

  return (
    <div className="relative overflow-hidden border-y border-slateBlue/50 bg-deepNavy/45 py-3 backdrop-blur-sm">
      <motion.div
        style={reduceMotion ? undefined : { x: xTransform }}
        className="flex w-max items-center gap-10 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.26em] text-mutedGrey"
      >
        {[...items, ...items, ...items, ...items].map((label, idx) => (
          <span key={idx} className="inline-flex items-center gap-10">
            <span>{label}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-teal/80" />
          </span>
        ))}
      </motion.div>
    </div>
  );
}
