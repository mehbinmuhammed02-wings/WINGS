import { X, ShieldAlert, ArrowRight, Cable, Cpu, Activity } from 'lucide-react';
import { HARDWARE_COMPONENTS, WIRE_COLORS } from '../../data/microgridSimulation';

function getWireLiveReadout(wire, sim, derived) {
  if (!wire) return null;
  switch (wire.typeKey) {
    case 'solarDc':
      return {
        status: sim.solarEnabled ? 'ENERGIZED (DC)' : 'NO SOLAR INPUT',
        metrics: sim.solarEnabled
          ? `${derived.dcBusVoltage.toFixed(1)} V DC • ${derived.dcCurrentA.toFixed(1)} A • ${derived.aGen.toFixed(1)} kW`
          : '0.0 V PV Array Open / Dark',
      };
    case 'batteryDc':
      return {
        status: sim.batteryMode === 'idle' ? 'STANDBY' : sim.batteryMode.toUpperCase(),
        metrics: `48V / 24V Sim Bus • ${sim.houseA.batteryPct}% SoC (${derived.aStoredKwh} kWh)`,
      };
    case 'houseAc':
      return {
        status: 'ACTIVE (AC)',
        metrics: `230 V AC Sim • ${(derived.aSelfUsedKw + derived.aBattDischargeKw + derived.aToBKw + derived.aToCKw).toFixed(1)} kW`,
      };
    case 'p2pTransfer':
      return {
        status: !sim.p2pConnected
          ? 'DISCONNECTED'
          : derived.activeP2pFlowKw > 0
            ? 'SHARING P2P'
            : 'CONNECTED (IDLE)',
        metrics: !sim.p2pConnected
          ? '0.0 kW (Switch Opened)'
          : `${derived.activeP2pFlowKw.toFixed(2)} kW @ ₹${sim.pricePerKwh.toFixed(2)}/kWh • Tx ${sim.houseA.exportedKwh.toFixed(1)} kWh`,
      };
    case 'gridImport':
      if (derived.gridExportKw > 0 && (sim.gridMode === 'export' || derived.gridImportKw === 0)) {
        return {
          status: 'EXPORTING SURPLUS',
          metrics: `${derived.gridExportKw.toFixed(2)} kW Grid Feed-In`,
        };
      }
      return {
        status: derived.gridImportKw > 0 ? 'IMPORTING FALLBACK' : 'STANDBY',
        metrics: `${derived.gridImportKw.toFixed(2)} kW Backup Grid`,
      };
    case 'emsControl':
      return {
        status: sim.p2pConnected ? 'COORDINATING (SIM)' : 'LOCAL BUFFER',
        metrics: sim.p2pConnected
          ? `EMS Linked • ${derived.activeP2pFlowKw.toFixed(2)} kW Scheduled`
          : 'Standalone Inverter Dispatch',
      };
    case 'earthGround':
    default:
      return {
        status: 'BONDED (SAFETY)',
        metrics: '0.0 V Reference Potential',
      };
  }
}

export default function InspectionOverlays({
  selectedComponent,
  selectedWire,
  sim,
  derived,
  onSelectComponentById,
  onClose,
}) {
  if (!selectedComponent && !selectedWire) return null;

  if (selectedComponent) {
    return (
      <div className="absolute top-3 right-3 z-20 w-[calc(100%-1.5rem)] sm:w-[360px] max-h-[calc(100%-1.5rem)] overflow-y-auto rounded-xl border border-softCyan/30 bg-midnightGraphite/95 backdrop-blur-md p-4 shadow-2xl text-warmWhite">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5" style={{ color: selectedComponent.accent }} />
              <span
                className="font-mono text-[10px] uppercase tracking-wider"
                style={{ color: selectedComponent.accent }}
              >
                {selectedComponent.category}
              </span>
            </div>
            <h4 className="font-display text-sm font-semibold text-warmWhite mt-0.5 leading-snug">
              {selectedComponent.name}
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close component inspector"
            className="p-1.5 rounded-lg border border-white/10 bg-deepNavy/70 text-mutedGrey hover:text-warmWhite hover:border-softCyan/40 transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Datasheet Spec Pills */}
        <div className="flex flex-wrap gap-1.5 my-3">
          {selectedComponent.specs.map((spec, idx) => (
            <span
              key={idx}
              className="font-mono text-[10px] px-2 py-0.5 rounded bg-deepNavy/90 border border-white/10 text-softCyan"
            >
              {spec}
            </span>
          ))}
        </div>

        <div className="space-y-2.5 text-xs font-sans text-mutedGrey">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-warmWhite/75">
              Main Function
            </div>
            <p className="text-warmWhite/90 mt-0.5 leading-relaxed">{selectedComponent.mainFunction}</p>
          </div>

          <div className="grid grid-cols-1 gap-2 pt-1">
            <div className="p-2.5 rounded-lg bg-deepNavy/60 border border-white/8">
              <div className="font-mono text-[10px] uppercase tracking-wider text-teal">
                Why Used & Operating Principle
              </div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-warmWhite/85">
                {selectedComponent.whyUsed} {selectedComponent.howItWorks}
              </p>
            </div>

            <div className="p-2.5 rounded-lg bg-deepNavy/60 border border-white/8 space-y-1">
              <div className="font-mono text-[10px] uppercase tracking-wider text-solarAmber">
                Electrical I/O & Protocol
              </div>
              <p className="text-[11px] text-warmWhite/90">
                <span className="text-mutedGrey">Input:</span> {selectedComponent.input}
              </p>
              <p className="text-[11px] text-warmWhite/90">
                <span className="text-mutedGrey">Output:</span> {selectedComponent.output}
              </p>
              <p className="text-[11px] font-mono text-softCyan pt-0.5">
                {selectedComponent.protocol}
              </p>
            </div>
          </div>

          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-warmWhite/75">
              System Connections
            </div>
            <p className="font-mono text-[11px] text-teal mt-0.5">{selectedComponent.connections}</p>
          </div>

          {/* Related Component Quick Navigation */}
          {selectedComponent.relatedIds?.length > 0 && (
            <div className="pt-1">
              <div className="font-mono text-[10px] uppercase tracking-wider text-warmWhite/75 mb-1.5">
                Inspect Connected Hardware
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedComponent.relatedIds.map((rid) => {
                  const target = HARDWARE_COMPONENTS.find((c) => c.id === rid);
                  if (!target) return null;
                  return (
                    <button
                      key={rid}
                      type="button"
                      onClick={() => onSelectComponentById(rid)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slateBlue/50 hover:bg-teal/20 border border-white/10 hover:border-teal/50 text-[10.5px] font-mono text-warmWhite transition"
                    >
                      <span>{target.shortLabel}</span>
                      <ArrowRight className="w-2.5 h-2.5 text-teal" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Safety Note */}
          <div className="mt-2 p-2.5 rounded-lg bg-solarAmber/10 border border-solarAmber/30 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-solarAmber shrink-0 mt-0.5" />
            <p className="text-[11px] text-warmWhite/90 leading-snug">
              <span className="font-mono font-semibold text-solarAmber uppercase">Safety: </span>
              {selectedComponent.safetyNote}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Wire Inspector View
  const wireMeta = WIRE_COLORS[selectedWire.typeKey] || WIRE_COLORS.houseAc;
  const readout = getWireLiveReadout(selectedWire, sim, derived);

  return (
    <div className="absolute top-3 right-3 z-20 w-[calc(100%-1.5rem)] sm:w-[340px] rounded-xl border border-softCyan/30 bg-midnightGraphite/95 backdrop-blur-md p-4 shadow-2xl text-warmWhite">
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <Cable className="w-3.5 h-3.5" style={{ color: wireMeta.color }} />
            <span
              className="font-mono text-[10px] uppercase tracking-wider"
              style={{ color: wireMeta.color }}
            >
              {wireMeta.label}
            </span>
          </div>
          <h4 className="font-heading text-sm font-semibold text-warmWhite mt-0.5">
            {selectedWire.name}
          </h4>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close wire inspector"
          className="p-1.5 rounded-lg border border-white/10 bg-deepNavy/70 text-mutedGrey hover:text-warmWhite transition"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="space-y-3 mt-3 text-xs">
        <div className="p-2.5 rounded-lg bg-deepNavy/75 border border-white/10">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] text-mutedGrey uppercase">Live Status</span>
            <span
              className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded"
              style={{
                color: readout.status === 'DISCONNECTED' ? '#E05252' : wireMeta.color,
                backgroundColor: 'rgba(255,255,255,0.06)',
              }}
            >
              {readout.status}
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[11.5px] text-warmWhite mt-1.5">
            <Activity className="w-3.5 h-3.5 text-teal shrink-0" />
            <span>{readout.metrics}</span>
          </div>
        </div>

        <div className="space-y-1.5 text-[11.5px]">
          <p className="text-mutedGrey">
            <span className="font-mono text-[10px] uppercase text-warmWhite/80">Source: </span>
            <span className="text-warmWhite">{selectedWire.sourceName}</span>
          </p>
          <p className="text-mutedGrey">
            <span className="font-mono text-[10px] uppercase text-warmWhite/80">Destination: </span>
            <span className="text-warmWhite">{selectedWire.destName}</span>
          </p>
          <p className="text-mutedGrey">
            <span className="font-mono text-[10px] uppercase text-warmWhite/80">Flow Direction: </span>
            <span className="text-softCyan">{selectedWire.energyDirection}</span>
          </p>
          <p className="text-mutedGrey">
            <span className="font-mono text-[10px] uppercase text-warmWhite/80">Protocol / Spec: </span>
            <span className="font-mono text-teal">{selectedWire.protocol}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {[selectedWire.sourceId, selectedWire.destId]
            .filter((v, idx, arr) => v && arr.indexOf(v) === idx)
            .map((cid) => {
              const target = HARDWARE_COMPONENTS.find((c) => c.id === cid);
              if (!target) return null;
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => onSelectComponentById(cid)}
                  className="px-2 py-1 rounded bg-slateBlue/50 hover:bg-teal/20 border border-white/10 text-[10.5px] font-mono text-warmWhite transition"
                >
                  Inspect {target.shortLabel}
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );
}
