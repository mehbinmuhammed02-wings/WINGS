import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import AnimatedColorWall from './components/AnimatedColorWall';
import InteractiveCursor from './components/InteractiveCursor';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import SectionPlaceholders from './components/SectionPlaceholders';
import { fetchSystemHealth } from './services/api';
import { useMicrogridSimulation } from './hooks/useMicrogridSimulation';

gsap.registerPlugin(ScrollTrigger);

const SECTION_IDS = ['home', 'model-3d', 'how-it-works', 'dashboard', 'marketplace', 'about'];

export default function App() {
  const [demoActive, setDemoActive] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [healthState, setHealthState] = useState({
    loading: true,
    connected: false,
    data: null,
    error: null,
  });
  const simulation = useMicrogridSimulation(healthState);

  useEffect(() => {
    let active = true;

    async function checkBackend() {
      try {
        const data = await fetchSystemHealth();
        if (active) {
          setHealthState({
            loading: false,
            connected: data.status === 'ok',
            data,
            error: null,
          });
        }
      } catch (err) {
        if (active) {
          setHealthState({
            loading: false,
            connected: false,
            data: null,
            error: err.message,
          });
        }
      }
    }

    checkBackend();
    return () => {
      active = false;
    };
  }, []);

  // GSAP ScrollTrigger transitions: drives active section colour wall & navbar indicator smoothly
  useEffect(() => {
    const ctx = gsap.context(() => {
      SECTION_IDS.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;

        ScrollTrigger.create({
          trigger: el,
          start: 'top 52%',
          end: 'bottom 48%',
          onEnter: () => setActiveSection(id),
          onEnterBack: () => setActiveSection(id),
        });
      });
    });

    return () => ctx.revert();
  }, []);

  const handleStartDemo = () => {
    setDemoActive(true);
    simulation.actions.startDemo();
    setActiveSection('model-3d');
    const target = document.getElementById('model-3d');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleResetDemo = () => {
    setDemoActive(false);
    simulation.actions.resetSimulation();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen text-warmWhite">
        {/* Continuous Silk + Aurora + Grainient animated colour wall */}
        <AnimatedColorWall activeSection={activeSection} />

        {/* Desktop custom cursor companion (native pointer always remains visible) */}
        <InteractiveCursor />

        <div className="relative z-10">
          <Navbar
            onStartDemo={handleStartDemo}
            isRecording={simulation.isRecording}
            activeSection={activeSection}
          />

          <main>
            <HeroSection
              onStartDemo={handleStartDemo}
              isRecording={simulation.isRecording}
              transactionCount={simulation.transactions.length}
              healthState={healthState}
            />
            <SectionPlaceholders
              demoActive={demoActive}
              onResetDemo={handleResetDemo}
              healthState={healthState}
              simulation={simulation}
            />
          </main>

          <footer className="border-t border-slateBlue/60 bg-midnightGraphite/75 py-8 backdrop-blur-md">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 font-mono text-xs text-mutedGrey sm:px-6 lg:px-8">
              <span>WINGS — PEER-TO-PEER SOLAR ENERGY TRADING SYSTEM</span>
              <span>Generate. Share. Trade. Power the Future.</span>
            </div>
          </footer>
        </div>
      </div>
    </MotionConfig>
  );
}
