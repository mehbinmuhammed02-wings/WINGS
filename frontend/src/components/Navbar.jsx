import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll } from 'framer-motion';
import { Menu, Play, X } from 'lucide-react';
import { MagneticButton } from './MotionPrimitives';
import { SolarSunIcon } from './SolarIconSystem';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'model-3d', label: '3D Model', href: '#model-3d' },
  { id: 'how-it-works', label: 'How It Works', href: '#how-it-works' },
  { id: 'dashboard', label: 'Dashboard', href: '#dashboard' },
  { id: 'marketplace', label: 'Marketplace', href: '#marketplace' },
  { id: 'about', label: 'About', href: '#about' },
];

export default function Navbar({ onStartDemo, isRecording = false, activeSection = 'home' }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  const handleDemoClick = () => {
    setMobileOpen(false);
    onStartDemo();
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slateBlue/60 bg-midnightGraphite/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Chamfered Brand Emblem & WINGS Wordmark */}
        <a
          href="#home"
          aria-label="WINGS Home"
          className="group flex items-center gap-3 text-warmWhite transition hover:opacity-95"
        >
          <div className="icon-chamfer surface-metal relative flex h-10 w-10 items-center justify-center transition-transform duration-300 group-hover:scale-105">
            <SolarSunIcon className="h-5 w-5 text-solarAmber" active />
          </div>
          <div className="leading-tight">
            <span className="inline-flex items-center gap-1.5 font-display text-base font-bold tracking-[0.24em] text-warmWhite transition-colors group-hover:text-softCyan sm:text-lg">
              <span>WINGS</span>
              <span className="h-1.5 w-1.5 rounded-full bg-solarAmber" />
            </span>
            <span className="mt-0.5 block h-[1.5px] w-full origin-left bg-gradient-to-r from-solarAmber via-teal to-transparent opacity-80 transition-opacity group-hover:opacity-100" />
            <span className="mt-0.5 block font-mono text-[9.5px] uppercase tracking-[0.2em] text-mutedGrey">
              P2P Solar System
            </span>
          </div>
        </a>

        {/* Desktop Navigation with Precision Active Pill */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 rounded-full border border-slateBlue bg-deepNavy/75 p-1 backdrop-blur-md lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.href}
                href={item.href}
                className={`relative rounded-full px-3.5 py-1.5 font-sans text-xs font-medium tracking-wide transition-all duration-200 ${
                  isActive
                    ? 'font-semibold text-midnightGraphite'
                    : 'text-mutedGrey hover:tracking-[0.04em] hover:text-warmWhite'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 360, damping: 30 }
                    }
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-softCyan to-warmWhite"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Desktop Magnetic + Ripple CTA */}
        <div className="hidden items-center gap-3 lg:flex">
          <MagneticButton
            onClick={handleDemoClick}
            disabled={isRecording}
            className="group rounded-full border border-solarAmber/70 bg-solarAmber px-5 py-2 font-mono text-xs font-semibold uppercase tracking-[0.15em] text-midnightGraphite shadow-amberSoft transition-colors hover:border-softCyan hover:bg-softCyan"
          >
            <Play className="h-3.5 w-3.5 fill-midnightGraphite transition-transform duration-300 group-hover:translate-x-0.5" />
            <span>{isRecording ? 'RECORDING...' : 'START DEMO'}</span>
          </MagneticButton>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="surface-metal icon-chamfer inline-flex items-center justify-center p-2.5 text-warmWhite transition active:scale-95 lg:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5 text-solarAmber" strokeWidth={1.65} />
          ) : (
            <Menu className="h-5 w-5" strokeWidth={1.65} />
          )}
        </button>
      </div>

      {/* Scroll-linked progress hairline */}
      <motion.div
        style={reduceMotion ? undefined : { scaleX: scrollYProgress }}
        className="h-[2px] w-full origin-left bg-gradient-to-r from-solarAmber via-teal to-softCyan opacity-85"
      />

      {/* Responsive Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-slateBlue/60 bg-deepNavy/95 px-4 pb-5 pt-3 backdrop-blur-xl lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={handleLinkClick}
                    className={`flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition active:scale-[0.98] ${
                      isActive
                        ? 'border border-softCyan/45 bg-slateBlue/65 text-softCyan'
                        : 'text-mutedGrey hover:bg-slateBlue/35 hover:text-warmWhite'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && <span className="h-1.5 w-1.5 rounded-full bg-solarAmber" />}
                  </a>
                );
              })}
            </nav>

            <button
              type="button"
              disabled={isRecording}
              onClick={handleDemoClick}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-solarAmber px-4 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-midnightGraphite shadow-amberSoft transition active:scale-[0.97] disabled:opacity-60"
            >
              <Play className="h-4 w-4 fill-midnightGraphite" />
              {isRecording ? 'RECORDING...' : 'START DEMO'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
