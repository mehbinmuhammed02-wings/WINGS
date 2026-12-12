import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BatteryCharging,
  Camera,
  Cpu,
  Crosshair,
  Home,
  Layers,
  Lock,
  Map,
  Moon,
  Move,
  Move3d,
  Orbit,
  Pause,
  Play,
  PlugZap,
  RotateCcw,
  Route,
  ScanLine,
  ServerCog,
  Share2,
  Sun,
  Unplug,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CAMERA_MODES,
  HARDWARE_COMPONENTS,
  WIRE_COLORS,
} from '../data/microgridSimulation';
import { ControlButton, GlareSurface } from './MotionPrimitives';
import NeighbourhoodEnvironment from './scene3d/NeighbourhoodEnvironment';
import DemoHouses from './scene3d/DemoHouses';
import HouseACutaway from './scene3d/HouseACutaway';
import WiringAndEnergyFlow from './scene3d/WiringAndEnergyFlow';
import CinematicCameraRig from './scene3d/CinematicCameraRig';
import InspectionOverlays from './scene3d/InspectionOverlays';
import HardwareBlueprintView from './scene3d/HardwareBlueprintView';
import { getArchitecturalTextures } from './scene3d/pbrTextures';

function SceneAtmosphere({ isEvening }) {
  const { scene } = useThree();
  const textures = useMemo(() => getArchitecturalTextures(), []);

  useEffect(() => {
    scene.environment = textures.envMap;
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = isEvening ? 0.25 : 0.88;
    }
    return () => {
      scene.environment = null;
    };
  }, [scene, textures.envMap, isEvening]);

  return (
    <mesh scale={[-1, 1, 1]}>
      <sphereGeometry args={[95, 24, 16]} />
      <meshBasicMaterial
        map={isEvening ? null : textures.envMap}
        color={isEvening ? '#09111B' : '#FFFFFF'}
        side={THREE.BackSide}
        fog={false}
      />
    </mesh>
  );
}

const CAMERA_ICONS = {
  overview: Map,
  'three-houses': Share2,
  'house-a-exterior': Home,
  'house-a-cutaway': ScanLine,
  'equipment-room': ServerCog,
  'component-closeup': Crosshair,
  'wire-inspect': Route,
};

export class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="arch-panel flex h-full min-h-[420px] flex-col items-center justify-center rounded-xl p-6 text-center">
          <p className="font-display text-base font-semibold text-solarAmber">
            3D WebGL Context Unavailable
          </p>
          <p className="mt-2 max-w-md text-sm text-mutedGrey">
            WebGL acceleration is disabled or unsupported in this browser window. Enable GPU hardware
            acceleration to explore the WINGS 3D Smart Neighbourhood.
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function SolarScenePreview({
  demoActive,
  onResetDemo,
  sim,
  derived,
  isRecording = false,
  actions,
}) {
  const [cameraMode, setCameraMode] = useState('overview');
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [zoomCommand, setZoomCommand] = useState({ nonce: 0, direction: 'in' });
  const [cameraAction, setCameraAction] = useState({ nonce: 0, type: 'rotate-left' });
  const [isInteractive, setIsInteractive] = useState(false);
  const [selectedComponent, setSelectedComponent] = useState(null);
  const [hoveredComponentId, setHoveredComponentId] = useState(null);
  const [selectedWire, setSelectedWire] = useState(null);
  const [selectedCommunityVilla, setSelectedCommunityVilla] = useState(null);
  const [hoveredWire, setHoveredWire] = useState(null);
  const [showBlueprint, setShowBlueprint] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const containerRef = useRef(null);
  const viewportRef = useRef(null);

  const isEvening = sim.lightingMode === 'evening';

  useEffect(() => {
    if (demoActive) {
      setCameraMode('three-houses');
      setFocusTrigger((n) => n + 1);
    }
  }, [demoActive]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Deactivate interactive 3D mode cleanly if user clicks outside or presses Escape
  useEffect(() => {
    if (!isInteractive) return undefined;

    const handleOutside = (event) => {
      if (viewportRef.current && !viewportRef.current.contains(event.target)) {
        setIsInteractive(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setIsInteractive(false);
    };

    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isInteractive]);

  // Allow Ctrl/Cmd + Scroll zoom strictly while active without interrupting normal webpage scrolling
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

  const handleSelectCameraPreset = (modeId) => {
    setCameraMode(modeId);
    setFocusTrigger((n) => n + 1);
    if (modeId !== 'component-closeup') {
      setSelectedComponent(null);
    }
    if (modeId !== 'wire-inspect') {
      setSelectedWire(null);
    }
  };

  const handleResetView = () => {
    setSelectedComponent(null);
    setHoveredComponentId(null);
    setSelectedWire(null);
    setHoveredWire(null);
    setIsInteractive(false);
    setCameraMode('overview');
    setFocusTrigger((n) => n + 1);
  };

  const triggerZoom = (direction) => {
    setZoomCommand((prev) => ({ nonce: prev.nonce + 1, direction }));
  };

  const triggerCameraAction = (type) => {
    setCameraAction((prev) => ({ nonce: prev.nonce + 1, type }));
  };

  const handleSelectComponent = (comp) => {
    setIsInteractive(true);
    setSelectedWire(null);
    setSelectedComponent(comp);
    setCameraMode('component-closeup');
    setFocusTrigger((n) => n + 1);
  };

  const handleSelectComponentById = (componentId) => {
    const found = HARDWARE_COMPONENTS.find((c) => c.id === componentId);
    if (found) {
      handleSelectComponent(found);
    }
  };

  const handleSelectWire = (wire) => {
    setIsInteractive(true);
    setSelectedComponent(null);
    setSelectedWire(wire);
    setCameraMode('wire-inspect');
    setFocusTrigger((n) => n + 1);
  };

  const handleSelectHouse = (houseId) => {
    setIsInteractive(true);
    setSelectedCommunityVilla(null);
    actions.selectHouse(houseId);
    if (houseId === 'House A') {
      handleSelectCameraPreset('house-a-cutaway');
    } else {
      handleSelectCameraPreset('three-houses');
    }
  };

  const handleSelectHouse3D = (houseId, villa = null) => {
    actions.selectHouse(houseId);
    setSelectedCommunityVilla(villa);
    setSelectedComponent(null);
    setSelectedWire(null);
  };

  const activeHouseCard =
    selectedCommunityVilla
      ? {
          id: selectedCommunityVilla.id,
          role: selectedCommunityVilla.solar ? 'Community Solar Villa' : 'Community Consumer Villa',
          solarKw: sim.solarEnabled ? selectedCommunityVilla.genKw : 0,
          loadKw: selectedCommunityVilla.loadKw,
          batteryPct: selectedCommunityVilla.soc,
          importedKwh: selectedCommunityVilla.solar ? 0.0 : 1.4,
          exportedKwh: selectedCommunityVilla.solar && sim.solarEnabled ? 1.2 : 0.0,
          tradeState: selectedCommunityVilla.solar ? 'SHARING SURPLUS' : 'BUYING / GRID',
          neighbor: 'Shared AC Microgrid Loop ↔ House A / Substation',
        }
      : sim.selectedHouseId === 'House A'
        ? {
            id: 'House A',
            role: 'Primary Solar Producer & Seller',
            solarKw: derived.aGen,
            loadKw: derived.aLoad,
            batteryPct: sim.houseA.batteryPct,
            importedKwh: sim.houseA.importedKwh,
            exportedKwh: sim.houseA.exportedKwh,
            tradeState: sim.p2pConnected && sim.demoRunning && derived.aExcessKw > 0 ? 'SELLING P2P SURPLUS' : 'GENERATING / STORAGE',
            neighbor: 'House A Smart Meter → House B & House C',
          }
        : sim.selectedHouseId === 'House B'
          ? {
              id: 'House B',
              role: 'Primary Energy Buyer (Consumer)',
              solarKw: derived.bGen,
              loadKw: derived.bLoad,
              batteryPct: sim.houseB.batteryPct,
              importedKwh: sim.houseB.importedKwh,
              exportedKwh: sim.houseB.exportedKwh,
              tradeState: sim.p2pConnected && sim.demoRunning ? 'BUYING P2P SOLAR' : 'GRID IMPORT',
              neighbor: 'House B Smart Meter ← House A Producer',
            }
          : {
              id: 'House C',
              role: 'Grid-Interactive Prosumer',
              solarKw: derived.cGen,
              loadKw: derived.cLoad,
              batteryPct: sim.houseC.batteryPct,
              importedKwh: sim.houseC.importedKwh,
              exportedKwh: sim.houseC.exportedKwh,
              tradeState: derived.cNetKw >= 0 ? 'PROSUMER SURPLUS' : 'PROSUMER BUYING',
              neighbor: 'House C Prosumer Meter ↔ House A',
            };

  const hoveredMeta = hoveredWire ? WIRE_COLORS[hoveredWire.typeKey] : null;
  const hoveredPowerStr = hoveredWire
    ? hoveredWire.typeKey === 'p2pTransfer'
      ? `${derived.activeP2pFlowKw.toFixed(2)} kW AC`
      : hoveredWire.typeKey === 'solarDc'
        ? `${derived.aGen.toFixed(1)} kW DC`
        : hoveredWire.typeKey === 'batteryDc'
          ? `${sim.houseA.batteryPct}% SoC`
          : hoveredWire.typeKey === 'gridImport'
            ? `${derived.gridImportKw.toFixed(2)} kW Grid`
            : hoveredWire.protocol
    : '';

  return (
    <div ref={containerRef} className="space-y-4">
      {/* Row 1: React Bits-Inspired Premium Camera Toolbar + Lighting + Zoom + Reset View */}
      <div className="surface-metal flex flex-wrap items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 pr-1 font-mono text-[10px] uppercase tracking-wider text-mutedGrey">
            <Camera className="h-3.5 w-3.5 text-teal" />
            Views:
          </span>
          {CAMERA_MODES.map((mode) => {
            const active = cameraMode === mode.id;
            const IconComp = CAMERA_ICONS[mode.id] || Camera;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => handleSelectCameraPreset(mode.id)}
                title={mode.shortNote}
                className={`group relative inline-flex items-center gap-1.5 overflow-hidden rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-all duration-200 ${
                  active
                    ? 'border-softCyan/80 bg-teal/20 text-warmWhite shadow-[0_0_16px_rgba(41,199,183,0.18)]'
                    : 'border-slateBlue/70 bg-midnightGraphite/75 text-mutedGrey hover:border-softCyan/45 hover:bg-slateBlue/35 hover:text-warmWhite'
                }`}
              >
                <IconComp
                  className={`h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110 ${
                    active ? 'text-solarAmber' : 'text-teal group-hover:text-softCyan'
                  }`}
                  strokeWidth={1.75}
                />
                <span>{mode.label}</span>
                {active && (
                  <motion.span
                    layoutId="cam-preset-active"
                    className="absolute bottom-0 left-1.5 right-1.5 h-[2px] rounded-full bg-gradient-to-r from-solarAmber via-teal to-softCyan"
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => triggerZoom('in')}
            aria-label="Zoom In 3D Neighbourhood"
            title="Zoom In"
            className="inline-flex items-center justify-center rounded-lg border border-slateBlue/75 bg-midnightGraphite/80 p-1.5 text-softCyan hover:border-softCyan/55 hover:bg-slateBlue/35 transition"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => triggerZoom('out')}
            aria-label="Zoom Out 3D Neighbourhood"
            title="Zoom Out"
            className="inline-flex items-center justify-center rounded-lg border border-slateBlue/75 bg-midnightGraphite/80 p-1.5 text-softCyan hover:border-softCyan/55 hover:bg-slateBlue/35 transition"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={actions.toggleLightingMode}
            className="group inline-flex items-center gap-1.5 rounded-lg border border-slateBlue/70 bg-midnightGraphite/80 px-2.5 py-1.5 font-mono text-[11px] text-warmWhite hover:border-solarAmber/50 transition"
          >
            {isEvening ? (
              <>
                <Sun className="h-3.5 w-3.5 text-solarAmber transition-transform group-hover:rotate-45" />
                <span>Day</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-softCyan transition-transform group-hover:-rotate-12" />
                <span>Evening</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowBlueprint((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition ${
              showBlueprint
                ? 'border-softCyan bg-teal/20 text-softCyan'
                : 'border-slateBlue/70 bg-midnightGraphite/80 text-warmWhite hover:border-teal/50'
            }`}
          >
            <Layers className="h-3.5 w-3.5 text-teal" />
            <span>Blueprint</span>
          </button>

          <ControlButton onClick={handleResetView} aria-label="Reset camera view">
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Reset View</span>
          </ControlButton>
        </div>
      </div>

      {/* Row 2: Live Microgrid & Hardware Simulation Controls */}
      <div className="rounded-xl border border-slateBlue/70 bg-midnightGraphite/85 px-3.5 py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <ControlButton
            variant="buy"
            loading={isRecording}
            onClick={actions.startDemo}
            aria-label="Run P2P Demo Trade"
          >
            <Zap className="h-3.5 w-3.5" strokeWidth={1.85} />
            <span>{isRecording ? 'RECORDING...' : 'START DEMO (2 kWh)'}</span>
          </ControlButton>

          <ControlButton
            onClick={actions.togglePlayPause}
            active={!sim.demoRunning}
            aria-label={sim.demoRunning ? 'Pause simulation' : 'Play simulation'}
          >
            {sim.demoRunning ? (
              <>
                <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>PAUSE</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>PLAY</span>
              </>
            )}
          </ControlButton>

          <ControlButton
            onClick={() => (onResetDemo ? onResetDemo() : actions.resetSimulation())}
            aria-label="Reset simulation state"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>RESET</span>
          </ControlButton>

          <div className="inline-flex rounded-lg border border-slateBlue/70 bg-deepNavy/70 p-0.5 font-mono text-[11px]">
            {['House A', 'House B', 'House C'].map((hid) => (
              <button
                key={hid}
                type="button"
                onClick={() => handleSelectHouse(hid)}
                className={`rounded-md px-2 py-1 transition ${
                  sim.selectedHouseId === hid
                    ? 'bg-teal/25 text-warmWhite'
                    : 'text-mutedGrey hover:text-warmWhite'
                }`}
              >
                {hid}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <button
            type="button"
            onClick={actions.toggleSolar}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 transition ${
              sim.solarEnabled
                ? 'border-solarAmber/60 bg-solarAmber/15 text-solarAmber'
                : 'border-slateBlue text-mutedGrey bg-deepNavy/60'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            <span>Solar PV: {sim.solarEnabled ? `${derived.aGen.toFixed(1)} kW` : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={actions.toggleHouseCSolar}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 transition ${
              sim.houseCSolarEnabled
                ? 'border-purple-400/50 bg-purple-500/15 text-purple-300'
                : 'border-slateBlue text-mutedGrey bg-deepNavy/60'
            }`}
          >
            <span>House C PV: {sim.houseCSolarEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={actions.cycleBatteryMode}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal/45 bg-teal/15 px-2.5 py-1.5 text-softCyan hover:border-softCyan transition"
          >
            <BatteryCharging className="h-3.5 w-3.5" />
            <span>Batt: {sim.batteryMode.toUpperCase()} ({sim.houseA.batteryPct}%)</span>
          </button>

          <button
            type="button"
            onClick={actions.cycleGridMode}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slateBlue/80 bg-deepNavy/80 px-2.5 py-1.5 text-warmWhite hover:border-solarAmber/50 transition"
          >
            <PlugZap className="h-3.5 w-3.5 text-solarAmber" />
            <span>Grid: {sim.gridMode.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onClick={actions.toggleP2pConnection}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 transition ${
              sim.p2pConnected
                ? 'border-emerald-400/55 bg-emerald-500/15 text-emerald-300'
                : 'border-red-400/60 bg-red-500/15 text-red-300'
            }`}
          >
            {sim.p2pConnected ? (
              <Zap className="h-3.5 w-3.5" />
            ) : (
              <Unplug className="h-3.5 w-3.5" />
            )}
            <span>P2P: {sim.p2pConnected ? 'CONNECTED' : 'DISCONNECTED'}</span>
          </button>
        </div>
      </div>

      {/* Live Trade Notification Strip */}
      {sim.lastTradeBanner && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3.5 py-2 font-mono text-xs text-emerald-200">
          <span>{sim.lastTradeBanner}</span>
          <button
            type="button"
            onClick={actions.clearBanner}
            className="text-[11px] text-emerald-300/80 hover:text-white underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Optional Layered Hardware Architecture Blueprint */}
      {showBlueprint && (
        <HardwareBlueprintView
          sim={sim}
          derived={derived}
          onSelectComponentById={handleSelectComponentById}
          onClose={() => setShowBlueprint(false)}
        />
      )}

      {/* Main 3D Interactive Smart Neighbourhood Viewport */}
      <WebGLErrorBoundary>
        <GlareSurface
          cursorType="3d"
          className="arch-panel relative h-[500px] w-full overflow-hidden rounded-xl sm:h-[620px]"
        >
          {/* Stationary scroll-safe wrapper until user deliberately clicks to interact */}
          <div
            ref={viewportRef}
            onContextMenu={(e) => {
              if (isInteractive) e.preventDefault();
            }}
            className="relative h-full w-full"
          >
            <div
              className="h-full w-full"
              style={{
                pointerEvents: isInteractive ? 'auto' : 'none',
                touchAction: isInteractive ? 'none' : 'pan-y',
              }}
            >
              <Canvas
                shadows="soft"
                dpr={[1, 1.25]}
                frameloop={isVisible ? 'always' : 'demand'}
                gl={{
                  alpha: false,
                  antialias: true,
                  powerPreference: 'high-performance',
                  toneMapping: THREE.ACESFilmicToneMapping,
                  toneMappingExposure: isEvening ? 0.95 : 1.06,
                }}
                camera={{ position: CAMERA_MODES[0].position, fov: 42 }}
                onPointerMissed={() => {
                  setSelectedComponent(null);
                  setSelectedWire(null);
                }}
              >
                <color attach="background" args={[isEvening ? '#09111A' : '#DFDABF']} />
                <fog attach="fog" args={[isEvening ? '#09111A' : '#E3DBBE', 40, 96]} />

                <SceneAtmosphere isEvening={isEvening} />

                <ambientLight
                  intensity={isEvening ? 0.34 : 0.55}
                  color={isEvening ? '#7AA4C4' : '#FFF7E8'}
                />
                <directionalLight
                  castShadow
                  position={isEvening ? [-14, 15, 8] : [24, 14, -22]}
                  intensity={isEvening ? 0.85 : 3.05}
                  color={isEvening ? '#86B3E0' : '#FFDCA2'}
                  shadow-mapSize={[1536, 1536]}
                  shadow-bias={-0.0004}
                  shadow-normalBias={0.025}
                  shadow-camera-near={2}
                  shadow-camera-far={80}
                  shadow-camera-left={-34}
                  shadow-camera-right={34}
                  shadow-camera-top={30}
                  shadow-camera-bottom={-30}
                />
                <hemisphereLight
                  args={[
                    isEvening ? '#18324A' : '#BFE2F5',
                    isEvening ? '#14221B' : '#4E6B35',
                    isEvening ? 0.35 : 0.65,
                  ]}
                />
                <pointLight
                  position={[-4.5, 2.8, -5.8]}
                  intensity={isEvening ? 1.8 : 0.7}
                  distance={9}
                  color="#83E5DE"
                />

                <Suspense fallback={null}>
                  <NeighbourhoodEnvironment
                    lightingMode={sim.lightingMode}
                    isRunning={isVisible}
                    selectedHouseId={sim.selectedHouseId}
                    onSelectHouse={(villa) => handleSelectHouse3D(villa.id, villa)}
                  />
                  <DemoHouses
                    sim={sim}
                    derived={derived}
                    actions={{
                      ...actions,
                      selectHouse: (hid) => handleSelectHouse3D(hid, null),
                    }}
                  />
                  <HouseACutaway
                    sim={sim}
                    derived={derived}
                    selectedComponentId={selectedComponent?.id}
                    hoveredComponentId={hoveredComponentId}
                    onSelectComponent={handleSelectComponent}
                    onHoverComponent={setHoveredComponentId}
                    actions={{
                      ...actions,
                      selectHouse: (hid) => handleSelectHouse3D(hid, null),
                    }}
                  />
                  <WiringAndEnergyFlow
                    sim={sim}
                    derived={derived}
                    selectedWireId={selectedWire?.id}
                    hoveredWireId={hoveredWire?.id}
                    onSelectWire={handleSelectWire}
                    onHoverWire={setHoveredWire}
                  />
                  <CinematicCameraRig
                    enabled={isInteractive}
                    cameraMode={cameraMode}
                    focusTrigger={focusTrigger}
                    zoomCommand={zoomCommand}
                    cameraAction={cameraAction}
                    selectedComponent={selectedComponent}
                    selectedWire={selectedWire}
                  />
                </Suspense>
              </Canvas>
            </div>

            {/* Click-to-Activate Overlay Gate: never blocks hover or webpage scrolling */}
            {!isInteractive && (
              <button
                type="button"
                onClick={() => setIsInteractive(true)}
                aria-label="Click 3D model to activate rotation and inspection"
                className="absolute inset-0 z-10 cursor-pointer bg-transparent focus:outline-none"
              >
                <span className="pointer-events-none absolute bottom-14 right-4 inline-flex items-center gap-1.5 rounded-lg border border-softCyan/45 bg-midnightGraphite/90 px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-wider text-softCyan shadow-lg backdrop-blur-md">
                  <Move3d className="h-3.5 w-3.5 text-teal" />
                  <span>Click 3D Scene to Interact</span>
                </span>
              </button>
            )}

            {/* Exit Interaction Pill Bar when 3D Mode Active */}
            {isInteractive && (
              <div className="absolute bottom-14 right-4 z-20 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsInteractive(false)}
                  aria-label="Exit 3D interaction mode"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-solarAmber/60 bg-midnightGraphite/95 px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-wider text-warmWhite shadow-lg hover:border-softCyan transition"
                >
                  <Lock className="h-3.5 w-3.5 text-solarAmber" />
                  <span>Exit Interaction</span>
                </button>
              </div>
            )}

            {/* Hovered Wire Live Preview Card */}
            {hoveredWire && !selectedWire && !selectedComponent && (
              <div className="pointer-events-none absolute top-3 right-3 z-20 w-[300px] rounded-xl border border-softCyan/40 bg-midnightGraphite/95 p-3 shadow-2xl backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: hoveredMeta?.color || '#83E5DE' }}
                  />
                  <span className="font-mono text-[10px] uppercase tracking-wider text-softCyan">
                    {hoveredMeta?.label}
                  </span>
                </div>
                <p className="mt-1 font-display text-xs font-semibold text-warmWhite">
                  {hoveredWire.sourceName} → {hoveredWire.destName}
                </p>
                <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-mutedGrey">
                  <span>{hoveredWire.energyDirection}</span>
                  <span className="text-solarAmber">{hoveredPowerStr}</span>
                </div>
              </div>
            )}

            {/* Left Top Quick Equipment Focus Pill Bar */}
            <div className="pointer-events-auto absolute top-3 left-3 z-20 hidden max-w-[215px] flex-col gap-1.5 rounded-lg border border-white/10 bg-midnightGraphite/85 p-2.5 backdrop-blur-md md:flex">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-teal">
                <Cpu className="h-3 w-3" />
                <span>Solar Equipment ({HARDWARE_COMPONENTS.length})</span>
              </div>
              <div className="flex max-h-[210px] flex-wrap gap-1 overflow-y-auto pr-0.5">
                {HARDWARE_COMPONENTS.map((comp) => {
                  const active = selectedComponent?.id === comp.id;
                  const hovered = hoveredComponentId === comp.id;
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => handleSelectComponent(comp)}
                      onMouseEnter={() => setHoveredComponentId(comp.id)}
                      onMouseLeave={() =>
                        setHoveredComponentId((prev) => (prev === comp.id ? null : prev))
                      }
                      className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] transition ${
                        active
                          ? 'border-softCyan bg-teal/25 text-warmWhite shadow-[0_0_10px_rgba(131,229,222,0.35)]'
                          : hovered
                            ? 'border-solarAmber bg-solarAmber/20 text-warmWhite shadow-[0_0_10px_rgba(244,185,66,0.35)]'
                            : 'border-white/10 bg-deepNavy/75 text-mutedGrey hover:border-softCyan/40 hover:text-warmWhite'
                      }`}
                    >
                      {comp.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dedicated On-Screen Camera Navigation Pad (Rotate L/R/U/D, Pan L/R/U/D, Zoom +/−, Reset) */}
            <div className="pointer-events-auto absolute bottom-14 left-3 z-20 flex flex-wrap items-center gap-1.5 rounded-lg border border-white/10 bg-midnightGraphite/90 px-2 py-1.5 shadow-xl backdrop-blur-md sm:gap-2 sm:px-2.5 sm:py-2">
              <div className="flex items-center gap-1 pr-2 border-r border-white/10">
                <Orbit className="h-3.5 w-3.5 text-teal mr-0.5" title="Orbit Rotation" />
                <button
                  type="button"
                  onClick={() => triggerCameraAction('rotate-left')}
                  title="Rotate Left"
                  aria-label="Rotate 3D view left"
                  className="rounded border border-white/10 bg-deepNavy/80 p-1 text-warmWhite/85 hover:border-softCyan/60 hover:text-softCyan transition"
                >
                  <ArrowLeft className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerCameraAction('rotate-up')}
                  title="Tilt Up"
                  aria-label="Rotate 3D view up"
                  className="rounded border border-white/10 bg-deepNavy/80 p-1 text-warmWhite/85 hover:border-softCyan/60 hover:text-softCyan transition"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerCameraAction('rotate-down')}
                  title="Tilt Down"
                  aria-label="Rotate 3D view down"
                  className="rounded border border-white/10 bg-deepNavy/80 p-1 text-warmWhite/85 hover:border-softCyan/60 hover:text-softCyan transition"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerCameraAction('rotate-right')}
                  title="Rotate Right"
                  aria-label="Rotate 3D view right"
                  className="rounded border border-white/10 bg-deepNavy/80 p-1 text-warmWhite/85 hover:border-softCyan/60 hover:text-softCyan transition"
                >
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              <div className="flex items-center gap-1 pr-2 border-r border-white/10">
                <Move className="h-3.5 w-3.5 text-solarAmber mr-0.5" title="Pan View" />
                <button
                  type="button"
                  onClick={() => triggerCameraAction('pan-left')}
                  title="Pan Left"
                  aria-label="Pan 3D view left"
                  className="rounded border border-white/10 bg-deepNavy/80 p-1 text-warmWhite/85 hover:border-solarAmber/60 hover:text-solarAmber transition"
                >
                  <ArrowLeft className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerCameraAction('pan-up')}
                  title="Pan Up"
                  aria-label="Pan 3D view up"
                  className="rounded border border-white/10 bg-deepNavy/80 p-1 text-warmWhite/85 hover:border-solarAmber/60 hover:text-solarAmber transition"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerCameraAction('pan-down')}
                  title="Pan Down"
                  aria-label="Pan 3D view down"
                  className="rounded border border-white/10 bg-deepNavy/80 p-1 text-warmWhite/85 hover:border-solarAmber/60 hover:text-solarAmber transition"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerCameraAction('pan-right')}
                  title="Pan Right"
                  aria-label="Pan 3D view right"
                  className="rounded border border-white/10 bg-deepNavy/80 p-1 text-warmWhite/85 hover:border-solarAmber/60 hover:text-solarAmber transition"
                >
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => triggerZoom('in')}
                  title="Zoom In"
                  aria-label="Zoom In"
                  className="rounded border border-white/10 bg-deepNavy/80 p-1 text-softCyan hover:border-softCyan/60 transition"
                >
                  <ZoomIn className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerZoom('out')}
                  title="Zoom Out"
                  aria-label="Zoom Out"
                  className="rounded border border-white/10 bg-deepNavy/80 p-1 text-softCyan hover:border-softCyan/60 transition"
                >
                  <ZoomOut className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  title="Reset View"
                  aria-label="Reset camera view"
                  className="inline-flex items-center gap-1 rounded border border-white/10 bg-deepNavy/80 px-1.5 py-1 font-mono text-[9.5px] text-warmWhite hover:border-softCyan/60 transition"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* Selected House Energy & Trading Card (shown when a house is active and no part/wire inspector is open) */}
            {!hoveredWire && !selectedWire && !selectedComponent && activeHouseCard && (
              <div className="pointer-events-auto absolute top-3 right-3 z-20 w-[290px] rounded-xl border border-softCyan/30 bg-midnightGraphite/92 p-3.5 shadow-2xl backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-softCyan">
                      {activeHouseCard.id} • SIMULATED
                    </span>
                    <p className="font-display text-xs font-semibold text-warmWhite">
                      {activeHouseCard.role}
                    </p>
                  </div>
                  <span className="rounded bg-teal/15 px-2 py-0.5 font-mono text-[9.5px] text-teal border border-teal/40">
                    {activeHouseCard.tradeState}
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-3 gap-2 font-mono text-[10.5px]">
                  <div className="rounded bg-deepNavy/75 p-1.5">
                    <span className="text-[9px] text-mutedGrey block">SOLAR</span>
                    <span className="text-solarAmber font-semibold">{activeHouseCard.solarKw.toFixed(1)} kW</span>
                  </div>
                  <div className="rounded bg-deepNavy/75 p-1.5">
                    <span className="text-[9px] text-mutedGrey block">LOAD</span>
                    <span className="text-warmWhite font-semibold">{activeHouseCard.loadKw.toFixed(1)} kW</span>
                  </div>
                  <div className="rounded bg-deepNavy/75 p-1.5">
                    <span className="text-[9px] text-mutedGrey block">BESS SOC</span>
                    <span className="text-softCyan font-semibold">{activeHouseCard.batteryPct}%</span>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-mutedGrey">
                  <span>In: {activeHouseCard.importedKwh.toFixed(1)} kWh</span>
                  <span>Out: {activeHouseCard.exportedKwh.toFixed(1)} kWh</span>
                </div>
                <p className="mt-1.5 font-mono text-[9.5px] text-teal truncate">
                  {activeHouseCard.neighbor}
                </p>
              </div>
            )}

            {/* Clickable Component / Wire Inspector Drawer */}
            <InspectionOverlays
              selectedComponent={selectedComponent}
              selectedWire={selectedWire}
              sim={sim}
              derived={derived}
              onSelectComponentById={handleSelectComponentById}
              onClose={() => {
                setSelectedComponent(null);
                setSelectedWire(null);
              }}
            />

            {/* HUD Bottom Telemetry Strip */}
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="surface-metal rounded-md px-3 py-1.5 font-mono text-warmWhite">
                {isInteractive
                  ? '3D Active • Left Drag: Orbit • Right Drag: Pan • Ctrl+Scroll or +/−: Zoom • Click parts to inspect'
                  : '25+ Architectural Homes • Scroll Webpage Freely • Click Scene to Activate Orbit & Pan'}
              </span>
              <span className="surface-metal flex items-center gap-2 rounded-md px-3 py-1.5 font-mono text-softCyan">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    sim.demoRunning ? 'animate-pulse bg-emerald-400' : 'bg-solarAmber'
                  }`}
                />
                {sim.p2pConnected
                  ? `P2P FLOW (SIM): ${derived.activeP2pFlowKw.toFixed(2)} kW | PV: ${derived.aGen.toFixed(1)} kW`
                  : 'P2P DISCONNECTED | UTILITY FALLBACK'}
              </span>
            </div>
          </div>
        </GlareSurface>
      </WebGLErrorBoundary>

      {/* Colour-Coded Wiring Legend & Mobile Component Selector */}
      <div className="rounded-xl border border-slateBlue/60 bg-midnightGraphite/80 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10.5px] uppercase tracking-wider text-mutedGrey">
            Colour-Coded Electrical &amp; Data Legend (Hover or click cables; P2P uses Shared AC Network, Earth separate)
          </span>
          <span className="font-mono text-[10px] text-solarAmber">
            *All 3D hardware telemetry values are simulated (no hardware physically attached)
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(WIRE_COLORS).map(([key, item]) => (
            <span
              key={key}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-deepNavy/70 px-2.5 py-1 font-mono text-[10.5px] text-warmWhite/90"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              {item.label}
            </span>
          ))}
        </div>

        {/* Mobile Quick Component Buttons */}
        <div className="flex flex-wrap gap-1 pt-1 md:hidden">
          {HARDWARE_COMPONENTS.map((comp) => {
            const active = selectedComponent?.id === comp.id;
            const hovered = hoveredComponentId === comp.id;
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => handleSelectComponent(comp)}
                onMouseEnter={() => setHoveredComponentId(comp.id)}
                onMouseLeave={() =>
                  setHoveredComponentId((prev) => (prev === comp.id ? null : prev))
                }
                className={`rounded border px-2 py-1 font-mono text-[10px] transition ${
                  active
                    ? 'border-softCyan bg-teal/25 text-warmWhite'
                    : hovered
                      ? 'border-solarAmber bg-solarAmber/20 text-warmWhite'
                      : 'border-white/10 bg-deepNavy/75 text-mutedGrey'
                }`}
              >
                {comp.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
