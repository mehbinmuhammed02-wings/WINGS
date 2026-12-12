import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import gsap from 'gsap';

/**
 * GSAP quickTo() Precision Cursor Companion.
 * Enhances — NEVER replaces or hides — the native operating-system cursor.
 * Renders a high-contrast thin ring + central indicator point with dual dark/light contrast,
 * soft illumination aura, and contextual states across buttons, text, and 3D scenes.
 */
export default function InteractiveCursor() {
  const reduceMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState('default'); // 'default' | 'action' | 'text' | 'inspect'

  const outerRef = useRef(null);
  const dotRef = useRef(null);
  const haloRef = useRef(null);
  const visibleRef = useRef(false);
  const modeRef = useRef('default');

  useEffect(() => {
    if (reduceMotion) return undefined;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) return undefined;

    setEnabled(true);

    const outerEl = outerRef.current;
    const dotEl = dotRef.current;
    const haloEl = haloRef.current;

    if (!outerEl || !dotEl || !haloEl) return undefined;

    gsap.set([outerEl, dotEl, haloEl], { xPercent: -50, yPercent: -50 });

    const xOuter = gsap.quickTo(outerEl, 'x', { duration: 0.24, ease: 'power3.out' });
    const yOuter = gsap.quickTo(outerEl, 'y', { duration: 0.24, ease: 'power3.out' });

    const xDot = gsap.quickTo(dotEl, 'x', { duration: 0.09, ease: 'power2.out' });
    const yDot = gsap.quickTo(dotEl, 'y', { duration: 0.09, ease: 'power2.out' });

    const xHalo = gsap.quickTo(haloEl, 'x', { duration: 0.42, ease: 'power3.out' });
    const yHalo = gsap.quickTo(haloEl, 'y', { duration: 0.42, ease: 'power3.out' });

    const onMove = (e) => {
      if (!visibleRef.current) {
        visibleRef.current = true;
        setVisible(true);
      }
      const cx = e.clientX;
      const cy = e.clientY;

      xOuter(cx);
      yOuter(cy);
      xDot(cx);
      yDot(cy);
      xHalo(cx);
      yHalo(cy);

      const target = e.target;
      if (target && target.closest) {
        let nextMode = 'default';
        if (target.closest('[data-cursor="3d"], [data-cursor="media"]')) {
          nextMode = 'inspect';
        } else if (target.closest('a, button, input, [data-cursor="interactive"]')) {
          nextMode = 'action';
        } else if (target.closest('h1, h2, p, [data-cursor="text"]')) {
          nextMode = 'text';
        }
        if (nextMode !== modeRef.current) {
          modeRef.current = nextMode;
          setMode(nextMode);
        }
      }
    };

    const onLeaveWindow = () => {
      visibleRef.current = false;
      setVisible(false);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeaveWindow);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeaveWindow);
    };
  }, [reduceMotion, enabled]);

  if (!enabled) return null;

  const isAction = mode === 'action';
  const isText = mode === 'text';
  const isInspect = mode === 'inspect';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9990] overflow-hidden transition-opacity duration-200"
      style={{ opacity: visible ? 1 : 0 }}
    >
      {/* Subtle restrained atmospheric light following pointer */}
      <div
        ref={haloRef}
        className="fixed left-0 top-0 h-44 w-44 rounded-full transition-opacity duration-300"
        style={{
          opacity: isInspect ? 0.72 : 0.42,
          background:
            'radial-gradient(circle, rgba(41,199,183,0.14) 0%, rgba(131,229,222,0.07) 42%, transparent 72%)',
        }}
      />

      {/* High-contrast thin outer ring (double-stroke shadow works on both dark & light areas) */}
      <div
        ref={outerRef}
        className={`fixed left-0 top-0 flex items-center justify-center rounded-full transition-[width,height,border-color,background-color] duration-200 ${
          isInspect
            ? 'h-12 w-12 border-[1.5px] border-teal bg-teal/10'
            : isAction
              ? 'h-10 w-10 border-[1.5px] border-solarAmber bg-solarAmber/10'
              : isText
                ? 'h-7 w-7 border border-softCyan/75 bg-midnightGraphite/15'
                : 'h-8 w-8 border border-softCyan/85'
        }`}
        style={{
          boxShadow: '0 0 0 1px rgba(16, 24, 32, 0.72), 0 0 12px rgba(41, 199, 183, 0.16)',
        }}
      />

      {/* Small central indicator point */}
      <div
        ref={dotRef}
        className={`fixed left-0 top-0 rounded-full transition-[width,height,background-color] duration-150 ${
          isAction
            ? 'h-2 w-2 bg-solarAmber'
            : isInspect
              ? 'h-2 w-2 bg-teal'
              : 'h-1.5 w-1.5 bg-warmWhite'
        }`}
        style={{
          boxShadow: '0 0 0 1px rgba(16, 24, 32, 0.85)',
        }}
      />
    </div>
  );
}
