import { useEffect, useMemo } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { HOUSE_B_ORIGIN, HOUSE_C_ORIGIN } from '../../data/microgridSimulation';
import { getArchitecturalTextures } from './pbrTextures';

function MountedSolarPanel({ position, rotation = [0.2, 0, 0], active = true }) {
  return (
    <group position={position}>
      {/* Vertical Aluminum Ballast Supports grounded on House C Flat Deck */}
      <mesh position={[-0.6, -0.1, 0.3]} castShadow>
        <boxGeometry args={[0.05, 0.24, 0.05]} />
        <meshStandardMaterial color="#8A99A8" metalness={0.8} />
      </mesh>
      <mesh position={[0.6, -0.1, 0.3]} castShadow>
        <boxGeometry args={[0.05, 0.24, 0.05]} />
        <meshStandardMaterial color="#8A99A8" metalness={0.8} />
      </mesh>
      <mesh position={[-0.6, -0.02, -0.3]} castShadow>
        <boxGeometry args={[0.05, 0.4, 0.05]} />
        <meshStandardMaterial color="#8A99A8" metalness={0.8} />
      </mesh>
      <mesh position={[0.6, -0.02, -0.3]} castShadow>
        <boxGeometry args={[0.05, 0.4, 0.05]} />
        <meshStandardMaterial color="#8A99A8" metalness={0.8} />
      </mesh>

      <group rotation={rotation}>
        <mesh castShadow>
          <boxGeometry args={[1.65, 0.06, 0.96]} />
          <meshStandardMaterial color="#A8B5C2" metalness={0.78} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.036, 0]}>
          <boxGeometry args={[1.54, 0.012, 0.86]} />
          <meshPhysicalMaterial
            color={active ? '#163D5C' : '#1E2730'}
            emissive={active ? '#F4B942' : '#000000'}
            emissiveIntensity={active ? 0.12 : 0}
            metalness={0.75}
            roughness={0.1}
            clearcoat={0.9}
          />
        </mesh>
      </group>
    </group>
  );
}

function HouseBadge({ position, code, role, metric, accent, selected }) {
  return (
    <Html position={position} center distanceFactor={16} zIndexRange={[10, 0]}>
      <div
        className={`pointer-events-none select-none px-2.5 py-1.5 rounded-md border backdrop-blur-md transition-all min-w-[148px] text-left shadow-lg ${
          selected
            ? 'bg-midnightGraphite/95 border-solarAmber/80'
            : 'bg-midnightGraphite/80 border-white/15'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-bold tracking-wider uppercase" style={{ color: accent }}>
            {code}
          </span>
          <span className="font-mono text-[8.5px] text-mutedGrey">SIM</span>
        </div>
        <div className="font-sans text-[10px] text-warmWhite/90 leading-tight">{role}</div>
        <div className="font-mono text-[9.5px] text-mutedGrey mt-0.5 tabular-nums">{metric}</div>
      </div>
    </Html>
  );
}

/**
 * Creates a clean solid flush mono-pitch roof wedge without open side gaps.
 */
function createClosedShedWedgeGeometry(w, hRise, d) {
  const s = new THREE.Shape();
  s.moveTo(-d / 2, 0);
  s.lineTo(d / 2, 0);
  s.lineTo(d / 2, hRise);
  s.lineTo(-d / 2, 0.14);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: w,
    bevelEnabled: false,
  });
  geo.rotateY(Math.PI / 2);
  geo.translate(-w / 2, 0, 0);
  return geo;
}

export default function DemoHouses({ sim, derived, actions }) {
  const isEvening = sim.lightingMode === 'evening';
  const textures = useMemo(() => getArchitecturalTextures(), []);
  const houseCWedgeGeo = useMemo(() => createClosedShedWedgeGeometry(5.5, 0.72, 4.35), []);

  useEffect(() => () => houseCWedgeGeo.dispose(), [houseCWedgeGeo]);

  const receivingP2p = sim.p2pConnected && (derived.aToBKw + derived.cToBKw > 0);
  const houseCActiveSolar = sim.houseCSolarEnabled && sim.solarEnabled && !isEvening;

  return (
    <group>
      {/* HOUSE B — CONTEMPORARY BAUHAUS VILLA CONSUMER */}
      <group
        position={HOUSE_B_ORIGIN}
        onClick={(e) => {
          if (e.delta > 5) return;
          e.stopPropagation();
          actions.selectHouse('House B');
        }}
      >
        {/* Plot Lawn & Driveway */}
        <mesh position={[0, 0.025, -0.15]} receiveShadow>
          <boxGeometry args={[9.4, 0.05, 7.2]} />
          <meshStandardMaterial map={textures.grassMap} color={isEvening ? '#4C6447' : '#FFFFFF'} roughness={0.92} />
        </mesh>
        <mesh position={[2.7, 0.052, 2.0]} receiveShadow>
          <boxGeometry args={[2.25, 0.03, 2.8]} />
          <meshStandardMaterial map={textures.paverMap} roughness={0.85} />
        </mesh>

        {/* Trimmed Perimeter Garden Hedges (positioned clear of pool deck) */}
        <mesh position={[0, 0.34, -3.55]} castShadow receiveShadow>
          <boxGeometry args={[9.2, 0.66, 0.34]} />
          <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#395532' : '#79A057'} roughness={0.92} />
        </mesh>
        <mesh position={[4.52, 0.34, -0.15]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.66, 6.8]} />
          <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#395532' : '#79A057'} roughness={0.92} />
        </mesh>
        <mesh position={[-4.52, 0.34, -0.7]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.66, 5.6]} />
          <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#395532' : '#79A057'} roughness={0.92} />
        </mesh>

        {/* Travertine Backyard Pool Deck & Swimming Pool cleanly inside backyard */}
        <group position={[-0.6, 0.04, -2.75]}>
          <mesh receiveShadow>
            <boxGeometry args={[3.3, 0.04, 1.25]} />
            <meshStandardMaterial color="#D8D2C5" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.025, 0]}>
            <boxGeometry args={[2.65, 0.02, 0.86]} />
            <meshPhysicalMaterial map={textures.waterMap} color="#3DC2E6" metalness={0.12} roughness={0.08} reflectivity={0.92} />
          </mesh>
        </group>

        {sim.selectedHouseId === 'House B' && (
          <mesh position={[0, 0.072, -0.15]}>
            <boxGeometry args={[9.45, 0.025, 7.25]} />
            <meshStandardMaterial color="#00C2FF" emissive="#00C2FF" emissiveIntensity={0.65} wireframe />
          </mesh>
        )}

        {/* Plinth & Ground Floor Crisp Stucco (y=0.26..2.62) */}
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.6, 0.24, 4.5]} />
          <meshStandardMaterial color="#C8C6BE" roughness={0.84} />
        </mesh>
        <mesh position={[-0.2, 1.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.2, 2.36, 4.2]} />
          <meshStandardMaterial map={textures.stuccoMap} color="#F2F0EA" roughness={0.76} />
        </mesh>

        {/* Ground-to-First Flush Slab & Glass Terrace Rail */}
        <mesh position={[0, 2.68, 0.05]} castShadow>
          <boxGeometry args={[6.4, 0.14, 4.4]} />
          <meshStandardMaterial map={textures.stuccoMap} color="#F2F0EA" roughness={0.74} />
        </mesh>
        <mesh position={[-2.2, 2.98, 1.9]}>
          <boxGeometry args={[1.7, 0.48, 0.04]} />
          <meshPhysicalMaterial color="#A6DCF0" metalness={0.12} roughness={0.08} reflectivity={0.9} transparent opacity={0.48} />
        </mesh>

        {/* Second Floor Flush Stucco & Closed Gravel Roof with Coping */}
        <mesh position={[0.45, 3.68, -0.15]} castShadow receiveShadow>
          <boxGeometry args={[4.5, 1.88, 3.65]} />
          <meshStandardMaterial map={textures.stuccoMap} color="#ECEAE2" roughness={0.76} />
        </mesh>
        <mesh position={[0.45, 4.68, -0.15]} castShadow>
          <boxGeometry args={[4.74, 0.14, 3.88]} />
          <meshStandardMaterial map={textures.roofGravelMap} roughness={0.9} />
        </mesh>
        <mesh position={[0.45, 4.76, -0.15]}>
          <boxGeometry args={[4.8, 0.05, 3.94]} />
          <meshStandardMaterial color="#252B31" metalness={0.5} roughness={0.38} />
        </mesh>

        {/* Cedar Entry Canopy & Flush Windows */}
        <mesh position={[-1.4, 1.5, 2.13]}>
          <boxGeometry args={[1.85, 2.25, 0.08]} />
          <meshStandardMaterial map={textures.woodMap} color="#8D6443" roughness={0.72} />
        </mesh>
        <mesh position={[-1.4, 2.65, 2.38]} castShadow>
          <boxGeometry args={[2.1, 0.1, 0.58]} />
          <meshStandardMaterial color="#252B31" />
        </mesh>

        {[
          [1.4, 1.45, 2.12],
          [1.6, 3.68, 1.7],
          [-0.4, 3.68, 1.7],
        ].map(([wx, wy, wz], i) => (
          <group key={`hb-w-${i}`} position={[wx, wy, wz]}>
            <mesh>
              <boxGeometry args={[1.48, 1.06, 0.08]} />
              <meshStandardMaterial color="#252B31" metalness={0.5} roughness={0.38} />
            </mesh>
            <mesh position={[0, 0, 0.02]}>
              <boxGeometry args={[1.38, 0.96, 0.04]} />
              <meshPhysicalMaterial
                color={isEvening ? '#FFB84D' : '#8CCCE2'}
                emissive={isEvening ? '#F4B942' : '#1E2D38'}
                emissiveIntensity={isEvening ? 0.8 : 0.14}
                metalness={0.2}
                roughness={0.07}
                reflectivity={0.92}
              />
            </mesh>
          </group>
        ))}

        {/* Smart Energy Meter (matched cleanly to Shared AC Bus [-3.48, 1.55, 1.25]) */}
        <group position={[-3.32, 1.55, 1.25]}>
          <mesh position={[-0.13, 0, 0]} castShadow>
            <boxGeometry args={[0.16, 0.44, 0.34]} />
            <meshStandardMaterial color="#182735" metalness={0.45} roughness={0.35} />
          </mesh>
          <mesh position={[-0.22, 0.05, 0]}>
            <boxGeometry args={[0.02, 0.16, 0.2]} />
            <meshStandardMaterial
              color={receivingP2p ? '#00C2FF' : '#D84343'}
              emissive={receivingP2p ? '#00C2FF' : '#D84343'}
              emissiveIntensity={1.1}
            />
          </mesh>
        </group>

        <mesh position={[2.3, 1.2, 2.12]}>
          <boxGeometry args={[0.45, 0.62, 0.08]} />
          <meshStandardMaterial
            color={receivingP2p ? '#67D4E0' : '#F4B942'}
            emissive={receivingP2p ? '#00C2FF' : '#F4B942'}
            emissiveIntensity={0.32}
          />
        </mesh>

        <HouseBadge
          position={[0.2, 5.2, 0]}
          code="HOUSE B"
          role="Primary Buyer (Consumer)"
          metric={`Load ${derived.bLoad.toFixed(1)} kW • Rx ${sim.houseB.importedKwh.toFixed(1)} kWh`}
          accent={receivingP2p ? '#00C2FF' : '#67D4E0'}
          selected={sim.selectedHouseId === 'House B'}
        />
      </group>

      {/* HOUSE C — PROSUMER COURTYARD RESIDENCE (Closed Solid Flush Wedge Roof!) */}
      <group
        position={HOUSE_C_ORIGIN}
        onClick={(e) => {
          if (e.delta > 5) return;
          e.stopPropagation();
          actions.selectHouse('House C');
        }}
      >
        <mesh position={[0, 0.025, 0]} receiveShadow>
          <boxGeometry args={[9.0, 0.05, 6.8]} />
          <meshStandardMaterial map={textures.grassMap} color={isEvening ? '#4C6447' : '#FFFFFF'} roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.34, 3.22]} castShadow receiveShadow>
          <boxGeometry args={[8.8, 0.66, 0.34]} />
          <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#395532' : '#79A057'} roughness={0.92} />
        </mesh>
        <mesh position={[-4.32, 0.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.66, 6.6]} />
          <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#395532' : '#79A057'} roughness={0.92} />
        </mesh>
        <mesh position={[4.32, 0.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.66, 6.6]} />
          <meshStandardMaterial map={textures.foliageMap} color={isEvening ? '#395532' : '#79A057'} roughness={0.92} />
        </mesh>

        {/* Driveway Pad for Vehicles & Scooter clear of Avenue */}
        <mesh position={[-2.9, 0.052, -2.0]} receiveShadow>
          <boxGeometry args={[2.1, 0.03, 2.7]} />
          <meshStandardMaterial map={textures.paverMap} roughness={0.85} />
        </mesh>

        {sim.selectedHouseId === 'House C' && (
          <mesh position={[0, 0.072, 0]}>
            <boxGeometry args={[9.05, 0.025, 6.85]} />
            <meshStandardMaterial color="#8B6CE8" emissive="#8B6CE8" emissiveIntensity={0.6} wireframe />
          </mesh>
        )}

        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.4, 0.24, 4.5]} />
          <meshStandardMaterial color="#C8C6BE" roughness={0.84} />
        </mesh>

        {/* Cream Bauhaus Living Volume (top exact y = 2.80) + Side Flat Garage */}
        <mesh position={[-0.4, 1.53, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.2, 2.54, 4.1]} />
          <meshStandardMaterial map={textures.stuccoMap} color="#F2F0EA" roughness={0.76} />
        </mesh>
        <mesh position={[2.3, 1.28, -0.25]} castShadow receiveShadow>
          <boxGeometry args={[1.75, 2.04, 3.6]} />
          <meshStandardMaterial map={textures.stuccoMap} color="#E6E4DC" roughness={0.76} />
        </mesh>
        <mesh position={[2.3, 2.34, -0.25]} castShadow>
          <boxGeometry args={[1.88, 0.1, 3.72]} />
          <meshStandardMaterial color="#252B31" metalness={0.45} />
        </mesh>

        <mesh position={[2.3, 2.46, -0.25]} castShadow>
          <boxGeometry args={[1.85, 0.08, 3.9]} />
          <meshStandardMaterial map={textures.woodMap} color="#8D6546" roughness={0.74} />
        </mesh>

        {/* Reflective Windows seated flush on North Wall */}
        {[-1.85, -0.35, 0.95].map((wx, i) => (
          <group key={`hc-w-${i}`} position={[wx, 1.65, -2.07]}>
            <mesh>
              <boxGeometry args={[1.24, 1.34, 0.08]} />
              <meshStandardMaterial color="#252B31" metalness={0.5} />
            </mesh>
            <mesh position={[0, 0, -0.02]}>
              <boxGeometry args={[1.15, 1.25, 0.04]} />
              <meshPhysicalMaterial
                color={isEvening ? '#FFB84D' : '#8CCCE2'}
                emissive={isEvening ? '#F4B942' : '#1E2D38'}
                emissiveIntensity={isEvening ? 0.8 : 0.14}
                metalness={0.2}
                roughness={0.07}
                reflectivity={0.92}
              />
            </mesh>
          </group>
        ))}

        {/* SOLID WATERTIGHT WEDGE ROOF PRISM sitting 100% flush atop y = 2.80 */}
        <mesh position={[-0.4, 2.8, 0]} geometry={houseCWedgeGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#262F38" roughness={0.62} />
        </mesh>

        {sim.houseCSolarEnabled && (
          <group position={[-0.4, 3.25, -0.35]}>
            <MountedSolarPanel position={[-1.05, 0, 0]} active={houseCActiveSolar} />
            <MountedSolarPanel position={[1.05, 0, 0]} active={houseCActiveSolar} />
          </group>
        )}

        {/* Modular Exterior BESS Cabinet */}
        <group position={[2.25, 1.05, -2.14]}>
          <mesh castShadow>
            <boxGeometry args={[0.72, 1.05, 0.24]} />
            <meshStandardMaterial color="#1C2C3B" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.2, -0.13]}>
            <boxGeometry args={[0.4, 0.12, 0.02]} />
            <meshStandardMaterial color="#8B6CE8" emissive="#8B6CE8" emissiveIntensity={0.9} />
          </mesh>
        </group>

        {/* House C Bidirectional Prosumer Smart Meter */}
        <group position={[-2.1, 1.45, -2.3]}>
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.44, 0.22]} />
            <meshStandardMaterial color="#182735" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.06, -0.12]}>
            <boxGeometry args={[0.2, 0.16, 0.02]} />
            <meshStandardMaterial
              color={houseCActiveSolar ? '#00C2FF' : '#E5A93B'}
              emissive={houseCActiveSolar ? '#00C2FF' : '#E5A93B'}
              emissiveIntensity={1.0}
            />
          </mesh>
        </group>

        <HouseBadge
          position={[-0.2, 4.25, 0]}
          code="HOUSE C"
          role="Prosumer (Buy & Sell)"
          metric={`Gen ${derived.cGen.toFixed(1)} kW • In ${sim.houseC.importedKwh.toFixed(1)} / Out ${sim.houseC.exportedKwh.toFixed(1)} kWh`}
          accent="#8B6CE8"
          selected={sim.selectedHouseId === 'House C'}
        />
      </group>
    </group>
  );
}
