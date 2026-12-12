import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  FIG01_COMPONENTS,
  FIG01_WIRE_LEGEND,
  FIG01_WIRES,
} from '../../data/fig01HardwareData';

/**
 * Generates an offscreen CanvasTexture rendered onto the 0.96" 3D OLED screen glass
 * showing live simulated voltage, current, power, and battery %.
 */
function LiveOledScreen({ metrics, dimmed }) {
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    return { canvas: c, texture: tex };
  }, []);

  useEffect(() => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#071219';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#29C7B7';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    ctx.fillStyle = '#F4B942';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('WINGS OLED  [SIM]', 14, 24);

    ctx.fillStyle = '#83E5DE';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`V: ${metrics.busVoltage.toFixed(1)}V   I: ${metrics.currentMa}mA`, 14, 56);

    ctx.fillStyle = '#F2F4F1';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`P: ${metrics.powerW.toFixed(2)}W  SOC: ${Math.round(metrics.batteryPct)}%`, 14, 86);

    ctx.fillStyle = metrics.wifiActive ? '#22E58A' : '#AAB7C2';
    ctx.font = '14px monospace';
    ctx.fillText(
      metrics.wifiActive ? 'Wi-Fi: ESP32 -> WINGS TX' : 'Wi-Fi: STANDBY MODE',
      14,
      112
    );

    texture.needsUpdate = true;
  }, [canvas, texture, metrics]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh position={[0, 0.025, 0.014]}>
      <planeGeometry args={[0.42, 0.21]} />
      <meshBasicMaterial
        map={texture}
        transparent={dimmed}
        opacity={dimmed ? 0.5 : 1}
      />
    </mesh>
  );
}

function InteractiveComponentGroup({
  comp,
  isSelected,
  hasSelection,
  onSelectComponent,
  onFocusComponent,
  children,
}) {
  const dimmed = hasSelection && !isSelected;

  return (
    <group
      position={comp.position}
      onClick={(e) => {
        if (e.delta > 5) return;
        e.stopPropagation();
        onSelectComponent(comp);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onSelectComponent(comp);
        onFocusComponent(comp);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <group scale={isSelected ? 1.04 : 1}>
        {children}
      </group>

      {/* Subtle engineering outline ring on selected component */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}>
          <ringGeometry args={[0.24, 0.285, 28]} />
          <meshBasicMaterial color={comp.accent} side={THREE.DoubleSide} />
        </mesh>
      )}
      {dimmed && (
        <mesh position={[0, 0, 0]} visible={false}>
          <boxGeometry args={[0.01, 0.01, 0.01]} />
        </mesh>
      )}
    </group>
  );
}

function InteractiveWire({
  wire,
  selectedComponentId,
  selectedWireId,
  demoRunning,
  solarOn,
  batteryPct,
  onSelectWire,
}) {
  const pulseRefs = useRef([]);
  const meta = FIG01_WIRE_LEGEND[wire.typeKey] || FIG01_WIRE_LEGEND.cyan;

  const connectedToSelectedComponent =
    selectedComponentId &&
    (wire.sourceId === selectedComponentId || wire.destId === selectedComponentId);
  const isWireSelected = selectedWireId === wire.id;
  const highlighted = isWireSelected || connectedToSelectedComponent;
  const dimmed = Boolean((selectedComponentId || selectedWireId) && !highlighted);

  const flowActive = useMemo(() => {
    if (!demoRunning) return false;
    if (wire.typeKey === 'amber') return solarOn;
    if (wire.typeKey === 'violet') return solarOn || batteryPct > 15;
    if (wire.typeKey === 'cyan') return solarOn || batteryPct > 15;
    if (wire.typeKey === 'blue' || wire.typeKey === 'green') return true;
    return false;
  }, [demoRunning, solarOn, batteryPct, wire.typeKey]);

  const { curve, tubeGeo, startVec, endVec } = useMemo(() => {
    const vectors = wire.points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const catmull = new THREE.CatmullRomCurve3(vectors, false, 'catmullrom', 0.14);
    const radius =
      wire.typeKey === 'blue' || wire.typeKey === 'green' ? 0.014 : 0.022;
    const geometry = new THREE.TubeGeometry(catmull, 32, radius, 8, false);
    return {
      curve: catmull,
      tubeGeo: geometry,
      startVec: vectors[0],
      endVec: vectors[vectors.length - 1],
    };
  }, [wire.points, wire.typeKey]);

  useEffect(() => () => tubeGeo.dispose(), [tubeGeo]);

  const offsets = useMemo(() => [0.0, 0.5], []);

  useFrame(({ clock }) => {
    if (!flowActive) return;
    const speed = wire.typeKey === 'blue' || wire.typeKey === 'green' ? 0.55 : 0.38;
    const t = clock.getElapsedTime() * speed;
    pulseRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      let u = (t + offsets[idx]) % 1;
      if (wire.id === 'w-charger-batt' && !solarOn) {
        u = 1 - u; // discharging toward BMS/converter when solar is off
      }
      curve.getPointAt(u, mesh.position);
    });
  });

  return (
    <group>
      <mesh
        geometry={tubeGeo}
        onClick={(e) => {
          if (e.delta > 5) return;
          e.stopPropagation();
          onSelectWire(wire);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <meshStandardMaterial
          color={meta.color}
          emissive={highlighted ? '#FFFFFF' : meta.color}
          emissiveIntensity={highlighted ? 0.9 : flowActive ? 0.35 : 0.1}
          transparent={dimmed}
          opacity={dimmed ? 0.25 : 0.96}
          roughness={0.35}
          metalness={0.28}
        />
      </mesh>

      {[startVec, endVec].map((pt, i) => (
        <mesh key={i} position={pt}>
          <sphereGeometry args={[0.026, 8, 8]} />
          <meshStandardMaterial color={meta.color} metalness={0.5} roughness={0.3} />
        </mesh>
      ))}

      {flowActive &&
        offsets.map((_, idx) => (
          <mesh
            key={`pulse-${idx}`}
            ref={(el) => {
              pulseRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.042, 8, 8]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
        ))}
    </group>
  );
}

export default function Fig01PrototypeModel({
  sim,
  selectedComponentId,
  selectedWireId,
  onSelectComponent,
  onSelectWire,
  onFocusComponent,
}) {
  const fanRotorRef = useRef(null);
  const compMap = useMemo(() => {
    const map = {};
    FIG01_COMPONENTS.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, []);

  const hasSelection = Boolean(selectedComponentId || selectedWireId);
  const shellOpacity = hasSelection ? 0.52 : 1.0;
  const fanSpinning = sim.demoRunning && (sim.solarOn || sim.batteryPct > 15);
  const ledLit = sim.demoRunning && (sim.solarOn || sim.batteryPct > 15);

  useFrame((_, delta) => {
    if (fanRotorRef.current && fanSpinning) {
      fanRotorRef.current.rotation.z += delta * 10.5;
    }
  });

  const pvComp = compMap['pv-panel'];
  const fuseComp = compMap['dc-protection'];
  const chargerComp = compMap['charge-controller'];
  const battComp = compMap['battery-bms'];
  const convComp = compMap['dc-converter'];
  const termComp = compMap['terminal-blocks'];
  const inaComp = compMap['ina219-sensor'];
  const espComp = compMap['esp32-board'];
  const oledComp = compMap['oled-display'];
  const ledComp = compMap['led-load'];
  const fanComp = compMap['dc-fan'];
  const wifiComp = compMap['wifi-link'];

  const socRatio = Math.max(0.08, Math.min(1, sim.batteryPct / 100));

  return (
    <group>
      {/* 1. CIRCULAR EXHIBITION PLATFORM (Stationary Pedestal) */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[3.35, 3.55, 0.08, 64]} />
        <meshStandardMaterial color="#101820" roughness={0.65} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[3.18, 3.28, 0.1, 64]} />
        <meshStandardMaterial color="#142536" roughness={0.58} metalness={0.28} />
      </mesh>
      {/* Brushed Outer Bezel Ring */}
      <mesh position={[0, 0.172, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.08, 3.16, 64]} />
        <meshStandardMaterial color="#83E5DE" metalness={0.7} roughness={0.25} />
      </mesh>
      {/* Subtle Bench Workzone Divider Ring */}
      <mesh position={[0.45, 0.173, 0.65]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.55, 1.57, 48]} />
        <meshBasicMaterial color="#29C7B7" transparent opacity={0.24} />
      </mesh>

      {/* 2. MINIATURE MODERN ARCHITECTURAL CUTAWAY HOUSE */}
      {/* Concrete Plinth Slab */}
      <mesh position={[-0.8, 0.21, -0.45]} receiveShadow castShadow>
        <boxGeometry args={[2.95, 0.08, 2.2]} />
        <meshStandardMaterial
          color="#263B4D"
          roughness={0.75}
          transparent={hasSelection}
          opacity={shellOpacity}
        />
      </mesh>
      {/* Warm Living Bay Floor */}
      <mesh position={[-1.4, 0.255, -0.45]} receiveShadow>
        <boxGeometry args={[1.55, 0.02, 1.95]} />
        <meshStandardMaterial color="#594331" roughness={0.72} />
      </mesh>
      {/* Electronics Bay Dark Anti-Static Deck */}
      <mesh position={[0.02, 0.255, -0.45]} receiveShadow>
        <boxGeometry args={[1.22, 0.02, 1.95]} />
        <meshStandardMaterial color="#15212C" roughness={0.68} />
      </mesh>

      {/* Rear Wall (White Architectural Finish + Interior Partition) */}
      <mesh position={[-0.8, 1.02, -1.48]} castShadow receiveShadow>
        <boxGeometry args={[2.9, 1.54, 0.08]} />
        <meshStandardMaterial
          color="#DDE3DE"
          roughness={0.68}
          transparent={hasSelection}
          opacity={shellOpacity}
        />
      </mesh>
      {/* Left Exterior Side Wall */}
      <mesh position={[-2.21, 1.02, -0.45]} castShadow receiveShadow>
        <boxGeometry args={[0.08, 1.54, 2.1]} />
        <meshStandardMaterial
          color="#CDD5D0"
          roughness={0.7}
          transparent={hasSelection}
          opacity={shellOpacity}
        />
      </mesh>
      {/* Interior Partition Dividing Living Room & Electronics Bay */}
      <mesh position={[-0.6, 0.98, -0.58]} castShadow>
        <boxGeometry args={[0.06, 1.46, 1.6]} />
        <meshStandardMaterial
          color="#94A5AF"
          roughness={0.65}
          transparent={hasSelection}
          opacity={shellOpacity}
        />
      </mesh>

      {/* Minimalist Interior Scale Furniture inside Living Bay */}
      <mesh position={[-1.45, 0.36, -0.25]} castShadow>
        <boxGeometry args={[0.62, 0.16, 0.38]} />
        <meshStandardMaterial color="#384E5E" roughness={0.75} />
      </mesh>
      <mesh position={[-1.1, 0.33, -0.82]} castShadow>
        <boxGeometry args={[0.38, 0.12, 0.38]} />
        <meshStandardMaterial color="#8E6C4E" roughness={0.6} />
      </mesh>

      {/* Transparent Removable Front Acrylic Case Wall + Corner Standoffs */}
      <mesh position={[-0.8, 0.98, 0.56]}>
        <boxGeometry args={[2.82, 1.44, 0.02]} />
        <meshStandardMaterial
          color="#83E5DE"
          transparent
          opacity={hasSelection ? 0.05 : 0.11}
          roughness={0.12}
          depthWrite={false}
        />
      </mesh>
      {[
        [-2.14, 0.34, 0.58],
        [0.54, 0.34, 0.58],
        [-2.14, 1.62, 0.58],
        [0.54, 1.62, 0.58],
      ].map(([sx, sy, sz], idx) => (
        <mesh key={idx} position={[sx, sy, sz]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.06, 10]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} />
        </mesh>
      ))}

      {/* Angled Cutaway House Roof Frame */}
      <mesh position={[-0.8, 1.88, -0.45]} rotation={[0.32, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.15, 0.09, 2.35]} />
        <meshStandardMaterial
          color="#1D2C3A"
          roughness={0.6}
          metalness={0.25}
          transparent={hasSelection}
          opacity={hasSelection ? 0.6 : 0.95}
        />
      </mesh>

      {/* Electronics Backboard inside Energy Room */}
      <mesh position={[0.14, 1.05, -1.36]} receiveShadow>
        <boxGeometry args={[0.92, 1.28, 0.05]} />
        <meshStandardMaterial color="#182735" roughness={0.55} metalness={0.25} />
      </mesh>

      {/* Simulated Sunlight Cone when Demo + Solar Active */}
      {sim.demoRunning && sim.solarOn && (
        <mesh position={[-0.85, 2.85, -0.25]} rotation={[0.25, 0, 0]}>
          <coneGeometry args={[1.05, 1.4, 24, 1, true]} />
          <meshBasicMaterial
            color="#F4B942"
            transparent
            opacity={0.08}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* 3. TWELVE RECOGNISABLE, CLICKABLE REAL-WORLD COMPONENTS */}

      {/* 1. Mini Solar Panel */}
      <InteractiveComponentGroup
        comp={pvComp}
        isSelected={selectedComponentId === pvComp.id}
        hasSelection={hasSelection}
        onSelectComponent={onSelectComponent}
        onFocusComponent={onFocusComponent}
      >
        <group rotation={[0.36, 0, 0]}>
          {/* Aluminum Frame */}
          <mesh castShadow>
            <boxGeometry args={[1.72, 0.05, 1.08]} />
            <meshStandardMaterial color="#9BA8B4" metalness={0.82} roughness={0.25} />
          </mesh>
          {/* Silicon Cell Plate */}
          <mesh position={[0, 0.03, 0]}>
            <boxGeometry args={[1.62, 0.012, 0.98]} />
            <meshStandardMaterial
              color={sim.solarOn ? '#123A5C' : '#1E2730'}
              emissive={sim.demoRunning && sim.solarOn ? '#F4B942' : '#000000'}
              emissiveIntensity={0.2}
              metalness={0.85}
              roughness={0.14}
            />
          </mesh>
          {/* Silver PV Cell Grid Busbars */}
          {[-0.54, -0.18, 0.18, 0.54].map((gx) => (
            <mesh key={gx} position={[gx, 0.039, 0]}>
              <boxGeometry args={[0.012, 0.004, 0.96]} />
              <meshStandardMaterial color="#DCE6EC" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
          {/* Roof Underside Junction Box */}
          <mesh position={[0.72, -0.06, 0.1]}>
            <boxGeometry args={[0.2, 0.08, 0.16]} />
            <meshStandardMaterial color="#18222C" roughness={0.5} />
          </mesh>
        </group>
      </InteractiveComponentGroup>

      {/* 2. DC Fuse & Isolation Switch */}
      <InteractiveComponentGroup
        comp={fuseComp}
        isSelected={selectedComponentId === fuseComp.id}
        hasSelection={hasSelection}
        onSelectComponent={onSelectComponent}
        onFocusComponent={onFocusComponent}
      >
        <mesh castShadow>
          <boxGeometry args={[0.38, 0.2, 0.1]} />
          <meshStandardMaterial color="#253543" roughness={0.45} />
        </mesh>
        {/* Glass Cartridge Fuse Capsule */}
        <mesh position={[-0.08, 0, 0.06]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.028, 0.028, 0.15, 12]} />
          <meshStandardMaterial color="#F4B942" transparent opacity={0.75} metalness={0.3} />
        </mesh>
        {/* Tactile Isolation Switch Rocker */}
        <mesh position={[0.1, 0, 0.07]} rotation={[sim.solarOn ? -0.35 : 0.35, 0, 0]}>
          <boxGeometry args={[0.08, 0.09, 0.04]} />
          <meshStandardMaterial
            color={sim.solarOn ? '#22E58A' : '#E05252'}
            emissive={sim.solarOn ? '#22E58A' : '#E05252'}
            emissiveIntensity={0.45}
          />
        </mesh>
      </InteractiveComponentGroup>

      {/* 3. Solar Charge Controller / MPPT */}
      <InteractiveComponentGroup
        comp={chargerComp}
        isSelected={selectedComponentId === chargerComp.id}
        hasSelection={hasSelection}
        onSelectComponent={onSelectComponent}
        onFocusComponent={onFocusComponent}
      >
        <mesh castShadow>
          <boxGeometry args={[0.48, 0.34, 0.12]} />
          <meshStandardMaterial color="#1B3C4B" metalness={0.45} roughness={0.35} />
        </mesh>
        {/* Copper Toroid Inductor + Status LED */}
        <mesh position={[-0.1, 0.03, 0.07]} castShadow>
          <torusGeometry args={[0.055, 0.022, 10, 18]} />
          <meshStandardMaterial color="#C87533" metalness={0.8} roughness={0.28} />
        </mesh>
        <mesh position={[0.12, 0.06, 0.07]}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshStandardMaterial
            color={sim.demoRunning && sim.solarOn ? '#F4B942' : '#475569'}
            emissive={sim.demoRunning && sim.solarOn ? '#F4B942' : '#000000'}
            emissiveIntensity={1.4}
          />
        </mesh>
      </InteractiveComponentGroup>

      {/* 4. Rechargeable Battery + BMS Board */}
      <InteractiveComponentGroup
        comp={battComp}
        isSelected={selectedComponentId === battComp.id}
        hasSelection={hasSelection}
        onSelectComponent={onSelectComponent}
        onFocusComponent={onFocusComponent}
      >
        {/* Twin 18650 Lithium Cells in Heat-Shrink Sleeve */}
        {[-0.08, 0.08].map((bz, idx) => (
          <mesh key={idx} position={[-0.1, -0.02, bz]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.072, 0.072, 0.44, 18]} />
            <meshStandardMaterial color="#3B6EA5" roughness={0.35} metalness={0.35} />
          </mesh>
        ))}
        {/* Dedicated Green BMS Protection Board alongside Cells */}
        <mesh position={[0.18, 0.0, 0]} castShadow>
          <boxGeometry args={[0.12, 0.03, 0.32]} />
          <meshStandardMaterial color="#185C45" roughness={0.45} />
        </mesh>
        {/* Battery Charge Indicator Bar */}
        <mesh position={[-0.1 + -0.15 + 0.15 * socRatio, 0.065, 0]}>
          <boxGeometry args={[0.3 * socRatio, 0.018, 0.06]} />
          <meshStandardMaterial
            color="#9B72FF"
            emissive="#9B72FF"
            emissiveIntensity={1.0}
          />
        </mesh>
      </InteractiveComponentGroup>

      {/* 5. DC-DC Buck Voltage Converter */}
      <InteractiveComponentGroup
        comp={convComp}
        isSelected={selectedComponentId === convComp.id}
        hasSelection={hasSelection}
        onSelectComponent={onSelectComponent}
        onFocusComponent={onFocusComponent}
      >
        <mesh castShadow>
          <boxGeometry args={[0.34, 0.03, 0.24]} />
          <meshStandardMaterial color="#184E77" roughness={0.45} />
        </mesh>
        {/* Buck Power Inductor + Capacitors + Brass Trim Potentiometer */}
        <mesh position={[-0.06, 0.045, 0]}>
          <boxGeometry args={[0.09, 0.06, 0.09]} />
          <meshStandardMaterial color="#27313B" metalness={0.4} roughness={0.4} />
        </mesh>
        <mesh position={[0.09, 0.04, 0.06]}>
          <cylinderGeometry args={[0.035, 0.035, 0.06, 12]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[0.08, 0.035, -0.06]}>
          <boxGeometry args={[0.055, 0.05, 0.04]} />
          <meshStandardMaterial color="#F4B942" metalness={0.7} roughness={0.25} />
        </mesh>
      </InteractiveComponentGroup>

      {/* 6. Screw Terminal Bus */}
      <InteractiveComponentGroup
        comp={termComp}
        isSelected={selectedComponentId === termComp.id}
        hasSelection={hasSelection}
        onSelectComponent={onSelectComponent}
        onFocusComponent={onFocusComponent}
      >
        <mesh castShadow>
          <boxGeometry args={[0.18, 0.08, 0.42]} />
          <meshStandardMaterial color="#1C7C54" roughness={0.45} />
        </mesh>
        {[-0.14, -0.05, 0.05, 0.14].map((tz, i) => (
          <mesh key={i} position={[0, 0.045, tz]}>
            <cylinderGeometry args={[0.022, 0.022, 0.015, 10]} />
            <meshStandardMaterial color="#D5DCE3" metalness={0.85} roughness={0.2} />
          </mesh>
        ))}
      </InteractiveComponentGroup>

      {/* 7. INA219 Voltage & Current Sensor */}
      <InteractiveComponentGroup
        comp={inaComp}
        isSelected={selectedComponentId === inaComp.id}
        hasSelection={hasSelection}
        onSelectComponent={onSelectComponent}
        onFocusComponent={onFocusComponent}
      >
        <mesh castShadow>
          <boxGeometry args={[0.26, 0.025, 0.24]} />
          <meshStandardMaterial color="#155E75" roughness={0.4} />
        </mesh>
        {/* Shunt Resistor (R100) + Screw Terminal */}
        <mesh position={[0, 0.022, 0]}>
          <boxGeometry args={[0.09, 0.02, 0.055]} />
          <meshStandardMaterial color="#11161C" />
        </mesh>
        <mesh position={[-0.07, 0.035, 0]}>
          <boxGeometry args={[0.07, 0.055, 0.14]} />
          <meshStandardMaterial color="#22C55E" roughness={0.45} />
        </mesh>
      </InteractiveComponentGroup>

      {/* 8. ESP32-DevKitC Development Board */}
      <InteractiveComponentGroup
        comp={espComp}
        isSelected={selectedComponentId === espComp.id}
        hasSelection={hasSelection}
        onSelectComponent={onSelectComponent}
        onFocusComponent={onFocusComponent}
      >
        {/* Matte-Black PCB */}
        <mesh castShadow>
          <boxGeometry args={[0.3, 0.028, 0.56]} />
          <meshStandardMaterial color="#0F141A" roughness={0.42} />
        </mesh>
        {/* Silver ESP-WROOM-32 Metal RF Shield Can */}
        <mesh position={[0, 0.035, -0.09]} castShadow>
          <boxGeometry args={[0.2, 0.048, 0.22]} />
          <meshStandardMaterial color="#C8D2DB" metalness={0.88} roughness={0.2} />
        </mesh>
        {/* PCB Trace Antenna Extension */}
        <mesh position={[0, 0.018, -0.24]}>
          <boxGeometry args={[0.16, 0.008, 0.05]} />
          <meshStandardMaterial color="#D4A442" metalness={0.85} roughness={0.25} />
        </mesh>
        {/* Dual Gold GPIO Header Rows */}
        {[-0.125, 0.125].map((gx, i) => (
          <mesh key={i} position={[gx, 0.028, 0.02]}>
            <boxGeometry args={[0.024, 0.04, 0.44]} />
            <meshStandardMaterial color="#F4B942" metalness={0.85} roughness={0.2} />
          </mesh>
        ))}
        {/* Micro-USB Receptacle */}
        <mesh position={[0, 0.028, 0.265]}>
          <boxGeometry args={[0.085, 0.035, 0.06]} />
          <meshStandardMaterial color="#A8B5C2" metalness={0.85} roughness={0.2} />
        </mesh>
        {/* Wi-Fi Activity LED */}
        <mesh position={[0.065, 0.028, 0.16]}>
          <sphereGeometry args={[0.018, 8, 8]} />
          <meshStandardMaterial
            color={sim.demoRunning ? '#22E58A' : '#3B82F6'}
            emissive={sim.demoRunning ? '#22E58A' : '#3B82F6'}
            emissiveIntensity={sim.demoRunning ? 1.8 : 0.4}
          />
        </mesh>
      </InteractiveComponentGroup>

      {/* 9. 0.96" I2C OLED Telemetry Display on Angled Instrument Stand */}
      <InteractiveComponentGroup
        comp={oledComp}
        isSelected={selectedComponentId === oledComp.id}
        hasSelection={hasSelection}
        onSelectComponent={onSelectComponent}
        onFocusComponent={onFocusComponent}
      >
        <group rotation={[-0.45, 0, 0]}>
          {/* Machined Bracket */}
          <mesh position={[0, -0.03, -0.02]} castShadow>
            <boxGeometry args={[0.5, 0.3, 0.04]} />
            <meshStandardMaterial color="#1B2A38" metalness={0.5} roughness={0.4} />
          </mesh>
          {/* Dark Blue SSD1306 Carrier PCB */}
          <mesh position={[0, 0.01, 0.005]}>
            <boxGeometry args={[0.46, 0.25, 0.016]} />
            <meshStandardMaterial color="#12385E" roughness={0.4} />
          </mesh>
          {/* Live Dynamic CanvasTexture Display */}
          <LiveOledScreen
            metrics={{
              busVoltage: sim.busVoltage,
              currentMa: sim.currentMa,
              powerW: sim.powerW,
              batteryPct: sim.batteryPct,
              wifiActive: sim.demoRunning,
            }}
            dimmed={hasSelection && selectedComponentId !== oledComp.id}
          />
        </group>
      </InteractiveComponentGroup>

      {/* 10. Interior House LED Load */}
      <InteractiveComponentGroup
        comp={ledComp}
        isSelected={selectedComponentId === ledComp.id}
        hasSelection={hasSelection}
        onSelectComponent={onSelectComponent}
        onFocusComponent={onFocusComponent}
      >
        <mesh castShadow>
          <cylinderGeometry args={[0.14, 0.18, 0.06, 16]} />
          <meshStandardMaterial color="#2C3E4F" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.035, 0]}>
          <sphereGeometry args={[0.11, 14, 10]} />
          <meshStandardMaterial
            color="#FFE29E"
            emissive="#F4B942"
            emissiveIntensity={ledLit ? 1.55 : 0.08}
          />
        </mesh>
        {ledLit && (
          <pointLight position={[0, -0.15, 0]} intensity={0.75} distance={2.2} color="#F4B942" />
        )}
      </InteractiveComponentGroup>

      {/* 11. Miniature Brushless DC Fan Load */}
      <InteractiveComponentGroup
        comp={fanComp}
        isSelected={selectedComponentId === fanComp.id}
        hasSelection={hasSelection}
        onSelectComponent={onSelectComponent}
        onFocusComponent={onFocusComponent}
      >
        <mesh castShadow>
          <boxGeometry args={[0.32, 0.32, 0.09]} />
          <meshStandardMaterial color="#151D24" roughness={0.5} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.13, 0.015, 10, 24]} />
          <meshStandardMaterial color="#83E5DE" metalness={0.5} roughness={0.3} />
        </mesh>
        <group ref={fanRotorRef} position={[0, 0, 0.052]}>
          {[0, Math.PI / 3, (2 * Math.PI) / 3].map((ang, i) => (
            <mesh key={i} rotation={[0, 0, ang]}>
              <boxGeometry args={[0.23, 0.042, 0.012]} />
              <meshStandardMaterial
                color={fanSpinning ? '#29C7B7' : '#64748B'}
                emissive={fanSpinning ? '#29C7B7' : '#000000'}
                emissiveIntensity={0.4}
              />
            </mesh>
          ))}
        </group>
      </InteractiveComponentGroup>

      {/* 12. ESP32 Wi-Fi Telemetry Beacon */}
      <InteractiveComponentGroup
        comp={wifiComp}
        isSelected={selectedComponentId === wifiComp.id}
        hasSelection={hasSelection}
        onSelectComponent={onSelectComponent}
        onFocusComponent={onFocusComponent}
      >
        <mesh>
          <sphereGeometry args={[0.045, 14, 14]} />
          <meshStandardMaterial
            color={sim.demoRunning ? '#22E58A' : '#3B82F6'}
            emissive={sim.demoRunning ? '#22E58A' : '#3B82F6'}
            emissiveIntensity={sim.demoRunning ? 1.5 : 0.45}
          />
        </mesh>
        {[0.1, 0.16].map((rad, i) => (
          <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[rad, 0.008, 8, 24, Math.PI]} />
            <meshStandardMaterial
              color={sim.demoRunning ? '#22E58A' : '#64748B'}
              emissive={sim.demoRunning ? '#22E58A' : '#000000'}
              emissiveIntensity={0.9}
            />
          </mesh>
        ))}
      </InteractiveComponentGroup>

      {/* 4. COLOUR-CODED INTERACTIVE WIRES */}
      {FIG01_WIRES.map((wire) => (
        <InteractiveWire
          key={wire.id}
          wire={wire}
          selectedComponentId={selectedComponentId}
          selectedWireId={selectedWireId}
          demoRunning={sim.demoRunning}
          solarOn={sim.solarOn}
          batteryPct={sim.batteryPct}
          onSelectWire={onSelectWire}
        />
      ))}
    </group>
  );
}
