import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WIRE_COLORS, WIRE_CONNECTIONS } from '../../data/microgridSimulation';

function getWireFlowState(wire, sim, derived) {
  switch (wire.typeKey) {
    case 'solarDc':
      return { active: derived.aGen > 0, direction: 1, speed: 0.42 };
    case 'batteryDc':
      if (derived.aBattChargeKw > 0) return { active: true, direction: 1, speed: 0.34 };
      if (derived.aBattDischargeKw > 0) return { active: true, direction: -1, speed: 0.34 };
      return { active: false, direction: 1, speed: 0 };
    case 'houseAc':
      return {
        active: derived.aSelfUsedKw > 0 || derived.aBattDischargeKw > 0 || derived.gridImportKw > 0,
        direction: 1,
        speed: 0.36,
      };
    case 'p2pTransfer':
      if (!sim.p2pConnected) return { active: false, disconnected: true, direction: 1, speed: 0 };
      if (wire.id === 'wire-p2p-a-b') {
        return { active: derived.aToBKw > 0, direction: 1, speed: 0.38 };
      }
      if (wire.id === 'wire-p2p-a-c') {
        return { active: derived.aToCKw > 0, direction: 1, speed: 0.36 };
      }
      if (wire.id === 'wire-p2p-c-b') {
        return { active: derived.cToBKw > 0, direction: 1, speed: 0.36 };
      }
      return { active: derived.activeP2pFlowKw > 0, direction: 1, speed: 0.38 };
    case 'gridImport':
      if (derived.gridExportKw > 0 && sim.gridMode === 'export') {
        return { active: true, direction: -1, speed: 0.32 };
      }
      if (derived.gridImportKw > 0) {
        return { active: true, direction: 1, speed: 0.3 };
      }
      if (derived.gridExportKw > 0) {
        return { active: true, direction: -1, speed: 0.25 };
      }
      return { active: false, direction: 1, speed: 0 };
    case 'emsControl':
      return {
        active: derived.aGen > 0 || sim.demoRunning || sim.p2pConnected,
        direction: 1,
        speed: 0.45,
      };
    case 'earthGround':
    default:
      // Safety earth conductor NEVER transmits electrical power pulses
      return { active: false, isSafetyEarth: true, direction: 1, speed: 0 };
  }
}

/**
 * Custom Three.js GLSL Laser-Flow & Electric-Border ShaderMaterial inspired by React Bits.
 * Creates smooth cyan/electric-blue traveling wave illumination exclusively when hovered or selected.
 */
function createLaserFlowShaderMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uHoverMix: { value: 0 },
      uDirection: { value: 1 },
      uColorA: { value: new THREE.Color('#00C2FF') },
      uColorB: { value: new THREE.Color('#67D4E0') },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uHoverMix;
      uniform float uDirection;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;

      void main() {
        if (uHoverMix < 0.01) discard;
        vec3 viewDir = normalize(vViewPos);
        float rim = pow(1.0 - abs(dot(vNormal, viewDir)), 1.65);

        // Two traveling directional light waves along tube UV coordinate (u)
        float phase = fract(vUv.x * 2.5 - uTime * uDirection * 0.72);
        float pulse = exp(-pow((phase - 0.5) * 3.8, 2.0));
        float wave = 0.25 + 0.75 * pulse;

        vec3 col = mix(uColorA, uColorB, rim * 0.65 + pulse * 0.35);
        float alpha = uHoverMix * (0.22 + 0.58 * rim + 0.65 * wave * 0.55);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
  });
}

function InteractiveCable({
  wire,
  flowState,
  isSelected,
  isHovered,
  isRelatedToHouse,
  onSelectWire,
  onHoverWire,
}) {
  const pulseRefs = useRef([]);
  const hoverOrbRef = useRef();
  const wireMeta = WIRE_COLORS[wire.typeKey] || WIRE_COLORS.houseAc;
  const highlighted = isSelected || isHovered || isRelatedToHouse;

  const { curve, innerGeo, auraGeo, startVec, endVec } = useMemo(() => {
    const vectors = wire.points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const catmull = new THREE.CatmullRomCurve3(vectors, false, 'catmullrom', 0.14);
    const radius =
      wire.typeKey === 'emsControl'
        ? 0.022
        : wire.typeKey === 'p2pTransfer' || wire.typeKey === 'gridImport'
          ? 0.052
          : 0.036;
    const inner = new THREE.TubeGeometry(catmull, 44, radius, 8, false);
    const aura = new THREE.TubeGeometry(catmull, 44, radius + 0.034, 10, false);
    return {
      curve: catmull,
      innerGeo: inner,
      auraGeo: aura,
      startVec: vectors[0],
      endVec: vectors[vectors.length - 1],
    };
  }, [wire.points, wire.typeKey]);

  const shaderMat = useMemo(() => createLaserFlowShaderMaterial(), []);
  useEffect(() => () => {
    innerGeo.dispose();
    auraGeo.dispose();
    shaderMat.dispose();
  }, [innerGeo, auraGeo, shaderMat]);

  const pulseOffsets = useMemo(() => [0.0, 0.33, 0.66], []);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const targetMix = highlighted && !flowState.isSafetyEarth ? (isHovered ? 1.0 : 0.72) : 0.0;

    shaderMat.uniforms.uTime.value = t;
    shaderMat.uniforms.uDirection.value = flowState.direction;
    shaderMat.uniforms.uHoverMix.value = THREE.MathUtils.damp(
      shaderMat.uniforms.uHoverMix.value,
      targetMix,
      7.5,
      Math.min(delta, 0.05)
    );

    if (flowState.active) {
      const elapsed = t * flowState.speed;
      pulseRefs.current.forEach((mesh, idx) => {
        if (!mesh) return;
        let u = (elapsed + pulseOffsets[idx]) % 1;
        if (flowState.direction < 0) u = 1 - u;
        curve.getPointAt(u, mesh.position);
      });
    }

    if (isHovered && hoverOrbRef.current && !flowState.isSafetyEarth) {
      let u = (t * 0.62) % 1;
      if (flowState.direction < 0) u = 1 - u;
      curve.getPointAt(u, hoverOrbRef.current.position);
    }
  });

  const cableColor = flowState.disconnected ? '#4B5563' : wireMeta.color;

  return (
    <group>
      {/* Core Enclosed Conduit */}
      <mesh
        geometry={innerGeo}
        onClick={(e) => {
          if (e.delta > 5) return;
          e.stopPropagation();
          onSelectWire(wire);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHoverWire(wire);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'auto';
          onHoverWire(null);
        }}
      >
        <meshStandardMaterial
          color={cableColor}
          emissive={highlighted && !flowState.isSafetyEarth ? '#00C2FF' : cableColor}
          emissiveIntensity={
            isHovered || isSelected
              ? 0.9
              : isRelatedToHouse
                ? 0.52
                : flowState.active
                  ? 0.28
                  : flowState.disconnected
                    ? 0.02
                    : 0.1
          }
          roughness={0.34}
          metalness={0.38}
          transparent={Boolean(flowState.disconnected)}
          opacity={flowState.disconnected ? 0.36 : 0.96}
        />
      </mesh>

      {/* React Bits Laser-Flow / Electric-Border Inspired GLSL Shader Hover Aura */}
      {!flowState.isSafetyEarth && <mesh geometry={auraGeo} material={shaderMat} />}

      {/* Terminal Junction Sleeves */}
      {[startVec, endVec].map((pt, i) => (
        <mesh key={`term-${i}`} position={pt}>
          <sphereGeometry args={[wire.typeKey === 'emsControl' ? 0.032 : 0.058, 8, 8]} />
          <meshStandardMaterial color={cableColor} metalness={0.65} roughness={0.25} />
        </mesh>
      ))}

      {/* Hover Traveling Energy Beacon */}
      {isHovered && !flowState.isSafetyEarth && (
        <mesh ref={hoverOrbRef}>
          <sphereGeometry args={[0.135, 12, 12]} />
          <meshBasicMaterial color="#E0FAFF" />
        </mesh>
      )}

      {/* Active Simulated Energy Transfer Particles */}
      {flowState.active &&
        pulseOffsets.map((_, idx) => (
          <mesh
            key={`pulse-${idx}`}
            ref={(el) => {
              pulseRefs.current[idx] = el;
            }}
          >
            <sphereGeometry
              args={[
                wire.typeKey === 'emsControl'
                  ? 0.042
                  : wire.typeKey === 'p2pTransfer' || wire.typeKey === 'gridImport'
                    ? 0.115
                    : 0.068,
                10,
                10,
              ]}
            />
            <meshStandardMaterial
              color="#FFFFFF"
              emissive={cableColor}
              emissiveIntensity={1.8}
              toneMapped={false}
            />
          </mesh>
        ))}
    </group>
  );
}

export default function WiringAndEnergyFlow({
  sim,
  derived,
  selectedWireId,
  hoveredWireId,
  onSelectWire,
  onHoverWire,
}) {
  const activeHouse = sim.selectedHouseId;

  return (
    <group>
      {WIRE_CONNECTIONS.map((wire) => {
        const isRelatedToHouse =
          (activeHouse === 'House B' &&
            (wire.id === 'wire-p2p-a-b' || wire.id === 'wire-p2p-c-b')) ||
          (activeHouse === 'House C' &&
            (wire.id === 'wire-p2p-a-c' || wire.id === 'wire-p2p-c-b')) ||
          (activeHouse === 'House A' &&
            (wire.id === 'wire-p2p-a-b' || wire.id === 'wire-p2p-a-c'));

        return (
          <InteractiveCable
            key={wire.id}
            wire={wire}
            flowState={getWireFlowState(wire, sim, derived)}
            isSelected={selectedWireId === wire.id}
            isHovered={hoveredWireId === wire.id}
            isRelatedToHouse={isRelatedToHouse}
            onSelectWire={onSelectWire}
            onHoverWire={onHoverWire}
          />
        );
      })}
    </group>
  );
}
