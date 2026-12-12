import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getArchitecturalTextures } from './pbrTextures';

const PALETTES = {
  'white-charcoal': { primary: '#F3F2EC', secondary: '#2A3138', trim: '#232930', accent: '#8C6442', useStone: false },
  'cream-brown': { primary: '#EDE5D4', secondary: '#4C3626', trim: '#3B2A1E', accent: '#6B4930', useStone: false },
  'beige-wood': { primary: '#DCD0BC', secondary: '#8E6443', trim: '#39322B', accent: '#9A6F4C', useStone: false },
  'white-lightgrey': { primary: '#F4F4F0', secondary: '#A4ACB3', trim: '#38414A', accent: '#7B848C', useStone: false },
  'sandstone-white': { primary: '#D4C3A8', secondary: '#F2F0EA', trim: '#3C3730', accent: '#8E7B64', useStone: true },
  'grey-wood': { primary: '#7A838B', secondary: '#8E6342', trim: '#252B31', accent: '#9B704D', useStone: false },
  'offwhite-navy': { primary: '#ECEAE3', secondary: '#34475B', trim: '#1F2B38', accent: '#896649', useStone: false },
  'concrete-glass': { primary: '#959B9F', secondary: '#272E35', trim: '#1D2329', accent: '#64748B', useStone: false },
};

// 22 distinct custom community villas + Houses A, B, C = 25 foreground homes + 20 distant perimeter villas
export const COMMUNITY_HOUSES = [
  { id: 'House 04', form: 'mono-pitch', palette: 'white-charcoal', parking: 'enclosed-garage', pos: [-21.5, 0, -7.8], rotY: 0, mirror: 1, w: 5.4, d: 4.3, pool: true, solar: true, genKw: 3.4, loadKw: 2.2, soc: 78 },
  { id: 'House 05', form: 'cantilever-loggia', palette: 'cream-brown', parking: 'covered-porch', pos: [20.8, 0, -8.0], rotY: 0, mirror: -1, w: 5.5, d: 4.4, pool: true, solar: false, genKw: 0, loadKw: 3.1, soc: 42 },
  { id: 'House 06', form: 'hip-villa', palette: 'sandstone-white', parking: 'double-garage', pos: [-29.2, 0, -7.8], rotY: 0, mirror: 1, w: 5.2, d: 4.2, pool: false, solar: true, genKw: 3.8, loadKw: 2.6, soc: 81 },
  { id: 'House 07', form: 'split-butterfly', palette: 'grey-wood', parking: 'open-drive', pos: [-21.5, 0, -18.2], rotY: Math.PI, mirror: -1, w: 5.3, d: 4.1, pool: true, solar: false, genKw: 0, loadKw: 2.8, soc: 50 },
  { id: 'House 08', form: 'gabled-estate', palette: 'beige-wood', parking: 'side-carport', pos: [-7.2, 0, -18.2], rotY: Math.PI, mirror: 1, w: 5.6, d: 4.3, pool: true, solar: true, genKw: 4.1, loadKw: 2.4, soc: 86 },
  { id: 'House 09', form: 'concrete-pavilion', palette: 'concrete-glass', parking: 'open-drive', pos: [7.0, 0, -18.2], rotY: Math.PI, mirror: -1, w: 5.4, d: 4.2, pool: true, solar: false, genKw: 0, loadKw: 3.5, soc: 35 },
  { id: 'House 10', form: 'stepped-penthouse', palette: 'offwhite-navy', parking: 'double-garage', pos: [20.8, 0, -18.2], rotY: Math.PI, mirror: 1, w: 5.6, d: 4.4, pool: true, solar: true, genKw: 4.4, loadKw: 2.9, soc: 79 },
  { id: 'House 11', form: 'courtyard-l', palette: 'white-lightgrey', parking: 'enclosed-garage', pos: [29.4, 0, -7.8], rotY: 0, mirror: -1, w: 5.2, d: 4.3, pool: false, solar: false, genKw: 0, loadKw: 2.5, soc: 60 },
  { id: 'House 12', form: 'duplex-wing', palette: 'cream-brown', parking: 'double-garage', pos: [-12.0, 0, 7.8], rotY: Math.PI, mirror: 1, w: 5.9, d: 4.2, pool: true, solar: true, genKw: 3.9, loadKw: 3.2, soc: 74 },
  { id: 'House 13', form: 'mono-pitch', palette: 'offwhite-navy', parking: 'covered-porch', pos: [11.8, 0, 7.8], rotY: Math.PI, mirror: -1, w: 5.2, d: 4.1, pool: false, solar: false, genKw: 0, loadKw: 2.7, soc: 45 },
  { id: 'House 14', form: 'flat-terrace', palette: 'sandstone-white', parking: 'side-carport', pos: [-21.5, 0, 7.8], rotY: Math.PI, mirror: 1, w: 5.3, d: 4.1, pool: false, solar: true, genKw: 3.5, loadKw: 2.1, soc: 83 },
  { id: 'House 15', form: 'cantilever-loggia', palette: 'concrete-glass', parking: 'enclosed-garage', pos: [-29.2, 0, 7.8], rotY: Math.PI, mirror: -1, w: 5.1, d: 4.0, pool: true, solar: false, genKw: 0, loadKw: 3.0, soc: 55 },
  { id: 'House 16', form: 'hip-villa', palette: 'white-charcoal', parking: 'double-garage', pos: [-12.0, 0, 18.2], rotY: 0, mirror: -1, w: 5.6, d: 4.3, pool: true, solar: true, genKw: 4.2, loadKw: 2.5, soc: 88 },
  { id: 'House 17', form: 'split-butterfly', palette: 'beige-wood', parking: 'open-drive', pos: [0.0, 0, 18.2], rotY: 0, mirror: 1, w: 5.4, d: 4.2, pool: false, solar: false, genKw: 0, loadKw: 2.9, soc: 48 },
  { id: 'House 18', form: 'gabled-estate', palette: 'grey-wood', parking: 'covered-porch', pos: [11.8, 0, 18.2], rotY: 0, mirror: -1, w: 5.4, d: 4.2, pool: true, solar: true, genKw: 3.6, loadKw: 2.3, soc: 77 },
  { id: 'House 19', form: 'stepped-penthouse', palette: 'white-lightgrey', parking: 'enclosed-garage', pos: [-21.5, 0, 18.2], rotY: 0, mirror: 1, w: 5.2, d: 4.1, pool: false, solar: false, genKw: 0, loadKw: 2.6, soc: 52 },
  { id: 'House 20', form: 'courtyard-l', palette: 'cream-brown', parking: 'side-carport', pos: [29.4, 0, 18.0], rotY: 0, mirror: -1, w: 5.3, d: 4.2, pool: true, solar: true, genKw: 4.0, loadKw: 2.8, soc: 80 },
  { id: 'House 21', form: 'duplex-wing', palette: 'sandstone-white', parking: 'double-garage', pos: [-29.2, 0, -18.2], rotY: Math.PI, mirror: 1, w: 5.8, d: 4.1, pool: false, solar: false, genKw: 0, loadKw: 3.4, soc: 40 },
  { id: 'House 22', form: 'concrete-pavilion', palette: 'white-charcoal', parking: 'open-drive', pos: [29.4, 0, -18.2], rotY: Math.PI, mirror: 1, w: 5.3, d: 4.1, pool: true, solar: true, genKw: 3.7, loadKw: 2.2, soc: 84 },
  { id: 'House 23', form: 'flat-terrace', palette: 'beige-wood', parking: 'enclosed-garage', pos: [-6.8, 0, -27.2], rotY: 0, mirror: -1, w: 5.4, d: 4.2, pool: false, solar: true, genKw: 3.2, loadKw: 2.4, soc: 75 },
  { id: 'House 24', form: 'mono-pitch', palette: 'grey-wood', parking: 'covered-porch', pos: [6.8, 0, -27.2], rotY: 0, mirror: 1, w: 5.2, d: 4.1, pool: true, solar: false, genKw: 0, loadKw: 2.9, soc: 44 },
  { id: 'House 25', form: 'gabled-estate', palette: 'offwhite-navy', parking: 'side-carport', pos: [-29.2, 0, 18.2], rotY: 0, mirror: -1, w: 5.3, d: 4.2, pool: false, solar: false, genKw: 0, loadKw: 2.5, soc: 56 },
];

// Outer horizon villa ring (22 distant homes extending into sunlit countryside depth)
const DISTANT_VILLAS = [
  [-40, 0, -24, 0], [-30, 0, -34, 0.2], [-18, 0, -36, -0.1], [0, 0, -37, 0.05], [16, 0, -36, -0.15],
  [30, 0, -34, 0.1], [41, 0, -22, -0.3], [42, 0, -6, 0], [41, 0, 10, 0.25], [39, 0, 26, -0.1],
  [22, 0, 29, 0.12], [6, 0, 30, -0.05], [-10, 0, 30, 0.08], [-25, 0, 29, -0.15], [-39, 0, 24, 0.2],
  [-41, 0, 8, 0], [-41, 0, -10, -0.2], [48, 0, -32, 0.4], [-48, 0, -32, -0.3], [14, 0, -45, 0.1],
  [-16, 0, -45, -0.1], [34, 0, -42, 0.2],
];

const BROADLEAF_TREES = [
  [-13.0, 0, -9.2], [-1.3, 0, -10.5], [12.4, 0, -9.6], [-24.8, 0, -4.6], [-15.4, 0, -12.8],
  [-1.2, 0, -13.6], [12.5, 0, -13.2], [-6.8, 0, 8.9], [6.8, 0, 8.9], [-16.4, 0, 12.2],
  [16.2, 0, 12.2], [-6.5, 0, 14.0], [25.6, 0, -4.5], [-25.5, 0, 12.5], [24.8, 0, 14.2],
  [-33.5, 0, -14.0], [-34.0, 0, 2.0], [-33.5, 0, 14.0], [34.5, 0, -14.0], [35.0, 0, 2.5],
  [34.5, 0, 15.0], [-14.0, 0, -24.0], [2.0, 0, -24.5], [14.5, 0, -24.0], [27.0, 0, -24.0],
  [-25.0, 0, 24.0], [8.0, 0, 24.5], [21.0, 0, 24.5], [-38.0, 0, -20.0], [38.0, 0, -20.0],
];

const SPRUCE_TREES = [
  [-14.1, 0, -5.0], [14.0, 0, -5.4], [-16.2, 0, 5.4], [19.4, 0, 12.2], [24.6, 0, 4.4],
  [6.6, 0, 14.0], [24.5, 0, -12.0], [-26.0, 0, -12.5], [-1.5, 0, -23.0], [11.5, 0, -23.0],
  [-14.5, 0, -23.2], [22.0, 0, -23.2], [-16.0, 0, 23.2], [4.0, 0, 23.2], [-35.5, 0, -27.5],
  [36.5, 0, -28.0], [-42.5, 0, -4.0], [42.5, 0, -2.0], [-42.0, 0, 18.0], [42.0, 0, 18.0],
  [-22.0, 0, -33.5], [22.0, 0, -33.5], [0, 0, -33.5], [32.0, 0, 28.0], [-32.0, 0, 28.0],
];

const STREETLIGHT_POSITIONS = [
  [-28, -2.95, 0], [-20, -2.95, 0], [-12, -2.95, 0], [-3, -2.95, 0], [6, -2.95, 0], [15, -2.95, 0], [26, -2.95, 0],
  [-24, 2.95, Math.PI], [-16, 2.95, Math.PI], [-8, 2.95, Math.PI], [1, 2.95, Math.PI], [10, 2.95, Math.PI], [26, 2.95, Math.PI],
];

function ArchitecturalWindow({ position, size = [1.5, 1.35], isEvening, trimColor = '#252B31' }) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[size[0] + 0.1, size[1] + 0.1, 0.1]} />
        <meshStandardMaterial color={trimColor} roughness={0.38} metalness={0.55} />
      </mesh>
      <mesh position={[0, 0, -0.01]}>
        <boxGeometry args={[size[0], size[1], 0.04]} />
        <meshStandardMaterial
          color={isEvening ? '#E8A849' : '#263440'}
          emissive={isEvening ? '#FFB84D' : '#1E2D38'}
          emissiveIntensity={isEvening ? 0.85 : 0.18}
          roughness={0.5}
        />
      </mesh>
      <mesh position={[0, 0, 0.032]}>
        <boxGeometry args={[size[0] - 0.04, size[1] - 0.04, 0.015]} />
        <meshPhysicalMaterial
          color="#9AD2E6"
          metalness={0.18}
          roughness={0.07}
          reflectivity={0.95}
          transparent
          opacity={isEvening ? 0.42 : 0.62}
        />
      </mesh>
      <mesh position={[0, 0, 0.042]}>
        <boxGeometry args={[0.04, size[1], 0.02]} />
        <meshStandardMaterial color={trimColor} metalness={0.5} roughness={0.35} />
      </mesh>
    </group>
  );
}

/**
 * Individually tailored unique residential home combining 10 architectural massings,
 * 8 surface palettes, varied roofs, balconies, garages/carports, and selection support.
 */
function UniqueResidentialVilla({ villa, isEvening, isSelected, onSelectHouse, textures }) {
  const { form, palette, parking, pos, rotY, mirror, w, d, pool, solar } = villa;
  const pal = PALETTES[palette] || PALETTES['white-charcoal'];
  const primaryMap = pal.useStone ? textures.stoneMap : textures.stuccoMap;

  const gH = 2.3;
  const uH = 1.92;

  return (
    <group
      position={pos}
      rotation={[0, rotY, 0]}
      onClick={(e) => {
        if (e.delta > 5) return;
        e.stopPropagation();
        onSelectHouse(villa);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Plot Lawn & Perimeter Boxwood Hedges */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[w + 2.7, 0.04, d + 2.9]} />
        <meshStandardMaterial map={textures.grassMap} color={isEvening ? '#4C6447' : '#FFFFFF'} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.34, -(d / 2 + 1.28)]} castShadow receiveShadow>
        <boxGeometry args={[w + 2.5, 0.64, 0.32]} />
        <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#395532' : '#79A057'} roughness={0.92} />
      </mesh>
      <mesh position={[-(w / 2 + 1.2), 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.32, 0.64, d + 2.6]} />
        <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#395532' : '#79A057'} roughness={0.92} />
      </mesh>
      <mesh position={[w / 2 + 1.2, 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.32, 0.64, d + 2.6]} />
        <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#395532' : '#79A057'} roughness={0.92} />
      </mesh>

      {isSelected && (
        <mesh position={[0, 0.068, 0]}>
          <boxGeometry args={[w + 2.8, 0.03, d + 3.0]} />
          <meshStandardMaterial color="#00C2FF" emissive="#00C2FF" emissiveIntensity={0.65} wireframe />
        </mesh>
      )}

      {/* Paved Driveway & Entrance Walkway */}
      <mesh position={[mirror * w * 0.28, 0.045, d * 0.72]} receiveShadow>
        <boxGeometry args={[parking === 'double-garage' ? 2.6 : 1.95, 0.03, 2.6]} />
        <meshStandardMaterial map={textures.paverMap} roughness={0.85} />
      </mesh>
      <mesh position={[-mirror * w * 0.14, 0.046, d * 0.68]} receiveShadow>
        <boxGeometry args={[0.92, 0.03, 2.2]} />
        <meshStandardMaterial color="#CEC9BF" roughness={0.8} />
      </mesh>

      {/* Optional Backyard Pool & Travertine Terrace (kept cleanly inside rear hedge) */}
      {pool && (
        <group position={[-mirror * 0.5, 0.04, -(d / 2 + 0.56)]}>
          <mesh receiveShadow>
            <boxGeometry args={[2.9, 0.04, 0.96]} />
            <meshStandardMaterial color="#D8D2C5" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.025, 0]}>
            <boxGeometry args={[2.3, 0.02, 0.68]} />
            <meshPhysicalMaterial
              map={textures.waterMap}
              color="#3DC2E6"
              metalness={0.12}
              roughness={0.08}
              reflectivity={0.92}
            />
          </mesh>
        </group>
      )}

      {/* Mirrored architectural footprint container */}
      <group scale={[mirror, 1, 1]}>
        <VillaBodyAndRoof
          form={form}
          pal={pal}
          primaryMap={primaryMap}
          textures={textures}
          parking={parking}
          w={w}
          d={d}
          gH={gH}
          uH={uH}
          isEvening={isEvening}
          solar={solar}
        />
      </group>
    </group>
  );
}

function createClosedMonoPitchRoof(w, d, lowH, highH) {
  const hw = w / 2;
  const hd = d / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, highH);
  shape.lineTo(-hw, lowH);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -hd);
  return geo;
}

function createClosedButterflyRoof(w, d, valleyH, leftH, rightH) {
  const hw = w / 2;
  const hd = d / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, rightH);
  shape.lineTo(-hw * 0.08, valleyH);
  shape.lineTo(-hw, leftH);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -hd);
  return geo;
}

function createClosedGableRoof(w, d, ridgeH) {
  const hw = w / 2;
  const hd = d / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hd, 0);
  shape.lineTo(hd, 0);
  shape.lineTo(0, ridgeH);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
  geo.rotateY(Math.PI / 2);
  geo.translate(-hw, 0, 0);
  return geo;
}

function createClosedHipRoof(w, d, ridgeH) {
  const hw = w / 2;
  const hd = d / 2;
  const rHalf = Math.max(0.25, hw - hd * 0.72);
  const positions = new Float32Array([
    // South slope (+Z)
    -hw, 0, hd,   hw, 0, hd,    rHalf, ridgeH, 0,
    -hw, 0, hd,   rHalf, ridgeH, 0,  -rHalf, ridgeH, 0,
    // North slope (-Z)
    hw, 0, -hd,  -hw, 0, -hd,  -rHalf, ridgeH, 0,
    hw, 0, -hd,  -rHalf, ridgeH, 0,   rHalf, ridgeH, 0,
    // West hip (-X)
    -hw, 0, -hd, -hw, 0, hd,   -rHalf, ridgeH, 0,
    // East hip (+X)
    hw, 0, hd,    hw, 0, -hd,   rHalf, ridgeH, 0,
    // Sealed bottom face (y = 0)
    -hw, 0, -hd,  hw, 0, -hd,   hw, 0, hd,
    -hw, 0, -hd,  hw, 0, hd,   -hw, 0, hd,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function VillaBodyAndRoof({
  form,
  pal,
  primaryMap,
  textures,
  parking,
  w,
  d,
  gH,
  uH,
  isEvening,
  solar,
}) {
  const uW = form === 'duplex-wing' ? w * 0.88 : form === 'courtyard-l' ? w * 0.64 : w * 0.72;
  const uD = d * 0.76;
  const upperBaseY = 0.22 + gH;
  const upperTopY = upperBaseY + uH;
  const roofW = uW + 0.2;
  const roofD = uD + 0.2;
  const pierH = form === 'stepped-penthouse' ? gH + uH : gH;

  const activeRoofGeo = useMemo(() => {
    if (form === 'mono-pitch') return createClosedMonoPitchRoof(roofW, roofD, 0.16, 0.72);
    if (form === 'split-butterfly') return createClosedButterflyRoof(roofW, roofD, 0.14, 0.56, 0.68);
    if (form === 'gabled-estate') return createClosedGableRoof(roofW, roofD, 0.86);
    if (form === 'hip-villa') return createClosedHipRoof(roofW, roofD, 0.84);
    return null;
  }, [form, roofW, roofD]);

  useEffect(() => () => activeRoofGeo?.dispose(), [activeRoofGeo]);

  const roofSlopeY =
    form === 'concrete-pavilion'
      ? 0.22 + gH + 0.26
      : form === 'mono-pitch' || form === 'split-butterfly' || form === 'hip-villa' || form === 'gabled-estate'
      ? upperTopY + 0.52
      : upperTopY + 0.24;
  const roofSlopeRot =
    form === 'hip-villa' || form === 'gabled-estate'
      ? [0.44, 0, 0]
      : form === 'mono-pitch'
      ? [0.04, 0, 0.14]
      : [0.18, 0, 0];

  return (
    <>
      {/* Foundation Plinth */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.2, 0.2, d + 0.2]} />
        <meshStandardMaterial color="#C8C6BE" roughness={0.84} />
      </mesh>

      {/* Ground Floor Base Volume */}
      <mesh position={[-0.15, 0.22 + gH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.3, gH, d - 0.15]} />
        <meshStandardMaterial map={primaryMap} color={pal.primary} roughness={0.78} />
      </mesh>

      {/* Architectural Feature Accent Pilaster (flush with slab height, zero accidental protrusion) */}
      <mesh position={[-w * 0.44, 0.22 + pierH / 2, 0.02]} castShadow>
        <boxGeometry args={[0.38, pierH, d * 0.72]} />
        <meshStandardMaterial map={textures.stuccoMap} color={pal.secondary} roughness={0.75} />
      </mesh>

      {/* Second Storey Setback & Balcony Deck */}
      {form !== 'concrete-pavilion' && (
        <group>
          <mesh position={[0.15, upperBaseY + uH / 2, -0.15]} castShadow receiveShadow>
            <boxGeometry args={[uW, uH, uD]} />
            <meshStandardMaterial map={textures.stuccoMap} color={pal.primary} roughness={0.76} />
          </mesh>

          <mesh position={[-0.08, upperBaseY + 0.06, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[w + 0.16, 0.12, d + 0.24]} />
            <meshStandardMaterial color={pal.secondary} roughness={0.74} />
          </mesh>
          <mesh position={[-0.1, upperBaseY + 0.36, d / 2 + 0.1]}>
            <boxGeometry args={[w * 0.82, 0.44, 0.04]} />
            <meshPhysicalMaterial color="#A6DCF0" metalness={0.12} roughness={0.08} reflectivity={0.9} transparent opacity={0.48} />
          </mesh>
        </group>
      )}

      {/* WATERTIGHT CLOSED ROOFS FLUSH ON WALLS */}
      {form === 'mono-pitch' && activeRoofGeo && (
        <group position={[0.15, upperTopY, -0.15]}>
          <mesh geometry={activeRoofGeo} castShadow receiveShadow>
            <meshStandardMaterial color={pal.trim} metalness={0.38} roughness={0.5} />
          </mesh>
        </group>
      )}

      {form === 'split-butterfly' && activeRoofGeo && (
        <group position={[0.15, upperTopY, -0.15]}>
          <mesh geometry={activeRoofGeo} castShadow receiveShadow>
            <meshStandardMaterial color={pal.trim} metalness={0.35} roughness={0.52} />
          </mesh>
        </group>
      )}

      {form === 'hip-villa' && activeRoofGeo && (
        <group position={[0.15, upperTopY, -0.15]}>
          <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
            <boxGeometry args={[roofW + 0.08, 0.08, roofD + 0.08]} />
            <meshStandardMaterial color={pal.trim} roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.08, 0]} geometry={activeRoofGeo} castShadow receiveShadow>
            <meshStandardMaterial color={pal.trim} roughness={0.65} />
          </mesh>
        </group>
      )}

      {form === 'gabled-estate' && activeRoofGeo && (
        <group position={[0.15, upperTopY, -0.15]}>
          <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
            <boxGeometry args={[roofW + 0.08, 0.08, roofD + 0.08]} />
            <meshStandardMaterial color={pal.trim} roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.08, 0]} geometry={activeRoofGeo} castShadow receiveShadow>
            <meshStandardMaterial color={pal.trim} roughness={0.64} />
          </mesh>
        </group>
      )}

      {(form === 'stepped-penthouse' ||
        form === 'cantilever-loggia' ||
        form === 'courtyard-l' ||
        form === 'duplex-wing' ||
        form === 'flat-terrace') && (
        <group position={[0.15, upperTopY, -0.15]}>
          <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
            <boxGeometry args={[roofW - 0.04, 0.12, roofD - 0.04]} />
            <meshStandardMaterial map={textures.roofGravelMap} roughness={0.9} />
          </mesh>
          {/* Full Closed 4-Sided Parapet Rim */}
          <mesh position={[0, 0.15, (roofD + 0.06) / 2 - 0.04]}>
            <boxGeometry args={[roofW + 0.08, 0.08, 0.08]} />
            <meshStandardMaterial color={pal.trim} metalness={0.45} />
          </mesh>
          <mesh position={[0, 0.15, -(roofD + 0.06) / 2 + 0.04]}>
            <boxGeometry args={[roofW + 0.08, 0.08, 0.08]} />
            <meshStandardMaterial color={pal.trim} metalness={0.45} />
          </mesh>
          <mesh position={[-(roofW + 0.08) / 2 + 0.04, 0.15, 0]}>
            <boxGeometry args={[0.08, 0.08, roofD]} />
            <meshStandardMaterial color={pal.trim} metalness={0.45} />
          </mesh>
          <mesh position={[(roofW + 0.08) / 2 - 0.04, 0.15, 0]}>
            <boxGeometry args={[0.08, 0.08, roofD]} />
            <meshStandardMaterial color={pal.trim} metalness={0.45} />
          </mesh>
        </group>
      )}

      {form === 'concrete-pavilion' && (
        <group position={[-0.12, 0.22 + gH, 0]}>
          <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
            <boxGeometry args={[w + 0.42, 0.18, d + 0.42]} />
            <meshStandardMaterial color={pal.trim} metalness={0.35} roughness={0.55} />
          </mesh>
          <mesh position={[0, -0.02, d * 0.42]}>
            <boxGeometry args={[w + 0.24, 0.04, 0.5]} />
            <meshStandardMaterial map={textures.woodMap} color={pal.accent} />
          </mesh>
        </group>
      )}

      {/* Windows (cleanly non-overlapping & flush) & Entrance Canopy Porch */}
      <BauhausFrameWindows isEvening={isEvening} pal={pal} w={w} d={d} form={form} gH={gH} uW={uW} uD={uD} />
      <mesh position={[-w * 0.14, 1.25, d / 2 - 0.01]}>
        <boxGeometry args={[0.82, 1.98, 0.08]} />
        <meshStandardMaterial map={textures.woodMap} color={pal.accent} roughness={0.68} />
      </mesh>
      <mesh position={[-w * 0.14, 2.34, d / 2 + 0.28]} castShadow>
        <boxGeometry args={[1.25, 0.08, 0.58]} />
        <meshStandardMaterial color={pal.trim} />
      </mesh>

      {/* Integrated Garages & Covered Car Porches */}
      {(parking === 'enclosed-garage' || parking === 'double-garage') && (
        <group position={[w * 0.36, 0.22, 0.2]}>
          <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
            <boxGeometry args={[parking === 'double-garage' ? 2.45 : 1.95, 2.1, 2.8]} />
            <meshStandardMaterial map={textures.stuccoMap} color={pal.primary} roughness={0.78} />
          </mesh>
          <mesh position={[0, 2.14, 0]} castShadow>
            <boxGeometry args={[parking === 'double-garage' ? 2.58 : 2.08, 0.1, 2.94]} />
            <meshStandardMaterial color={pal.trim} />
          </mesh>
          <mesh position={[0, 0.96, 1.41]}>
            <boxGeometry args={[parking === 'double-garage' ? 2.05 : 1.6, 1.72, 0.05]} />
            <meshStandardMaterial color="#343D45" metalness={0.45} roughness={0.5} />
          </mesh>
        </group>
      )}

      {(parking === 'covered-porch' || parking === 'side-carport') && (
        <group position={[w * 0.42, 0.22, 0.45]}>
          <mesh position={[0, 2.05, 0]} castShadow>
            <boxGeometry args={[2.0, 0.09, 2.75]} />
            <meshStandardMaterial map={textures.woodMap} color={pal.accent} />
          </mesh>
          {[0.88, -0.88].map((px, i) => (
            <mesh key={i} position={[px, 1.02, 1.25]} castShadow>
              <boxGeometry args={[0.1, 2.04, 0.1]} />
              <meshStandardMaterial color={pal.trim} />
            </mesh>
          ))}
        </group>
      )}

      {/* Rooftop Commercial PV Modules mounted cleanly onto roof surface */}
      {solar && (
        <group
          position={[0.15, roofSlopeY, form === 'hip-villa' || form === 'gabled-estate' ? 0.58 : -0.15]}
          rotation={roofSlopeRot}
        >
          {[-0.82, 0.82].map((px, i) => (
            <group key={i} position={[px, 0, 0]}>
              <mesh castShadow>
                <boxGeometry args={[1.38, 0.05, 0.86]} />
                <meshStandardMaterial color="#A8B5C2" metalness={0.78} />
              </mesh>
              <mesh position={[0, 0.03, 0]}>
                <boxGeometry args={[1.3, 0.01, 0.78]} />
                <meshPhysicalMaterial color="#123A5C" metalness={0.75} roughness={0.1} clearcoat={0.9} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Neat Wall-Mounted Smart Meter Box */}
      <mesh position={[w / 2 - 0.05, 1.25, d * 0.16]}>
        <boxGeometry args={[0.08, 0.28, 0.2]} />
        <meshStandardMaterial
          color={solar ? '#00C2FF' : '#29C7B7'}
          emissive={solar ? '#00C2FF' : '#29C7B7'}
          emissiveIntensity={0.35}
        />
      </mesh>
    </>
  );
}

function BauhausFrameWindows({ isEvening, pal, w, d, form, gH, uW, uD }) {
  return (
    <>
      <ArchitecturalWindow
        position={[-w * 0.31, 1.38, d / 2 - 0.05]}
        size={[Math.min(1.12, w * 0.22), 1.48]}
        isEvening={isEvening}
        trimColor={pal.trim}
      />
      {form !== 'concrete-pavilion' && (
        <ArchitecturalWindow
          position={[0.15, 0.22 + gH + 0.98, -0.15 + uD / 2 + 0.01]}
          size={[Math.min(1.95, uW * 0.54), 1.18]}
          isEvening={isEvening}
          trimColor={pal.trim}
        />
      )}
    </>
  );
}

/**
 * 6 Distinct Vehicle Body Profiles + Motorcycles & Scooters
 * Constructed strictly from ground plane y=0 without vertical centering shifts or protruding cabin boxes.
 */
function createVehicleBodyGeometry(bodyType) {
  const s = new THREE.Shape();
  if (bodyType === 'sports') {
    s.moveTo(-1.58, 0.18);
    s.lineTo(1.58, 0.18);
    s.lineTo(1.52, 0.46);
    s.lineTo(0.86, 0.56);
    s.lineTo(0.32, 0.96);
    s.lineTo(-0.48, 0.96);
    s.lineTo(-1.0, 0.54);
    s.lineTo(-1.54, 0.36);
  } else if (bodyType === 'suv' || bodyType === 'mpv') {
    const l = bodyType === 'mpv' ? 1.68 : 1.62;
    s.moveTo(-l, 0.2);
    s.lineTo(l, 0.2);
    s.lineTo(l - 0.04, 0.68);
    s.lineTo(l - 0.34, 1.34);
    s.lineTo(-l + 0.92, 1.34);
    s.lineTo(-l + 0.5, 0.72);
    s.lineTo(-l + 0.05, 0.54);
  } else if (bodyType === 'hatchback' || bodyType === 'ev') {
    const l = bodyType === 'ev' ? 1.54 : 1.4;
    s.moveTo(-l, 0.18);
    s.lineTo(l, 0.18);
    s.lineTo(l - 0.05, 0.56);
    s.lineTo(l - 0.34, 1.14);
    s.lineTo(-l + 0.84, 1.14);
    s.lineTo(-l + 0.42, 0.6);
    s.lineTo(-l + 0.04, 0.44);
  } else {
    s.moveTo(-1.54, 0.18);
    s.lineTo(1.54, 0.18);
    s.lineTo(1.5, 0.56);
    s.lineTo(0.92, 0.64);
    s.lineTo(0.52, 1.12);
    s.lineTo(-0.44, 1.12);
    s.lineTo(-0.92, 0.62);
    s.lineTo(-1.5, 0.46);
  }
  s.closePath();

  const depth = 1.36;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function createVehicleGlassGeometry(bodyType) {
  const s = new THREE.Shape();
  if (bodyType === 'sports') {
    s.moveTo(-0.88, 0.56);
    s.lineTo(0.76, 0.56);
    s.lineTo(0.28, 0.91);
    s.lineTo(-0.44, 0.91);
  } else if (bodyType === 'suv' || bodyType === 'mpv') {
    const l = bodyType === 'mpv' ? 1.68 : 1.62;
    s.moveTo(-l + 0.54, 0.72);
    s.lineTo(l - 0.14, 0.72);
    s.lineTo(l - 0.38, 1.28);
    s.lineTo(-l + 0.92, 1.28);
  } else if (bodyType === 'hatchback' || bodyType === 'ev') {
    const l = bodyType === 'ev' ? 1.54 : 1.4;
    s.moveTo(-l + 0.46, 0.6);
    s.lineTo(l - 0.14, 0.6);
    s.lineTo(l - 0.38, 1.09);
    s.lineTo(-l + 0.84, 1.09);
  } else {
    s.moveTo(-0.82, 0.64);
    s.lineTo(0.84, 0.64);
    s.lineTo(0.48, 1.07);
    s.lineTo(-0.4, 1.07);
  }
  s.closePath();

  const depth = 1.44;
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

const VEHICLE_GEOMETRY_CACHE = new Map();

function getVehicleGeometries(bodyType) {
  if (VEHICLE_GEOMETRY_CACHE.has(bodyType)) {
    return VEHICLE_GEOMETRY_CACHE.get(bodyType);
  }
  const pair = {
    bodyGeo: createVehicleBodyGeometry(bodyType),
    glassGeo: createVehicleGlassGeometry(bodyType),
  };
  VEHICLE_GEOMETRY_CACHE.set(bodyType, pair);
  return pair;
}

function DiverseCar({ position, rotY = 0, color = '#ECECE8', bodyType = 'sedan', charging = false }) {
  const { bodyGeo, glassGeo } = getVehicleGeometries(bodyType);
  const halfLen = bodyType === 'suv' || bodyType === 'mpv' ? 1.62 : bodyType === 'hatchback' ? 1.4 : 1.54;
  const wheelX = bodyType === 'hatchback' ? 0.88 : 0.96;

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <group rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={bodyGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={color}
            metalness={0.5}
            roughness={0.22}
            clearcoat={0.82}
            clearcoatRoughness={0.12}
          />
        </mesh>
        <mesh geometry={glassGeo}>
          <meshPhysicalMaterial color="#13212E" metalness={0.22} roughness={0.07} reflectivity={0.95} />
        </mesh>

        {/* Flush Headlamps & Taillights */}
        {[-0.46, 0.46].map((lz, i) => (
          <mesh key={`hl-${i}`} position={[-halfLen - 0.02, 0.36, lz]}>
            <boxGeometry args={[0.05, 0.1, 0.22]} />
            <meshStandardMaterial color="#FFF7DB" emissive="#FFF1B8" emissiveIntensity={0.45} />
          </mesh>
        ))}
        {[-0.46, 0.46].map((lz, i) => (
          <mesh key={`tl-${i}`} position={[halfLen + 0.02, 0.44, lz]}>
            <boxGeometry args={[0.05, 0.1, 0.24]} />
            <meshStandardMaterial color="#D92D20" emissive="#D92D20" emissiveIntensity={0.35} />
          </mesh>
        ))}

        {/* 4 Wheels resting squarely on y = 0.00 (tire radius = 0.24 centered at y = 0.24) */}
        {[
          [-wheelX, 0.24, 0.72],
          [wheelX, 0.24, 0.72],
          [-wheelX, 0.24, -0.72],
          [wheelX, 0.24, -0.72],
        ].map(([wx, wy, wz], idx) => (
          <group key={idx} position={[wx, wy, wz]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.24, 0.24, 0.18, 18]} />
              <meshStandardMaterial color="#14181D" roughness={0.85} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.14, 0.14, 0.19, 12]} />
              <meshStandardMaterial color="#C8D2DC" metalness={0.85} roughness={0.22} />
            </mesh>
          </group>
        ))}
      </group>

      {charging && (
        <group position={[1.15, 0, -0.92]}>
          <mesh position={[0, 0.62, 0]} castShadow>
            <boxGeometry args={[0.22, 1.24, 0.18]} />
            <meshStandardMaterial color="#25394A" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.95, 0.1]}>
            <boxGeometry args={[0.13, 0.24, 0.02]} />
            <meshStandardMaterial color="#00C2FF" emissive="#00C2FF" emissiveIntensity={1.1} />
          </mesh>
          <mesh position={[-0.22, 0.65, 0.05]} rotation={[0, 0, -0.8]}>
            <cylinderGeometry args={[0.02, 0.02, 0.62, 8]} />
            <meshStandardMaterial color="#00C2FF" />
          </mesh>
        </group>
      )}
    </group>
  );
}

function DiverseTwoWheeler({ position, rotY = 0, color = '#B83838', type = 'motorcycle' }) {
  const wheelR = type === 'scooter' ? 0.18 : 0.24;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, wheelR + 0.3, 0]} castShadow>
        <boxGeometry args={[type === 'scooter' ? 0.34 : 0.26, 0.24, 0.9]} />
        <meshPhysicalMaterial color={color} metalness={0.55} roughness={0.25} clearcoat={0.7} />
      </mesh>
      <mesh position={[0, wheelR + 0.44, -0.18]} castShadow>
        <boxGeometry args={[0.24, 0.09, 0.42]} />
        <meshStandardMaterial color="#192027" roughness={0.8} />
      </mesh>
      <mesh position={[0, wheelR + 0.42, 0.4]} rotation={[-0.28, 0, 0]} castShadow>
        <boxGeometry args={[0.08, 0.56, 0.08]} />
        <meshStandardMaterial color="#B5C0C9" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, wheelR + 0.68, 0.32]}>
        <boxGeometry args={[0.54, 0.04, 0.05]} />
        <meshStandardMaterial color="#1C242C" />
      </mesh>
      <mesh position={[0, wheelR + 0.54, 0.46]}>
        <boxGeometry args={[0.14, 0.1, 0.05]} />
        <meshStandardMaterial color="#FFF7DB" emissive="#FFF1B8" emissiveIntensity={0.45} />
      </mesh>
      {[0.46, -0.44].map((wz, i) => (
        <group key={i} position={[0, wheelR, wz]} rotation={[0, 0, Math.PI / 2]}>
          <mesh castShadow>
            <cylinderGeometry args={[wheelR, wheelR, 0.11, 16]} />
            <meshStandardMaterial color="#11161B" roughness={0.85} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[wheelR * 0.55, wheelR * 0.55, 0.12, 12]} />
            <meshStandardMaterial color="#C8D2DC" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function CutawayUndergroundTrench() {
  return (
    <group position={[0, 0.02, -5.85]}>
      <mesh receiveShadow>
        <boxGeometry args={[7.2, 0.06, 0.74]} />
        <meshStandardMaterial color="#171E26" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.06, -0.35]}>
        <boxGeometry args={[7.2, 0.08, 0.06]} />
        <meshStandardMaterial color="#8A9299" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.06, 0.35]}>
        <boxGeometry args={[7.2, 0.08, 0.06]} />
        <meshStandardMaterial color="#8A9299" roughness={0.8} />
      </mesh>
      {[-2.8, -1.4, 0, 1.4, 2.8].map((rx, i) => (
        <mesh key={i} position={[rx, 0.04, 0]}>
          <boxGeometry args={[0.08, 0.04, 0.62]} />
          <meshStandardMaterial color="#475569" metalness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[0.54, 0.14, 0.54]} />
        <meshStandardMaterial color="#273848" metalness={0.45} roughness={0.4} />
      </mesh>
    </group>
  );
}

function LandscapedPark({ isEvening, textures }) {
  return (
    <group position={[21.4, 0, 8.2]}>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[8.8, 0.06, 6.6]} />
        <meshStandardMaterial map={textures.grassMap} color={isEvening ? '#4C6447' : '#FFFFFF'} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.062, 0]} receiveShadow>
        <boxGeometry args={[7.8, 0.02, 1.1]} />
        <meshStandardMaterial map={textures.paverMap} roughness={0.88} />
      </mesh>
      <mesh position={[-1.4, 0.062, 0.2]} receiveShadow>
        <boxGeometry args={[1.1, 0.02, 5.4]} />
        <meshStandardMaterial map={textures.paverMap} roughness={0.88} />
      </mesh>
      {[
        [-0.1, -1.05, 0],
        [2.4, 0.95, Math.PI],
      ].map(([bx, bz, rot], idx) => (
        <group key={idx} position={[bx, 0.06, bz]} rotation={[0, rot, 0]}>
          <mesh position={[0, 0.34, 0]} castShadow>
            <boxGeometry args={[1.45, 0.08, 0.45]} />
            <meshStandardMaterial map={textures.woodMap} color="#9E714C" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.62, -0.18]} castShadow>
            <boxGeometry args={[1.45, 0.32, 0.07]} />
            <meshStandardMaterial map={textures.woodMap} color="#8D6140" roughness={0.75} />
          </mesh>
        </group>
      ))}
      <group position={[2.2, 0, -1.4]}>
        {[[-1.0, -0.8], [1.0, -0.8], [-1.0, 0.8], [1.0, 0.8]].map(([px, pz], idx) => (
          <mesh key={idx} position={[px, 1.08, pz]} castShadow>
            <boxGeometry args={[0.1, 2.16, 0.1]} />
            <meshStandardMaterial map={textures.woodMap} color="#8C6444" roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0, 2.18, 0]} castShadow>
          <boxGeometry args={[2.3, 0.1, 1.9]} />
          <meshStandardMaterial map={textures.woodMap} color="#9B7250" roughness={0.78} />
        </mesh>
      </group>
    </group>
  );
}

export default function NeighbourhoodEnvironment({
  lightingMode = 'day',
  isRunning = true,
  selectedHouseId,
  onSelectHouse,
}) {
  const isEvening = lightingMode === 'evening';
  const textures = useMemo(() => getArchitecturalTextures(), []);

  const trunkRef = useRef();
  const lobe1Ref = useRef();
  const lobe2Ref = useRef();
  const lobe3Ref = useRef();
  const spruceTrunkRef = useRef();
  const spruceLowRef = useRef();
  const spruceMidRef = useRef();
  const spruceTopRef = useRef();
  const distantBaseRef = useRef();
  const distantTopRef = useRef();
  const poleRef = useRef();
  const lampRef = useRef();
  const car1Ref = useRef();
  const car2Ref = useRef();

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    if (trunkRef.current && lobe1Ref.current && lobe2Ref.current && lobe3Ref.current) {
      BROADLEAF_TREES.forEach(([x, y, z], i) => {
        const s = 0.92 + (i % 3) * 0.16;
        dummy.position.set(x, y + 0.95 * s, z);
        dummy.rotation.set(0, i * 0.9, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        trunkRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, y + 2.35 * s, z);
        dummy.scale.set(1.15 * s, 0.95 * s, 1.15 * s);
        dummy.updateMatrix();
        lobe1Ref.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x + 0.55 * s, y + 2.15 * s, z + 0.35 * s);
        dummy.scale.set(0.85 * s, 0.8 * s, 0.85 * s);
        dummy.updateMatrix();
        lobe2Ref.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x - 0.5 * s, y + 2.45 * s, z - 0.3 * s);
        dummy.scale.set(0.9 * s, 0.85 * s, 0.9 * s);
        dummy.updateMatrix();
        lobe3Ref.current.setMatrixAt(i, dummy.matrix);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
      lobe1Ref.current.instanceMatrix.needsUpdate = true;
      lobe2Ref.current.instanceMatrix.needsUpdate = true;
      lobe3Ref.current.instanceMatrix.needsUpdate = true;
    }

    if (spruceTrunkRef.current && spruceLowRef.current && spruceMidRef.current && spruceTopRef.current) {
      SPRUCE_TREES.forEach(([x, y, z], i) => {
        const s = 0.95 + (i % 3) * 0.14;
        dummy.rotation.set(0, i * 0.5, 0);

        dummy.position.set(x, y + 0.75 * s, z);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        spruceTrunkRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, y + 1.85 * s, z);
        dummy.scale.set(1.12 * s, 1.0 * s, 1.12 * s);
        dummy.updateMatrix();
        spruceLowRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, y + 2.75 * s, z);
        dummy.scale.set(0.86 * s, 0.92 * s, 0.86 * s);
        dummy.updateMatrix();
        spruceMidRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, y + 3.55 * s, z);
        dummy.scale.set(0.58 * s, 0.82 * s, 0.58 * s);
        dummy.updateMatrix();
        spruceTopRef.current.setMatrixAt(i, dummy.matrix);
      });
      spruceTrunkRef.current.instanceMatrix.needsUpdate = true;
      spruceLowRef.current.instanceMatrix.needsUpdate = true;
      spruceMidRef.current.instanceMatrix.needsUpdate = true;
      spruceTopRef.current.instanceMatrix.needsUpdate = true;
    }

    if (distantBaseRef.current && distantTopRef.current) {
      DISTANT_VILLAS.forEach(([x, y, z, rot], i) => {
        dummy.rotation.set(0, rot, 0);
        dummy.position.set(x, y + 1.15, z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        distantBaseRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x - 0.3, y + 2.8, z - 0.2);
        dummy.updateMatrix();
        distantTopRef.current.setMatrixAt(i, dummy.matrix);
      });
      distantBaseRef.current.instanceMatrix.needsUpdate = true;
      distantTopRef.current.instanceMatrix.needsUpdate = true;
    }

    if (poleRef.current && lampRef.current) {
      STREETLIGHT_POSITIONS.forEach(([x, z, rotY], i) => {
        dummy.position.set(x, 1.85, z);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poleRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, 3.65, z + (z < 0 ? 0.35 : -0.35));
        dummy.updateMatrix();
        lampRef.current.setMatrixAt(i, dummy.matrix);
      });
      poleRef.current.instanceMatrix.needsUpdate = true;
      lampRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [dummy]);

  useFrame((_, delta) => {
    if (!isRunning) return;
    if (car1Ref.current) {
      let x = car1Ref.current.position.x + delta * 2.1;
      if (x > 12.2) x = -34;
      car1Ref.current.position.x = x;
    }
    if (car2Ref.current) {
      let x = car2Ref.current.position.x - delta * 1.8;
      if (x < -34) x = 12.2;
      car2Ref.current.position.x = x;
    }
  });

  const roadDashXs = useMemo(() => Array.from({ length: 17 }, (_, i) => -32 + i * 3), []);

  return (
    <group>
      {/* Extensive Horizon Landscape fading gently into sunlit countryside */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[180, 160]} />
        <meshStandardMaterial
          map={textures.grassMap}
          color={isEvening ? '#394D38' : '#D5E2BD'}
          roughness={0.94}
        />
      </mesh>

      {/* Subtle Rolling Elevation Hills on Far Horizon */}
      {[
        [-42, -0.4, -48, 28, 3.2],
        [15, -0.4, -52, 34, 3.6],
        [48, -0.4, -30, 26, 2.8],
        [-48, -0.4, 24, 30, 3.0],
      ].map(([hx, hy, hz, rad, height], i) => (
        <mesh key={`hill-${i}`} position={[hx, hy, hz]} scale={[1.4, height / rad, 1]} receiveShadow>
          <sphereGeometry args={[rad, 16, 12]} />
          <meshStandardMaterial
            map={textures.grassMap}
            color={isEvening ? '#2E402D' : '#BDD29E'}
            roughness={0.95}
          />
        </mesh>
      ))}

      {/* Interconnected Asphalt Roads: Main Boulevard, Two Cross Avenues & Outer Drives + Roundabout */}
      <mesh position={[-5.5, 0.01, 0]} receiveShadow>
        <boxGeometry args={[66, 0.04, 5.2]} />
        <meshStandardMaterial map={textures.asphaltMap} color={isEvening ? '#5B6269' : '#FFFFFF'} roughness={0.86} />
      </mesh>
      <mesh position={[19.5, 0.01, 0]} receiveShadow>
        <cylinderGeometry args={[4.85, 4.85, 0.04, 48]} />
        <meshStandardMaterial map={textures.asphaltMap} color={isEvening ? '#5B6269' : '#FFFFFF'} roughness={0.86} />
      </mesh>
      {/* Roundabout Central Landscaped Island */}
      <mesh position={[19.5, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[1.68, 1.75, 0.1, 36]} />
        <meshStandardMaterial color="#B9B8B0" roughness={0.85} />
      </mesh>
      <mesh position={[19.5, 0.13, 0]} receiveShadow>
        <cylinderGeometry args={[1.5, 1.5, 0.06, 32]} />
        <meshStandardMaterial map={textures.foliageMap} color="#5D873E" roughness={0.9} />
      </mesh>
      <mesh position={[19.5, 0.35, 0]} castShadow>
        <dodecahedronGeometry args={[0.45, 1]} />
        <meshStandardMaterial map={textures.foliageMap} color="#4A7332" roughness={0.9} />
      </mesh>

      {/* Intersecting Cross Avenues + Secondary Residential Loop Roads */}
      {[-25.4, -15.2, 15.2, 25.4].map((ax, idx) => (
        <mesh key={`ave-${idx}`} position={[ax, 0.008, -2]} receiveShadow>
          <boxGeometry args={[3.6, 0.035, 52]} />
          <meshStandardMaterial map={textures.asphaltMap} color={isEvening ? '#5B6269' : '#FFFFFF'} roughness={0.88} />
        </mesh>
      ))}
      <mesh position={[0, 0.008, -12.8]} receiveShadow>
        <boxGeometry args={[72, 0.035, 3.6]} />
        <meshStandardMaterial map={textures.asphaltMap} color={isEvening ? '#5B6269' : '#FFFFFF'} roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.008, 12.8]} receiveShadow>
        <boxGeometry args={[72, 0.035, 3.6]} />
        <meshStandardMaterial map={textures.asphaltMap} color={isEvening ? '#5B6269' : '#FFFFFF'} roughness={0.88} />
      </mesh>

      {/* Sidewalks & Concrete Kerbs */}
      <mesh position={[-5.5, 0.045, -3.25]} receiveShadow>
        <boxGeometry args={[66, 0.09, 1.35]} />
        <meshStandardMaterial map={textures.paverMap} color="#B8BBB6" roughness={0.84} />
      </mesh>
      <mesh position={[-5.5, 0.045, 3.25]} receiveShadow>
        <boxGeometry args={[66, 0.09, 1.35]} />
        <meshStandardMaterial map={textures.paverMap} color="#B8BBB6" roughness={0.84} />
      </mesh>

      {roadDashXs.map((dx) => (
        <mesh key={`dash-${dx}`} position={[dx, 0.035, 0]}>
          <boxGeometry args={[1.45, 0.01, 0.14]} />
          <meshStandardMaterial color="#E9ECEF" roughness={0.6} />
        </mesh>
      ))}

      {/* Community Distribution Pillar */}
      <group position={[-12.5, 0, -3.5]}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.95, 1.1, 0.85]} />
          <meshStandardMaterial color="#344452" metalness={0.45} roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.92, 0.44]}>
          <boxGeometry args={[0.45, 0.16, 0.03]} />
          <meshStandardMaterial color="#E5A93B" emissive="#E5A93B" emissiveIntensity={0.6} />
        </mesh>
      </group>

      {/* Cutaway Underground Shared P2P AC Distribution Trench */}
      <CutawayUndergroundTrench />

      {/* 22 Detailed Unique Foreground Residential Villas */}
      {COMMUNITY_HOUSES.map((villa) => (
        <UniqueResidentialVilla
          key={villa.id}
          villa={villa}
          isEvening={isEvening}
          isSelected={selectedHouseId === villa.id}
          onSelectHouse={onSelectHouse}
          textures={textures}
        />
      ))}

      {/* Distant Horizon Homes (Instanced for 60 FPS continuous development depth) */}
      <instancedMesh ref={distantBaseRef} args={[null, null, DISTANT_VILLAS.length]} castShadow receiveShadow>
        <boxGeometry args={[4.8, 2.3, 4.0]} />
        <meshStandardMaterial map={textures.stuccoMap} color="#ECEAE3" roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={distantTopRef} args={[null, null, DISTANT_VILLAS.length]} castShadow>
        <boxGeometry args={[3.4, 1.5, 3.0]} />
        <meshStandardMaterial map={textures.stuccoMap} color="#DFDDD5" roughness={0.8} />
      </instancedMesh>

      {/* Landscaped Park */}
      <LandscapedPark isEvening={isEvening} textures={textures} />

      {/* 6 Distinct Vehicle Models + Motorcycles & Scooters positioned strictly on driveways/kerb bays (zero sidewalk/building overlap) */}
      <DiverseCar position={[-11.6, 0, -4.85]} rotY={Math.PI / 2} color="#A5BCC4" bodyType="ev" charging />
      <DiverseCar position={[9.8, 0, -4.85]} rotY={Math.PI / 2} color="#ECECE8" bodyType="sedan" />
      <DiverseCar position={[-20.0, 0, -4.85]} rotY={Math.PI / 2} color="#1C2126" bodyType="suv" />
      <DiverseCar position={[20.6, 0, -4.85]} rotY={Math.PI / 2} color="#B93131" bodyType="sports" />
      <DiverseCar position={[-10.4, 0, 4.78]} rotY={-Math.PI / 2} color="#476078" bodyType="mpv" />
      <DiverseCar position={[10.5, 0, 4.78]} rotY={-Math.PI / 2} color="#3B74B5" bodyType="hatchback" />
      <DiverseCar position={[2.2, 0, 4.74]} rotY={-Math.PI / 2} color="#BCC5CD" bodyType="sports" />
      <DiverseCar position={[-21.8, 0, 4.78]} rotY={-Math.PI / 2} color="#6B737B" bodyType="suv" />
      <DiverseTwoWheeler position={[-2.9, 0, 5.1]} rotY={0.25} color="#B83838" type="motorcycle" />
      <DiverseTwoWheeler position={[10.2, 0, -15.3]} rotY={1.2} color="#EAECE8" type="scooter" />

      {/* Two Slow-Moving Vehicles strictly inside Straight Main Boulevard Lanes (clear of Roundabout) */}
      <group ref={car1Ref} position={[-14, 0, 1.25]}>
        <DiverseCar position={[0, 0, 0]} rotY={-Math.PI / 2} color="#254160" bodyType="sedan" />
      </group>
      <group ref={car2Ref} position={[9, 0, -1.25]}>
        <DiverseCar position={[0, 0, 0]} rotY={Math.PI / 2} color="#F2F1EC" bodyType="ev" />
      </group>

      {/* Instanced Multi-Cluster Deciduous & Evergreen Trees */}
      <instancedMesh ref={trunkRef} args={[null, null, BROADLEAF_TREES.length]} castShadow>
        <cylinderGeometry args={[0.14, 0.24, 1.9, 8]} />
        <meshStandardMaterial color="#4D392B" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={lobe1Ref} args={[null, null, BROADLEAF_TREES.length]} castShadow receiveShadow>
        <icosahedronGeometry args={[1.05, 1]} />
        <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#324B2D' : '#6F9848'} roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={lobe2Ref} args={[null, null, BROADLEAF_TREES.length]} castShadow>
        <icosahedronGeometry args={[0.92, 1]} />
        <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#2B4226' : '#83AA56'} roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={lobe3Ref} args={[null, null, BROADLEAF_TREES.length]} castShadow>
        <icosahedronGeometry args={[0.95, 1]} />
        <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#293D23' : '#587E39'} roughness={0.88} />
      </instancedMesh>

      <instancedMesh ref={spruceTrunkRef} args={[null, null, SPRUCE_TREES.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 1.5, 8]} />
        <meshStandardMaterial color="#3E2E23" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={spruceLowRef} args={[null, null, SPRUCE_TREES.length]} castShadow>
        <coneGeometry args={[1.05, 1.6, 10]} />
        <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#203622' : '#35592D'} roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={spruceMidRef} args={[null, null, SPRUCE_TREES.length]} castShadow>
        <coneGeometry args={[0.9, 1.45, 10]} />
        <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#243D26' : '#3F6935'} roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={spruceTopRef} args={[null, null, SPRUCE_TREES.length]} castShadow>
        <coneGeometry args={[0.72, 1.35, 10]} />
        <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#28422B' : '#4C7A3D'} roughness={0.9} />
      </instancedMesh>

      <instancedMesh ref={poleRef} args={[null, null, STREETLIGHT_POSITIONS.length]} castShadow>
        <cylinderGeometry args={[0.05, 0.08, 3.7, 8]} />
        <meshStandardMaterial color="#465666" metalness={0.65} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={lampRef} args={[null, null, STREETLIGHT_POSITIONS.length]}>
        <boxGeometry args={[0.42, 0.09, 0.2]} />
        <meshStandardMaterial
          color={isEvening ? '#FFE1A3' : '#9EB1BF'}
          emissive={isEvening ? '#FFB84D' : '#000000'}
          emissiveIntensity={isEvening ? 1.8 : 0}
        />
      </instancedMesh>
    </group>
  );
}
