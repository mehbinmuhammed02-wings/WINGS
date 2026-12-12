import { useMemo } from 'react';
import { Html } from '@react-three/drei';
import { HARDWARE_COMPONENTS, HOUSE_A_ORIGIN } from '../../data/microgridSimulation';
import { getArchitecturalTextures } from './pbrTextures';

function SelectableEquipment({
  comp,
  isSelected,
  isHovered,
  highlightSize = [0.6, 0.55, 0.3],
  onSelectComponent,
  onHoverComponent,
  children,
}) {
  const accent = comp?.accent || '#00C2FF';
  const active = isSelected || isHovered;

  return (
    <group
      position={comp.localPos}
      onClick={(e) => {
        if (e.delta > 5) return;
        e.stopPropagation();
        onSelectComponent(comp);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHoverComponent?.(comp.id);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'auto';
        onHoverComponent?.(null);
      }}
    >
      <group scale={isSelected ? 1.04 : isHovered ? 1.025 : 1}>
        {children}
      </group>

      {/* Subtle focused highlight light & outline shell ONLY on the matched component */}
      {active && (
        <>
          <pointLight
            position={[0, 0.25, 0.35]}
            distance={2.1}
            intensity={isSelected ? 1.45 : 1.15}
            color={accent}
          />
          <mesh>
            <boxGeometry args={highlightSize} />
            <meshBasicMaterial
              color={accent}
              wireframe
              transparent
              opacity={isSelected ? 0.85 : 0.65}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -highlightSize[1] / 2 - 0.02, 0]}>
            <ringGeometry args={[0.26, 0.34, 24]} />
            <meshBasicMaterial color={accent} side={2} />
          </mesh>
          <Html
            position={[0, highlightSize[1] / 2 + 0.22, 0]}
            center
            distanceFactor={8}
            zIndexRange={[20, 0]}
          >
            <div className="pointer-events-none px-2 py-0.5 rounded bg-midnightGraphite/95 border border-softCyan/70 text-[10px] font-mono text-warmWhite whitespace-nowrap shadow-lg">
              {comp.shortLabel}
            </div>
          </Html>
        </>
      )}
    </group>
  );
}

export default function HouseACutaway({
  sim,
  derived,
  selectedComponentId,
  hoveredComponentId,
  onSelectComponent,
  onHoverComponent,
  actions,
}) {
  const textures = useMemo(() => getArchitecturalTextures(), []);
  const isEvening = sim.lightingMode === 'evening';
  const dimFactor = selectedComponentId ? 0.72 : 1.0;

  const compMap = useMemo(() => {
    const m = {};
    HARDWARE_COMPONENTS.forEach((c) => {
      m[c.id] = c;
    });
    return m;
  }, []);

  const batteryLevelRatio = Math.max(0.08, Math.min(1, sim.houseA.batteryPct / 100));

  return (
    <group position={HOUSE_A_ORIGIN}>
      {/* Sunlit Garden Plot & Pruned Boxwood Perimeter Hedges */}
      <mesh
        position={[0, 0.025, 0]}
        receiveShadow
        onClick={(e) => {
          if (e.delta > 5) return;
          e.stopPropagation();
          actions.selectHouse('House A');
        }}
      >
        <boxGeometry args={[9.8, 0.05, 7.2]} />
        <meshStandardMaterial
          map={textures.grassMap}
          color={isEvening ? '#4C6447' : '#FFFFFF'}
          roughness={0.92}
        />
      </mesh>
      <mesh position={[0, 0.34, -3.42]} castShadow receiveShadow>
        <boxGeometry args={[9.6, 0.66, 0.34]} />
        <meshStandardMaterial
          map={textures.foliageMap}
          color={isEvening ? '#395532' : '#79A057'}
          roughness={0.92}
        />
      </mesh>
      <mesh position={[-4.72, 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.34, 0.66, 6.9]} />
        <meshStandardMaterial
          map={textures.foliageMap}
          color={isEvening ? '#395532' : '#79A057'}
          roughness={0.92}
        />
      </mesh>
      <mesh position={[4.72, 0.34, -0.6]} castShadow receiveShadow>
        <boxGeometry args={[0.34, 0.66, 5.4]} />
        <meshStandardMaterial
          map={textures.foliageMap}
          color={isEvening ? '#395532' : '#79A057'}
          roughness={0.92}
        />
      </mesh>

      {/* Paved Stone Driveway */}
      <mesh position={[-3.7, 0.055, 2.0]} receiveShadow>
        <boxGeometry args={[2.1, 0.03, 2.9]} />
        <meshStandardMaterial map={textures.paverMap} roughness={0.85} />
      </mesh>

      {sim.selectedHouseId === 'House A' && (
        <mesh position={[0, 0.068, 0]}>
          <boxGeometry args={[9.85, 0.02, 7.25]} />
          <meshStandardMaterial color="#00C2FF" emissive="#00C2FF" emissiveIntensity={0.65} wireframe />
        </mesh>
      )}

      {/* Concrete Plinth & Interior Floor Slabs */}
      <mesh position={[0.05, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.3, 0.24, 4.7]} />
        <meshStandardMaterial color="#C8C6BE" roughness={0.84} />
      </mesh>
      <mesh position={[-1.4, 0.27, 0]} receiveShadow>
        <boxGeometry args={[4.1, 0.04, 4.4]} />
        <meshStandardMaterial map={textures.woodMap} color="#8D6546" roughness={0.72} />
      </mesh>
      <mesh position={[1.9, 0.29, 0]} receiveShadow>
        <boxGeometry args={[3.2, 0.03, 4.3]} />
        <meshStandardMaterial color="#232E38" roughness={0.76} />
      </mesh>

      {/* Full-Height Structural Walls (Bottom y=0.26 -> Top y=3.40) */}
      <mesh position={[0.05, 1.83, -2.14]} castShadow receiveShadow>
        <boxGeometry args={[7.15, 3.14, 0.18]} />
        <meshStandardMaterial
          map={textures.stuccoMap}
          color="#F3F2EC"
          roughness={0.76}
          transparent={dimFactor < 1}
          opacity={dimFactor}
        />
      </mesh>
      <mesh position={[-3.44, 1.83, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 3.14, 4.46]} />
        <meshStandardMaterial
          map={textures.stuccoMap}
          color="#EAE8E1"
          roughness={0.76}
          transparent={dimFactor < 1}
          opacity={dimFactor}
        />
      </mesh>
      {/* East Solid Stucco End Wall closing House A Utility Bay cleanly up to Roofline */}
      <mesh position={[3.44, 1.83, -0.55]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 3.14, 3.35]} />
        <meshStandardMaterial
          map={textures.stuccoMap}
          color="#ECEAE3"
          roughness={0.76}
          transparent={dimFactor < 1}
          opacity={dimFactor}
        />
      </mesh>

      {/* Interior Room Partition dividing Living Space & Equipment Utility Alcove */}
      <mesh position={[0.25, 1.83, -0.6]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 3.12, 3.05]} />
        <meshStandardMaterial map={textures.stuccoMap} color="#E6E4DC" roughness={0.78} />
      </mesh>

      {/* Industrial Utility Backboard & Cable Tray */}
      <mesh position={[1.9, 1.55, 0.05]} castShadow receiveShadow>
        <boxGeometry args={[3.1, 2.4, 0.1]} />
        <meshStandardMaterial color="#1F2B36" roughness={0.55} metalness={0.22} />
      </mesh>
      <mesh position={[1.9, 2.52, 0.12]}>
        <boxGeometry args={[2.9, 0.07, 0.06]} />
        <meshStandardMaterial color="#4B5B6B" metalness={0.6} roughness={0.35} />
      </mesh>

      {/* Exterior Utility Pillar mounted cleanly on East Facade (z=0.65) */}
      <group position={[3.35, 1.45, 0.65]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.22, 2.35, 1.95]} />
          <meshStandardMaterial map={textures.stuccoMap} color="#EAE8E0" roughness={0.75} />
        </mesh>
        <mesh position={[0.12, 0.08, 0.1]} castShadow>
          <boxGeometry args={[0.04, 1.78, 1.48]} />
          <meshStandardMaterial color="#9BAAB6" metalness={0.65} roughness={0.32} />
        </mesh>
        <mesh position={[0.3, 1.05, 0.1]} rotation={[0, 0, -0.18]} castShadow>
          <boxGeometry args={[0.48, 0.06, 1.65]} />
          <meshStandardMaterial color="#252B31" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[0.13, 1.6, -0.32]} castShadow>
          <boxGeometry args={[0.06, 2.4, 0.1]} />
          <meshStandardMaterial color="#64748B" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>

      {/* Separate Concrete Protective Earth Inspection Pit */}
      <group position={[3.55, 0.09, 1.15]}>
        <mesh receiveShadow>
          <boxGeometry args={[0.38, 0.12, 0.38]} />
          <meshStandardMaterial color="#6D767E" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.08, 10]} />
          <meshStandardMaterial color="#B87333" metalness={0.8} roughness={0.25} />
        </mesh>
      </group>

      {/* Reflective Glass Cutaway Curtain Glazing & Upper Corner Columns closing cleanly under Roof */}
      <mesh position={[0.05, 1.83, 2.16]}>
        <boxGeometry args={[6.9, 3.05, 0.04]} />
        <meshPhysicalMaterial
          color="#9FD8ED"
          metalness={0.12}
          roughness={0.07}
          reflectivity={0.9}
          transparent
          opacity={0.16}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[3.44, 1.83, 2.15]} castShadow>
        <boxGeometry args={[0.18, 3.14, 0.18]} />
        <meshStandardMaterial color="#252B31" metalness={0.45} roughness={0.45} />
      </mesh>
      <mesh position={[-3.44, 1.83, 2.15]} castShadow>
        <boxGeometry args={[0.18, 3.14, 0.18]} />
        <meshStandardMaterial color="#252B31" metalness={0.45} roughness={0.45} />
      </mesh>

      {/* COMPLETE, SEAMLESS, WATERTIGHT BAUHAUS FLAT ROOF DECK (ZERO GAPS OR ACCIDENTAL OPENINGS!) */}
      <group position={[0.0, 3.4, 0.0]}>
        {/* Timber Ceiling Soffit Band */}
        <mesh position={[0, -0.02, 0]} receiveShadow>
          <boxGeometry args={[7.4, 0.06, 4.9]} />
          <meshStandardMaterial map={textures.woodMap} color="#8D6546" roughness={0.72} />
        </mesh>
        {/* Solid Stucco & Concrete Roof Structural Deck */}
        <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.46, 0.22, 4.96]} />
          <meshStandardMaterial map={textures.stuccoMap} color="#F2F0EA" roughness={0.74} />
        </mesh>
        {/* Gravel Ballast Waterproof Roof Membrane inset cleanly atop Roof Slab */}
        <mesh position={[0, 0.22, 0]} receiveShadow>
          <boxGeometry args={[7.18, 0.04, 4.68]} />
          <meshStandardMaterial map={textures.roofGravelMap} roughness={0.9} />
        </mesh>
        {/* Continuous 4-Sided Charcoal Anodized Parapet Coping Railings */}
        <mesh position={[0, 0.26, -2.42]}>
          <boxGeometry args={[7.52, 0.14, 0.14]} />
          <meshStandardMaterial color="#252B31" metalness={0.5} roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.26, 2.42]}>
          <boxGeometry args={[7.52, 0.14, 0.14]} />
          <meshStandardMaterial color="#252B31" metalness={0.5} roughness={0.38} />
        </mesh>
        <mesh position={[-3.69, 0.26, 0]}>
          <boxGeometry args={[0.14, 0.14, 4.98]} />
          <meshStandardMaterial color="#252B31" metalness={0.5} roughness={0.38} />
        </mesh>
        <mesh position={[3.69, 0.26, 0]}>
          <boxGeometry args={[0.14, 0.14, 4.98]} />
          <meshStandardMaterial color="#252B31" metalness={0.5} roughness={0.38} />
        </mesh>
        {/* Enclosed Roof Combiner Junction Box Conduit Entry at Roofline */}
        <mesh position={[1.55, 0.26, 0.16]} castShadow>
          <boxGeometry args={[0.24, 0.14, 0.2]} />
          <meshStandardMaterial color="#3A4C5A" metalness={0.5} />
        </mesh>
      </group>

      {/* Clean Modern Cutaway Residence Rooms */}
      <group position={[-1.7, 0.3, 0.45]}>
        <mesh position={[0, 0.015, 0]} receiveShadow>
          <boxGeometry args={[2.1, 0.03, 1.6]} />
          <meshStandardMaterial color="#D5D2CA" roughness={0.92} />
        </mesh>
        <mesh position={[-0.3, 0.24, -0.55]} castShadow>
          <boxGeometry args={[1.45, 0.36, 0.58]} />
          <meshStandardMaterial color="#4D5F6D" roughness={0.85} />
        </mesh>
        <mesh position={[-0.3, 0.46, -0.78]} castShadow>
          <boxGeometry args={[1.45, 0.4, 0.14]} />
          <meshStandardMaterial color="#3E4E5A" roughness={0.85} />
        </mesh>
        <mesh position={[-0.2, 0.2, 0.25]} castShadow>
          <boxGeometry args={[0.85, 0.06, 0.48]} />
          <meshStandardMaterial map={textures.woodMap} color="#8D6546" roughness={0.6} />
        </mesh>
      </group>
      <group position={[-1.6, 0.3, -1.55]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[2.2, 0.84, 0.68]} />
          <meshStandardMaterial color="#384754" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.86, 0]} castShadow>
          <boxGeometry args={[2.25, 0.05, 0.72]} />
          <meshStandardMaterial color="#ECEAE2" roughness={0.3} />
        </mesh>
        <mesh position={[-1.4, 0.85, 0.02]} castShadow>
          <boxGeometry args={[0.58, 1.7, 0.62]} />
          <meshStandardMaterial color="#B5C2CB" metalness={0.65} roughness={0.28} />
        </mesh>
      </group>

      {/* ========== 8 INDUSTRIAL SOLAR EQUIPMENT UNITS (WITH BIDIRECTIONAL HOVER HIGHLIGHT!) ========== */}

      {/* 1. Rooftop PV Solar Array with Grounded Aluminum Strut Frames onto Roof Deck */}
      {compMap['pv-array'] && (
        <SelectableEquipment
          comp={compMap['pv-array']}
          isSelected={selectedComponentId === 'pv-array'}
          isHovered={hoveredComponentId === 'pv-array'}
          highlightSize={[4.85, 0.78, 1.95]}
          onSelectComponent={onSelectComponent}
          onHoverComponent={onHoverComponent}
        >
          {/* Vertical Aluminum Tilted Ballast Racking Legs sitting flush on Roof Slab (y=3.62) */}
          {[-1.95, -0.65, 0.65, 1.95].map((lx, i) => (
            <group key={`rack-leg-${i}`}>
              <mesh position={[lx, -0.32, 0.52]} castShadow>
                <boxGeometry args={[0.06, 0.56, 0.06]} />
                <meshStandardMaterial color="#8A99A8" metalness={0.85} roughness={0.25} />
              </mesh>
              <mesh position={[lx, -0.18, -0.52]} castShadow>
                <boxGeometry args={[0.06, 0.86, 0.06]} />
                <meshStandardMaterial color="#8A99A8" metalness={0.85} roughness={0.25} />
              </mesh>
            </group>
          ))}
          <group rotation={[0.32, 0, 0]}>
            {[-0.45, 0.45].map((rz, i) => (
              <mesh key={`rail-${i}`} position={[0, -0.05, rz]} castShadow>
                <boxGeometry args={[4.65, 0.05, 0.06]} />
                <meshStandardMaterial color="#B8C4CF" metalness={0.85} roughness={0.22} />
              </mesh>
            ))}
            {[-1.55, 0, 1.55].map((px, idx) => (
              <group key={`pv-mod-${idx}`} position={[px, 0, 0]}>
                <mesh castShadow>
                  <boxGeometry args={[1.4, 0.06, 1.66]} />
                  <meshStandardMaterial color="#A6B4C0" metalness={0.78} roughness={0.26} />
                </mesh>
                <mesh position={[0, 0.036, 0]}>
                  <boxGeometry args={[1.31, 0.012, 1.56]} />
                  <meshPhysicalMaterial
                    color={sim.solarEnabled ? '#123A5C' : '#1E272F'}
                    emissive={sim.solarEnabled ? '#F4B942' : '#000000'}
                    emissiveIntensity={
                      hoveredComponentId === 'pv-array' ? 0.35 : sim.solarEnabled ? 0.12 : 0
                    }
                    metalness={0.75}
                    roughness={0.1}
                    clearcoat={0.9}
                  />
                </mesh>
                {[-0.4, 0, 0.4].map((gx) => (
                  <mesh key={gx} position={[gx, 0.044, 0]}>
                    <boxGeometry args={[0.012, 0.004, 1.54]} />
                    <meshStandardMaterial color="#D8E2E8" metalness={0.9} />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
        </SelectableEquipment>
      )}

      {/* 2. DC Combiner, Surge Protection & Isolator Enclosure */}
      {compMap['dc-combiner'] && (
        <SelectableEquipment
          comp={compMap['dc-combiner']}
          isSelected={selectedComponentId === 'dc-combiner'}
          isHovered={hoveredComponentId === 'dc-combiner'}
          highlightSize={[0.62, 0.56, 0.28]}
          onSelectComponent={onSelectComponent}
          onHoverComponent={onHoverComponent}
        >
          <mesh castShadow>
            <boxGeometry args={[0.52, 0.46, 0.18]} />
            <meshStandardMaterial color="#DDE2E6" roughness={0.38} metalness={0.2} />
          </mesh>
          <mesh position={[-0.12, 0, 0.095]}>
            <boxGeometry args={[0.16, 0.16, 0.02]} />
            <meshStandardMaterial color="#F4B942" />
          </mesh>
          <mesh position={[-0.12, 0, 0.115]} rotation={[0, 0, sim.solarEnabled ? 0.6 : -0.6]}>
            <boxGeometry args={[0.11, 0.035, 0.03]} />
            <meshStandardMaterial color="#D84343" />
          </mesh>
          <mesh position={[0.12, 0, 0.095]}>
            <boxGeometry args={[0.14, 0.22, 0.02]} />
            <meshStandardMaterial color="#273644" />
          </mesh>
        </SelectableEquipment>
      )}

      {/* 3. Industrial Wall-Mounted Hybrid Inverter */}
      {compMap['hybrid-inverter'] && (
        <SelectableEquipment
          comp={compMap['hybrid-inverter']}
          isSelected={selectedComponentId === 'hybrid-inverter'}
          isHovered={hoveredComponentId === 'hybrid-inverter'}
          highlightSize={[0.76, 0.88, 0.34]}
          onSelectComponent={onSelectComponent}
          onHoverComponent={onHoverComponent}
        >
          <mesh castShadow>
            <boxGeometry args={[0.66, 0.78, 0.24]} />
            <meshStandardMaterial color="#EDEFEA" metalness={0.42} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.22, 0.125]}>
            <boxGeometry args={[0.56, 0.22, 0.02]} />
            <meshStandardMaterial color="#2A343E" metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.1, 0.125]}>
            <boxGeometry args={[0.34, 0.2, 0.02]} />
            <meshStandardMaterial color="#0E1722" />
          </mesh>
          <mesh position={[0, 0.1, 0.138]}>
            <boxGeometry args={[0.26, 0.13, 0.01]} />
            <meshStandardMaterial color="#67D4E0" emissive="#00C2FF" emissiveIntensity={0.85} />
          </mesh>
        </SelectableEquipment>
      )}

      {/* 4. Modular BESS Storage Cabinet */}
      {compMap['bess-cabinet'] && (
        <SelectableEquipment
          comp={compMap['bess-cabinet']}
          isSelected={selectedComponentId === 'bess-cabinet'}
          isHovered={hoveredComponentId === 'bess-cabinet'}
          highlightSize={[0.92, 1.28, 0.58]}
          onSelectComponent={onSelectComponent}
          onHoverComponent={onHoverComponent}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.82, 1.18, 0.48]} />
            <meshStandardMaterial color="#182735" metalness={0.48} roughness={0.34} />
          </mesh>
          <mesh position={[0, 0.36, 0.245]}>
            <boxGeometry args={[0.64, 0.16, 0.02]} />
            <meshStandardMaterial color="#2B3D4D" />
          </mesh>
          <mesh position={[0, -0.32 + 0.32 * batteryLevelRatio, 0.248]}>
            <boxGeometry args={[0.16, 0.64 * batteryLevelRatio, 0.02]} />
            <meshStandardMaterial
              color={sim.batteryMode === 'discharge' ? '#E5A93B' : '#8B6CE8'}
              emissive={sim.batteryMode === 'discharge' ? '#E5A93B' : '#8B6CE8'}
              emissiveIntensity={1.0}
            />
          </mesh>
        </SelectableEquipment>
      )}

      {/* 5. AC Distribution & Protection Panel */}
      {compMap['ac-distribution'] && (
        <SelectableEquipment
          comp={compMap['ac-distribution']}
          isSelected={selectedComponentId === 'ac-distribution'}
          isHovered={hoveredComponentId === 'ac-distribution'}
          highlightSize={[0.58, 0.66, 0.26]}
          onSelectComponent={onSelectComponent}
          onHoverComponent={onHoverComponent}
        >
          <mesh castShadow>
            <boxGeometry args={[0.48, 0.56, 0.16]} />
            <meshStandardMaterial color="#DFE4E8" roughness={0.38} metalness={0.25} />
          </mesh>
          {[-0.12, -0.04, 0.04, 0.12].map((mx, i) => (
            <mesh key={`mcb-${i}`} position={[mx, 0.02, 0.085]}>
              <boxGeometry args={[0.048, 0.16, 0.025]} />
              <meshStandardMaterial color="#1D2731" />
            </mesh>
          ))}
        </SelectableEquipment>
      )}

      {/* 6. Bidirectional Digital Smart Energy Meter */}
      {compMap['smart-meter'] && (
        <SelectableEquipment
          comp={compMap['smart-meter']}
          isSelected={selectedComponentId === 'smart-meter'}
          isHovered={hoveredComponentId === 'smart-meter'}
          highlightSize={[0.32, 0.58, 0.46]}
          onSelectComponent={onSelectComponent}
          onHoverComponent={onHoverComponent}
        >
          <mesh castShadow>
            <boxGeometry args={[0.22, 0.48, 0.36]} />
            <meshStandardMaterial color="#182838" metalness={0.45} roughness={0.35} />
          </mesh>
          <mesh position={[0.12, 0.06, 0]}>
            <boxGeometry args={[0.02, 0.18, 0.24]} />
            <meshStandardMaterial
              color={sim.p2pConnected ? '#00C2FF' : '#D84343'}
              emissive={sim.p2pConnected ? '#00C2FF' : '#D84343'}
              emissiveIntensity={1.1}
            />
          </mesh>
        </SelectableEquipment>
      )}

      {/* 7. EMS Gateway Controller */}
      {compMap['ems-gateway'] && (
        <SelectableEquipment
          comp={compMap['ems-gateway']}
          isSelected={selectedComponentId === 'ems-gateway'}
          isHovered={hoveredComponentId === 'ems-gateway'}
          highlightSize={[0.56, 0.44, 0.24]}
          onSelectComponent={onSelectComponent}
          onHoverComponent={onHoverComponent}
        >
          <mesh castShadow>
            <boxGeometry args={[0.46, 0.34, 0.14]} />
            <meshStandardMaterial color="#253443" metalness={0.55} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.02, 0.075]}>
            <boxGeometry args={[0.32, 0.08, 0.02]} />
            <meshStandardMaterial
              color={sim.p2pConnected ? '#4B9EFF' : '#64748B'}
              emissive={sim.p2pConnected ? '#4B9EFF' : '#000000'}
              emissiveIntensity={0.95}
            />
          </mesh>
        </SelectableEquipment>
      )}

      {/* 8. Utility Grid Tie & Earth Bus */}
      {compMap['grid-tie'] && (
        <SelectableEquipment
          comp={compMap['grid-tie']}
          isSelected={selectedComponentId === 'grid-tie'}
          isHovered={hoveredComponentId === 'grid-tie'}
          highlightSize={[0.3, 0.4, 0.38]}
          onSelectComponent={onSelectComponent}
          onHoverComponent={onHoverComponent}
        >
          <mesh castShadow>
            <boxGeometry args={[0.2, 0.3, 0.28]} />
            <meshStandardMaterial color="#2C3C4A" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0.11, -0.06, 0]}>
            <boxGeometry args={[0.03, 0.08, 0.2]} />
            <meshStandardMaterial color="#9ACD32" emissive="#9ACD32" emissiveIntensity={0.45} />
          </mesh>
        </SelectableEquipment>
      )}

      {/* House A Floating Engineering Badge */}
      <Html position={[0, 5.2, 0]} center distanceFactor={16} zIndexRange={[10, 0]}>
        <div
          className={`pointer-events-none select-none px-2.5 py-1.5 rounded-md border backdrop-blur-md transition-all min-w-[162px] text-left shadow-lg ${
            sim.selectedHouseId === 'House A'
              ? 'bg-midnightGraphite/95 border-sky-400/85'
              : 'bg-midnightGraphite/85 border-white/15'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold tracking-wider uppercase text-solarAmber">
              HOUSE A • PRODUCER
            </span>
            <span className="font-mono text-[8.5px] text-mutedGrey">SIM</span>
          </div>
          <div className="font-sans text-[10px] text-warmWhite/95 leading-tight">
            Rooftop PV + BESS + Hybrid Inverter
          </div>
          <div className="font-mono text-[9.5px] text-mutedGrey mt-0.5 tabular-nums">
            {derived.aGen.toFixed(1)} kW • SoC {sim.houseA.batteryPct}% • Tx{' '}
            {sim.houseA.exportedKwh.toFixed(1)} kWh
          </div>
        </div>
      </Html>
    </group>
  );
}
