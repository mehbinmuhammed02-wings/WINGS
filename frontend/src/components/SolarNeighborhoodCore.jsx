import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const HOUSE_CONFIGS = [
  {
    id: 'H1',
    position: [-2.6, 0, 1.35],
    rotationY: 0.35,
    accent: '#F4B942', // Solar Amber (Producer)
    batteryLevel: 0.92,
    roofPitch: 0.32,
  },
  {
    id: 'H2',
    position: [2.5, 0, 1.15],
    rotationY: -0.4,
    accent: '#29C7B7', // Electric Teal (Grid Buyer)
    batteryLevel: 0.68,
    roofPitch: 0.28,
  },
  {
    id: 'H3',
    position: [0.05, 0, -2.35],
    rotationY: 0.08,
    accent: '#83E5DE', // Soft Cyan (Storage Node)
    batteryLevel: 0.84,
    roofPitch: 0.3,
  },
];

/**
 * Single minimalist architectural house with angled solar PV roof,
 * illuminated windows, side-mounted battery unit, and smart meter pillar.
 */
function ArchitecturalHouse({ config, focusMode }) {
  const batteryGlowRef = useRef(null);
  const pvGlowRef = useRef(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (batteryGlowRef.current) {
      const pulse = focusMode === 'battery' ? 0.55 + Math.sin(t * 3.5) * 0.3 : 0.45;
      batteryGlowRef.current.emissiveIntensity = pulse;
    }
    if (pvGlowRef.current) {
      const solarPulse = focusMode === 'solar' ? 0.85 + Math.sin(t * 2.8) * 0.25 : 0.38;
      pvGlowRef.current.emissiveIntensity = solarPulse;
    }
  });

  return (
    <group position={config.position} rotation={[0, config.rotationY, 0]}>
      {/* Architectural plinth */}
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[1.95, 0.16, 1.65]} />
        <meshStandardMaterial color="#142536" roughness={0.78} metalness={0.25} />
      </mesh>

      {/* Main house volume */}
      <mesh position={[0, 0.62, 0]}>
        <boxGeometry args={[1.55, 0.92, 1.25]} />
        <meshStandardMaterial color="#263B4D" roughness={0.62} metalness={0.25} />
      </mesh>

      {/* Facade architectural trim */}
      <mesh position={[0, 0.62, 0.635]}>
        <boxGeometry args={[1.18, 0.62, 0.03]} />
        <meshStandardMaterial color="#314a60" roughness={0.48} metalness={0.38} />
      </mesh>

      {/* Illuminated studio glass windows */}
      <mesh position={[-0.28, 0.62, 0.655]}>
        <planeGeometry args={[0.42, 0.4]} />
        <meshStandardMaterial
          color="#F2F4F1"
          emissive="#F4B942"
          emissiveIntensity={0.55}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0.28, 0.62, 0.655]}>
        <planeGeometry args={[0.38, 0.4]} />
        <meshStandardMaterial
          color="#F2F4F1"
          emissive="#83E5DE"
          emissiveIntensity={0.38}
          roughness={0.2}
        />
      </mesh>

      {/* Cantilevered midnight-graphite roof */}
      <group position={[0, 1.16, 0]} rotation={[config.roofPitch, 0, 0]}>
        <mesh>
          <boxGeometry args={[1.78, 0.1, 1.48]} />
          <meshStandardMaterial color="#101820" roughness={0.55} metalness={0.42} />
        </mesh>

        {/* Solar PV Panel Array */}
        <mesh position={[0, 0.075, 0]}>
          <boxGeometry args={[1.48, 0.04, 1.12]} />
          <meshStandardMaterial
            ref={pvGlowRef}
            color="#142536"
            emissive={focusMode === 'solar' ? '#F4B942' : '#29C7B7'}
            emissiveIntensity={0.38}
            roughness={0.2}
            metalness={0.8}
          />
        </mesh>

        {/* Metallic PV cell dividers */}
        {[-0.48, 0, 0.48].map((x) => (
          <mesh key={x} position={[x, 0.1, 0]}>
            <boxGeometry args={[0.02, 0.012, 1.12]} />
            <meshStandardMaterial color="#83E5DE" metalness={0.85} roughness={0.25} />
          </mesh>
        ))}
      </group>

      {/* Side-mounted Home Battery Storage Pack */}
      <group position={[0.84, 0.5, 0]}>
        <mesh>
          <boxGeometry args={[0.14, 0.56, 0.42]} />
          <meshStandardMaterial color="#101820" metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh position={[0.075, -0.06, 0]}>
          <boxGeometry args={[0.02, 0.36 * config.batteryLevel, 0.24]} />
          <meshStandardMaterial
            ref={batteryGlowRef}
            color="#29C7B7"
            emissive="#29C7B7"
            emissiveIntensity={0.52}
          />
        </mesh>
      </group>

      {/* Smart Meter / Grid Tie Node Pillar */}
      <group position={[-0.9, 0.28, 0.56]}>
        <mesh>
          <cylinderGeometry args={[0.07, 0.08, 0.42, 16]} />
          <meshStandardMaterial color="#101820" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.23, 0]}>
          <sphereGeometry args={[0.065, 16, 16]} />
          <meshStandardMaterial
            color={config.accent}
            emissive={config.accent}
            emissiveIntensity={focusMode === 'p2p' ? 1.35 : 0.85}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Smooth glowing P2P energy conduits and animated packet beads moving between the three homes.
 */
function EnergyTransmissionLinks({ demoActive, focusMode }) {
  const packetsRef = useRef([]);

  const routes = useMemo(() => {
    const p1 = new THREE.Vector3(-2.6, 0.48, 1.35);
    const p2 = new THREE.Vector3(2.5, 0.48, 1.15);
    const p3 = new THREE.Vector3(0.05, 0.48, -2.35);

    const curve12 = new THREE.CatmullRomCurve3([
      p1,
      new THREE.Vector3(-0.05, 0.85, 1.65),
      p2,
    ]);
    const curve13 = new THREE.CatmullRomCurve3([
      p1,
      new THREE.Vector3(-1.45, 0.92, -0.55),
      p3,
    ]);
    const curve32 = new THREE.CatmullRomCurve3([
      p3,
      new THREE.Vector3(1.45, 0.85, -0.6),
      p2,
    ]);

    return [
      { curve: curve12, color: '#29C7B7', radius: 0.025 },
      { curve: curve13, color: '#F4B942', radius: 0.025 },
      { curve: curve32, color: '#83E5DE', radius: 0.022 },
    ];
  }, []);

  useFrame((state) => {
    const baseSpeed = demoActive || focusMode === 'p2p' ? 0.42 : 0.22;
    const t = state.clock.elapsedTime;

    packetsRef.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const route = routes[idx % routes.length];
      const offset = Math.floor(idx / routes.length) * 0.33;
      const progress = (t * baseSpeed + offset) % 1;
      const pos = route.curve.getPointAt(progress);
      mesh.position.copy(pos);
    });
  });

  return (
    <group>
      {routes.map((route, idx) => (
        <mesh key={idx}>
          <tubeGeometry args={[route.curve, 36, route.radius, 8, false]} />
          <meshStandardMaterial
            color={route.color}
            emissive={route.color}
            emissiveIntensity={focusMode === 'p2p' ? 1.1 : 0.52}
            transparent
            opacity={0.78}
          />
        </mesh>
      ))}

      {Array.from({ length: 9 }).map((_, idx) => {
        const route = routes[idx % routes.length];
        return (
          <mesh
            key={idx}
            ref={(el) => {
              packetsRef.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.07, 12, 12]} />
            <meshBasicMaterial color={route.color} />
          </mesh>
        );
      })}
    </group>
  );
}

/**
 * Animated solar corona + sparse drifting solar photon particles.
 */
function AtmosphericSunlight({ focusMode }) {
  const sunRingRef = useRef(null);
  const particlesRef = useRef(null);

  const particlePositions = useMemo(() => {
    const count = 48;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = Math.sin(i * 1.9) * 5.0;
      positions[i * 3 + 1] = 0.6 + ((i * 0.37) % 3.8);
      positions[i * 3 + 2] = Math.cos(i * 2.3) * 4.6;
    }
    return positions;
  }, []);

  useFrame((state, delta) => {
    if (sunRingRef.current) {
      sunRingRef.current.rotation.z += delta * 0.12;
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y += delta * 0.035;
      particlesRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.6) * 0.14;
    }
  });

  return (
    <group>
      <group position={[-4.5, 4.4, -5.2]}>
        <mesh>
          <sphereGeometry args={[0.55, 24, 24]} />
          <meshBasicMaterial color="#F4B942" />
        </mesh>
        <mesh ref={sunRingRef}>
          <ringGeometry args={[0.78, 0.88, 48]} />
          <meshBasicMaterial
            color="#83E5DE"
            transparent
            opacity={focusMode === 'solar' ? 0.55 : 0.25}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particlePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#F4B942" size={0.055} transparent opacity={0.62} sizeAttenuation />
      </points>
    </group>
  );
}

/**
 * Shared 3D architectural solar neighbourhood scene.
 * Preserves exact 3-house geometry & animations in Midnight Graphite / Navy / Teal / Amber.
 */
export default function SolarNeighborhoodCore({
  demoActive = false,
  focusMode = 'overview',
  autoRotateSpeed = 0.12,
}) {
  const rootGroupRef = useRef(null);

  useFrame((state, delta) => {
    if (rootGroupRef.current && autoRotateSpeed > 0) {
      rootGroupRef.current.rotation.y += delta * autoRotateSpeed;
      rootGroupRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.04;
    }
  });

  return (
    <group ref={rootGroupRef}>
      {/* Sculptural architectural terrain base */}
      <mesh position={[0, -0.05, -0.1]}>
        <cylinderGeometry args={[4.6, 4.95, 0.1, 64]} />
        <meshStandardMaterial color="#142536" roughness={0.86} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.005, -0.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.52, 4.6, 64]} />
        <meshBasicMaterial color="#83E5DE" transparent opacity={0.28} />
      </mesh>

      {/* Central microgrid exchange ring */}
      <mesh position={[0, 0.02, -0.15]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.68, 0.78, 48]} />
        <meshBasicMaterial color="#29C7B7" transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 0.02, -0.15]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.45, 1.49, 64]} />
        <meshBasicMaterial color="#F4B942" transparent opacity={0.26} />
      </mesh>

      {HOUSE_CONFIGS.map((house) => (
        <ArchitecturalHouse key={house.id} config={house} focusMode={focusMode} />
      ))}

      <EnergyTransmissionLinks demoActive={demoActive} focusMode={focusMode} />
      <AtmosphericSunlight focusMode={focusMode} />
    </group>
  );
}
