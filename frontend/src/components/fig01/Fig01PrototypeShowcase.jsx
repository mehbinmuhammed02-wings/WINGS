import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  BatteryCharging,
  Cable,
  Cpu,
  Lock,
  Move3d,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sun,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  FIG01_COMPONENTS,
  FIG01_DEFAULT_CAMERA,
  FIG01_WIRE_LEGEND,
} from '../../data/fig01HardwareData';
import { DepthCard } from '../MotionPrimitives';
import { WebGLErrorBoundary } from '../SolarScenePreview';
import Fig01PrototypeModel from './Fig01PrototypeModel';
import Fig01StationaryCamera from './Fig01StationaryCamera';

function createInitialBenchState() {
  return {
    demoRunning: false,
    solarOn: true,
    batteryPct: 68,
    busVoltage: 5.0,
    currentMa: 0,
    powerW: 0.0,
    pvVoltage: 11.8,
  };
}

export default function Fig01PrototypeShowcase({ isVisible = true, healthState }) {
  const [sim, setSim] = useState(createInitialBenchState);
  const [isInteractive, setIsInteractive] = useState(false);
  const [selectedComponent, setSelectedComponent] = useState(null);
  const [selectedWire, setSelectedWire] = useState(null);
  const [focusRequest, setFocusRequest] = useState({
    nonce: 0,
    position: FIG01_DEFAULT_CAMERA.position,
    target: FIG01_DEFAULT_CAMERA.target,
  });
  const [zoomCommand, setZoomCommand] = useState({ nonce: 0, direction: 'in' });
  const showcaseRootRef = useRef(null);
  const viewportRef = useRef(null);

  // Deactivate 3D drag capture cleanly when clicking outside Fig. 01
  useEffect(() => {
    if (!isInteractive) return undefined;

    const handleOutsidePointerDown = (event) => {
      if (showcaseRootRef.current && !showcaseRootRef.current.contains(event.target)) {
        setIsInteractive(false);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [isInteractive]);

  // Allow Ctrl + Wheel zoom strictly while active without ever blocking normal page wheel scrolling
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || !isInteractive) return undefined;

    const handleWheel = (event) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      setZoomCommand((prev) => ({
        nonce: prev.nonce + 1,
        direction: event.deltaY < 0 ? 'in' : 'out',
      }));
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [isInteractive]);

  // Live simulated hardware telemetry tick when Demo is active
  useEffect(() => {
    if (!sim.demoRunning) return undefined;

    const timer = setInterval(() => {
      setSim((prev) => {
        const charging = prev.solarOn;
        const nextBatt = charging
          ? Math.min(98, Number((prev.batteryPct + 0.5).toFixed(1)))
          : Math.max(18, Number((prev.batteryPct - 0.3).toFixed(1)));

        const jitter = (Math.random() - 0.5) * 18;
        const pvVoltage = charging ? Number((11.6 + Math.random() * 0.5).toFixed(1)) : 0.0;
        const currentMa = charging
          ? Math.round(410 + jitter)
          : nextBatt > 18
            ? Math.round(240 + jitter * 0.6)
            : 0;
        const busVoltage = charging || nextBatt > 18 ? 5.0 : 0.0;
        const powerW = Number(((busVoltage * currentMa) / 1000).toFixed(2));

        return {
          ...prev,
          batteryPct: nextBatt,
          pvVoltage,
          busVoltage,
          currentMa,
          powerW,
        };
      });
    }, 900);

    return () => clearInterval(timer);
  }, [sim.demoRunning, sim.solarOn]);

  const handleStartDemo = () => {
    setSim((prev) => ({
      ...prev,
      demoRunning: true,
      busVoltage: 5.0,
      pvVoltage: prev.solarOn ? 11.8 : 0.0,
      currentMa: prev.solarOn ? 415 : 240,
      powerW: prev.solarOn ? 2.08 : 1.2,
    }));
  };

  const handleTogglePause = () => {
    setSim((prev) => ({
      ...prev,
      demoRunning: !prev.demoRunning,
    }));
  };

  const handleResetDemo = () => {
    setSim(createInitialBenchState());
  };

  const handleToggleSolar = () => {
    setSim((prev) => {
      const nextSolar = !prev.solarOn;
      return {
        ...prev,
        solarOn: nextSolar,
        pvVoltage: nextSolar ? 11.8 : 0.0,
        currentMa: prev.demoRunning ? (nextSolar ? 415 : 240) : 0,
        powerW: prev.demoRunning ? (nextSolar ? 2.08 : 1.2) : 0.0,
      };
    });
  };

  const handleResetView = () => {
    setSelectedComponent(null);
    setSelectedWire(null);
    setIsInteractive(false);
    setFocusRequest((prev) => ({
      nonce: prev.nonce + 1,
      position: FIG01_DEFAULT_CAMERA.position,
      target: FIG01_DEFAULT_CAMERA.target,
    }));
  };

  const handleFocusComponent = (comp) => {
    if (!comp) return;
    setIsInteractive(true);
    setFocusRequest((prev) => ({
      nonce: prev.nonce + 1,
      position: [comp.position[0] + 1.35, comp.position[1] + 0.95, comp.position[2] + 1.55],
      target: comp.position,
    }));
  };

  const triggerZoom = (direction) => {
    setIsInteractive(true);
    setZoomCommand((prev) => ({
      nonce: prev.nonce + 1,
      direction,
    }));
  };

  return (
    <div ref={showcaseRootRef} className="space-y-3">
      {/* Match Fig. 02 DepthCard GSAP quickTo tilt + glare-surface hover feedback */}
      <WebGLErrorBoundary>
        <DepthCard
          cursorType="media"
          maxTilt={isInteractive ? 0 : 2.6}
          className="chamfer-panel relative flex flex-col overflow-hidden bg-midnightGraphite/75"
        >
          {/* Top Engineering Frame Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slateBlue/60 bg-deepNavy/75 px-4 py-3">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-mutedGrey">
              <span>FIG. 01 — ARCHITECTURAL MICROGRID</span>
              <span className="hidden rounded border border-white/10 bg-midnightGraphite/80 px-1.5 py-0.5 text-[9.5px] text-softCyan sm:inline-block">
                HARDWARE BENCH PROTOTYPE [SIMULATED]
              </span>
            </div>

            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em]">
              <span
                className={`flex items-center gap-1.5 ${
                  sim.demoRunning && sim.solarOn
                    ? 'text-solarAmber'
                    : sim.demoRunning
                      ? 'text-softCyan'
                      : 'text-mutedGrey'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    sim.demoRunning && sim.solarOn
                      ? 'bg-solarAmber animate-pulse'
                      : sim.demoRunning
                        ? 'bg-teal animate-pulse'
                        : 'bg-slateBlue'
                  }`}
                />
                {sim.demoRunning
                  ? sim.solarOn
                    ? 'SOLAR CHARGING + WI-FI TX'
                    : 'BATTERY DISCHARGE + WI-FI TX'
                  : 'STATIONARY MODEL READY'}
              </span>
            </div>
          </div>

          {/* Interactive 3D Canvas Viewport */}
          <div
            ref={viewportRef}
            className="relative h-[360px] w-full sm:h-[420px] lg:h-[455px]"
          >
            {/* Canvas never intercepts pointer/wheel events until deliberately clicked */}
            <div
              className="h-full w-full"
              style={{
                pointerEvents: isInteractive ? 'auto' : 'none',
                touchAction: isInteractive ? 'none' : 'pan-y',
              }}
            >
              <Canvas
                shadows
                dpr={[1, 1.5]}
                frameloop={isVisible ? 'always' : 'demand'}
                gl={{ alpha: true, antialias: true }}
                camera={{ position: FIG01_DEFAULT_CAMERA.position, fov: 39 }}
                onPointerMissed={() => {
                  setSelectedComponent(null);
                  setSelectedWire(null);
                }}
              >
                <ambientLight intensity={0.78} color="#F2F4F1" />
                <directionalLight
                  castShadow
                  position={[-4.5, 7.5, 4.5]}
                  intensity={sim.solarOn ? 1.85 : 0.85}
                  color={sim.solarOn ? '#FFE2A8' : '#8BA4C0'}
                  shadow-mapSize={[1024, 1024]}
                />
                <pointLight position={[3.5, 3.2, 3.5]} intensity={0.95} color="#29C7B7" />
                <pointLight position={[-2.5, 2.2, 2.8]} intensity={0.6} color="#83E5DE" />

                <Suspense fallback={null}>
                  <Fig01PrototypeModel
                    sim={sim}
                    selectedComponentId={selectedComponent?.id}
                    selectedWireId={selectedWire?.id}
                    onSelectComponent={(comp) => {
                      setSelectedWire(null);
                      setSelectedComponent(comp);
                    }}
                    onSelectWire={(wire) => {
                      setSelectedComponent(null);
                      setSelectedWire(wire);
                    }}
                    onFocusComponent={handleFocusComponent}
                  />
                  <Fig01StationaryCamera
                    enabled={isInteractive}
                    focusRequest={focusRequest}
                    zoomCommand={zoomCommand}
                  />
                </Suspense>
              </Canvas>
            </div>

            {/* Click-to-Activate Gate: allows Fig. 02 hover & smooth page scroll until clicked */}
            {!isInteractive && (
              <button
                type="button"
                onClick={() => setIsInteractive(true)}
                aria-label="Click Fig. 01 to activate interactive 3D rotation and inspection"
                className="absolute inset-0 z-10 cursor-pointer bg-transparent focus:outline-none"
              >
                <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-md border border-softCyan/40 bg-midnightGraphite/90 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-softCyan shadow-md backdrop-blur-sm">
                  <Move3d className="h-3.5 w-3.5 text-teal" />
                  <span>Click to Interact</span>
                </span>
              </button>
            )}

            {/* Active 3D Interaction Toolbar (Zoom + Deactivate) */}
            {isInteractive && (
              <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => triggerZoom('in')}
                  aria-label="Zoom in 3D view"
                  title="Zoom In (or Ctrl + Scroll)"
                  className="rounded-md border border-slateBlue bg-midnightGraphite/90 p-1.5 text-softCyan hover:border-softCyan/60 transition"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerZoom('out')}
                  aria-label="Zoom out 3D view"
                  title="Zoom Out (or Ctrl + Scroll)"
                  className="rounded-md border border-slateBlue bg-midnightGraphite/90 p-1.5 text-softCyan hover:border-softCyan/60 transition"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsInteractive(false)}
                  aria-label="Exit 3D interaction and lock view"
                  className="inline-flex items-center gap-1 rounded-md border border-softCyan/50 bg-midnightGraphite/95 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-warmWhite hover:border-solarAmber transition"
                >
                  <Lock className="h-3 w-3 text-teal" />
                  <span>Lock 3D</span>
                </button>
              </div>
            )}

            {/* Live Simulated Readings Pill Top-Left */}
            <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5 font-mono text-[10px]">
              <span className="rounded border border-white/10 bg-midnightGraphite/90 px-2 py-1 text-solarAmber backdrop-blur-sm">
                PV: {sim.solarOn ? `${sim.pvVoltage.toFixed(1)}V` : '0.0V (OFF)'}
              </span>
              <span className="rounded border border-white/10 bg-midnightGraphite/90 px-2 py-1 text-softCyan backdrop-blur-sm">
                Bus: {sim.busVoltage.toFixed(1)}V • {sim.currentMa} mA • {sim.powerW.toFixed(2)}W
              </span>
              <span className="rounded border border-white/10 bg-midnightGraphite/90 px-2 py-1 text-purple-300 backdrop-blur-sm">
                Batt: {Math.round(sim.batteryPct)}%
              </span>
              <span className="rounded border border-white/10 bg-midnightGraphite/90 px-2 py-1 text-emerald-300 backdrop-blur-sm">
                WINGS API: {healthState?.connected ? 'LINKED' : 'LOCAL SIM'}
              </span>
            </div>

            {/* Technical Component / Wire Inspector Drawer */}
            {(selectedComponent || selectedWire) && (
              <div className="absolute right-3 top-3 z-20 max-h-[calc(100%-3rem)] w-[calc(100%-1.5rem)] overflow-y-auto rounded-lg border border-softCyan/35 bg-midnightGraphite/95 p-3.5 text-xs text-warmWhite shadow-2xl backdrop-blur-md sm:w-[305px]">
                <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2.5">
                  <div>
                    <div className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-wider text-softCyan">
                      {selectedComponent ? (
                        <>
                          <Cpu className="h-3 w-3 text-teal" />
                          <span>Component Inspector</span>
                        </>
                      ) : (
                        <>
                          <Cable className="h-3 w-3 text-teal" />
                          <span>
                            {FIG01_WIRE_LEGEND[selectedWire.typeKey]?.label || 'Wire Connection'}
                          </span>
                        </>
                      )}
                    </div>
                    <h4 className="mt-0.5 font-display text-sm font-semibold text-warmWhite leading-snug">
                      {selectedComponent ? selectedComponent.name : selectedWire.name}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedComponent(null);
                      setSelectedWire(null);
                    }}
                    aria-label="Close inspection panel"
                    className="rounded border border-white/10 bg-deepNavy/80 p-1 text-mutedGrey hover:text-warmWhite"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {selectedComponent ? (
                  <div className="mt-2.5 space-y-2 text-[11px] leading-relaxed text-mutedGrey">
                    <p className="text-warmWhite/95">
                      <span className="font-mono text-[10px] uppercase text-teal">Purpose: </span>
                      {selectedComponent.purpose}
                    </p>
                    <p>
                      <span className="font-mono text-[10px] uppercase text-softCyan">How It Works: </span>
                      {selectedComponent.workingPrinciple}
                    </p>
                    <div className="rounded border border-white/10 bg-deepNavy/75 p-2 space-y-0.5">
                      <div>
                        <span className="font-mono text-[10px] text-solarAmber">Input: </span>
                        <span className="text-warmWhite/90">{selectedComponent.input}</span>
                      </div>
                      <div>
                        <span className="font-mono text-[10px] text-softCyan">Output: </span>
                        <span className="text-warmWhite/90">{selectedComponent.output}</span>
                      </div>
                    </div>
                    <p>
                      <span className="font-mono text-[10px] uppercase text-warmWhite/80">
                        Connections:{' '}
                      </span>
                      <span className="font-mono text-[10.5px] text-teal">
                        {selectedComponent.connections}
                      </span>
                    </p>
                    <p>
                      <span className="font-mono text-[10px] uppercase text-emerald-400">
                        Role in WINGS:{' '}
                      </span>
                      {selectedComponent.wingsRole}
                    </p>
                    <div className="flex items-start gap-1.5 rounded border border-solarAmber/30 bg-solarAmber/10 p-2 text-[10.5px] text-warmWhite/90">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-solarAmber" />
                      <span>{selectedComponent.safetyNote}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleFocusComponent(selectedComponent)}
                      className="w-full rounded border border-teal/40 bg-teal/15 py-1.5 font-mono text-[10.5px] text-softCyan hover:bg-teal/25 transition"
                    >
                      Double-Click or Tap Here to Zoom In
                    </button>
                  </div>
                ) : (
                  <div className="mt-2.5 space-y-2 text-[11px] leading-relaxed text-mutedGrey">
                    <div className="rounded border border-white/10 bg-deepNavy/75 p-2 space-y-1">
                      <div>
                        <span className="font-mono text-[10px] text-solarAmber">Source: </span>
                        <span className="text-warmWhite">{selectedWire.sourceName}</span>
                      </div>
                      <div>
                        <span className="font-mono text-[10px] text-softCyan">Destination: </span>
                        <span className="text-warmWhite">{selectedWire.destName}</span>
                      </div>
                      <div>
                        <span className="font-mono text-[10px] text-teal">Type: </span>
                        <span className="text-warmWhite">
                          {FIG01_WIRE_LEGEND[selectedWire.typeKey]?.category}
                        </span>
                      </div>
                    </div>
                    <p className="text-warmWhite/90">
                      <span className="font-mono text-[10px] uppercase text-mutedGrey">Purpose: </span>
                      {selectedWire.purpose}
                    </p>
                    <p className="font-mono text-[10px] text-solarAmber">
                      *Conceptual low-voltage DC / 3.3V telemetry layout prior to final hardware wiring.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Interactive Prototype Controls + Component Selector Strip */}
          <div className="space-y-2.5 border-t border-slateBlue/60 bg-deepNavy/85 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10.5px]">
                <button
                  type="button"
                  onClick={handleStartDemo}
                  className="inline-flex items-center gap-1.5 rounded-md border border-solarAmber/70 bg-solarAmber px-2.5 py-1.5 font-semibold text-midnightGraphite hover:bg-softCyan hover:border-softCyan transition"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>START DEMO</span>
                </button>

                <button
                  type="button"
                  onClick={handleTogglePause}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slateBlue bg-midnightGraphite/85 px-2.5 py-1.5 text-warmWhite hover:border-softCyan/60 transition"
                >
                  {sim.demoRunning ? (
                    <>
                      <Pause className="h-3.5 w-3.5 text-teal" />
                      <span>PAUSE</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 text-teal" />
                      <span>RESUME</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slateBlue bg-midnightGraphite/85 px-2.5 py-1.5 text-mutedGrey hover:text-warmWhite transition"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>RESET</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleSolar}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 transition ${
                    sim.solarOn
                      ? 'border-solarAmber/60 bg-solarAmber/15 text-solarAmber'
                      : 'border-slateBlue bg-midnightGraphite/85 text-mutedGrey'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span>SOLAR {sim.solarOn ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleResetView}
                className="inline-flex items-center gap-1.5 rounded-md border border-softCyan/45 bg-midnightGraphite/85 px-2.5 py-1.5 font-mono text-[10.5px] text-softCyan hover:bg-teal/20 transition"
              >
                <RotateCcw className="h-3 w-3" />
                <span>RESET VIEW</span>
              </button>
            </div>

            {/* 5-Colour Electrical & Data Wiring Legend + Quick Component Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/5">
              <div className="flex flex-wrap items-center gap-2.5 font-mono text-[9.5px] text-mutedGrey">
                {Object.entries(FIG01_WIRE_LEGEND).map(([key, item]) => (
                  <span key={key} className="inline-flex items-center gap-1">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.label.replace(' Connection', '').replace(' Status', '')}</span>
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-1 font-mono text-[9.5px] text-purple-300">
                <BatteryCharging className="h-3 w-3" />
                <span>OLED &amp; Sensor Values Simulated</span>
              </div>
            </div>

            {/* Compact Clickable Hardware Pills (Accessible on Mobile & Desktop) */}
            <div className="flex flex-wrap gap-1 pt-0.5">
              {FIG01_COMPONENTS.map((comp) => {
                const active = selectedComponent?.id === comp.id;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => {
                      setIsInteractive(true);
                      setSelectedWire(null);
                      setSelectedComponent(comp);
                    }}
                    className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] transition ${
                      active
                        ? 'border-softCyan bg-teal/25 text-warmWhite'
                        : 'border-white/10 bg-midnightGraphite/75 text-mutedGrey hover:border-softCyan/45 hover:text-warmWhite'
                    }`}
                  >
                    {comp.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </DepthCard>
      </WebGLErrorBoundary>

      {/* Requested Viewer Interaction Instruction */}
      <p className="text-center font-mono text-[10.5px] uppercase tracking-[0.2em] text-softCyan/85">
        {isInteractive
          ? '3D ACTIVE • DRAG TO ROTATE • USE +/− OR CTRL+SCROLL TO ZOOM • CLICK A COMPONENT TO INSPECT'
          : 'HOVER FOR PREVIEW • CLICK FIG. 01 TO ROTATE • SCROLL WEBPAGE NORMALLY'}
      </p>
    </div>
  );
}
