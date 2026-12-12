import { ArrowRight, Layers, Network, ShieldCheck, X, Zap } from 'lucide-react';
import { WIRE_COLORS } from '../../data/microgridSimulation';

function BlueprintNode({ label, sub, accent = '#29C7B7', componentId, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => componentId && onSelect(componentId)}
      className="text-left px-3 py-2 rounded-lg border bg-midnightGraphite/90 hover:bg-slateBlue/40 transition-all group"
      style={{ borderColor: `${accent}55` }}
    >
      <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: accent }}>
        {label}
      </div>
      <div className="font-sans text-[11px] text-warmWhite/90 mt-0.5 group-hover:text-softCyan transition-colors">
        {sub}
      </div>
    </button>
  );
}

export default function HardwareBlueprintView({
  sim,
  derived,
  onSelectComponentById,
  onClose,
}) {
  return (
    <div className="rounded-xl border border-softCyan/25 bg-midnightGraphite/95 p-5 shadow-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-teal">
            <Layers className="w-4 h-4" />
            <span>WINGS Industrial Solar &amp; Microgrid Architecture Blueprint</span>
          </div>
          <p className="text-xs text-mutedGrey mt-0.5">
            Click any industrial solar node below to zoom in and inspect its physical enclosure &amp; connections.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 bg-deepNavy/80 text-xs font-mono text-warmWhite hover:border-softCyan/45 transition"
        >
          <X className="w-3.5 h-3.5" />
          <span>Hide Blueprint</span>
        </button>
      </div>

      {/* Layer 1: Commercial Power Conversion & Distribution */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10.5px] uppercase tracking-wider text-solarAmber flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5" />
            Layer 1 — Physical Solar PV, BESS &amp; AC Distribution Path
          </span>
          <span className="font-mono text-[10px] text-mutedGrey">
            PV {derived.aGen.toFixed(1)} kW • Bus {derived.dcBusVoltage.toFixed(1)}V • BESS {sim.houseA.batteryPct}%
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BlueprintNode
            label="PV Modules"
            sub="Monocrystalline Array"
            accent={WIRE_COLORS.solarDc.color}
            componentId="pv-array"
            onSelect={onSelectComponentById}
          />
          <ArrowRight className="w-3.5 h-3.5 text-red-400 shrink-0" />
          <BlueprintNode
            label="DC Combiner"
            sub="SPD + Isolator Box"
            accent={WIRE_COLORS.solarDc.color}
            componentId="dc-combiner"
            onSelect={onSelectComponentById}
          />
          <ArrowRight className="w-3.5 h-3.5 text-red-400 shrink-0" />
          <BlueprintNode
            label="Hybrid Inverter"
            sub="MPPT + Grid Sync"
            accent={WIRE_COLORS.houseAc.color}
            componentId="hybrid-inverter"
            onSelect={onSelectComponentById}
          />
          <ArrowRight className="w-3.5 h-3.5 text-purple-400 shrink-0" />
          <BlueprintNode
            label="BESS Cabinet"
            sub={`${sim.houseA.batteryPct}% (${derived.aStoredKwh} kWh)`}
            accent={WIRE_COLORS.batteryDc.color}
            componentId="bess-cabinet"
            onSelect={onSelectComponentById}
          />
          <ArrowRight className="w-3.5 h-3.5 text-softCyan shrink-0" />
          <BlueprintNode
            label="AC Dist. Board"
            sub="Switchgear & Loads"
            accent={WIRE_COLORS.houseAc.color}
            componentId="ac-distribution"
            onSelect={onSelectComponentById}
          />
          <ArrowRight className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <BlueprintNode
            label="Smart Meter"
            sub="Bidirectional kWh"
            accent={WIRE_COLORS.p2pTransfer.color}
            componentId="smart-meter"
            onSelect={onSelectComponentById}
          />
        </div>
      </div>

      {/* Layer 2: EMS Coordination & Software Trading Platform */}
      <div className="space-y-2 pt-2 border-t border-white/8">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10.5px] uppercase tracking-wider text-softCyan flex items-center gap-1.5">
            <Network className="w-3.5 h-3.5" />
            Layer 2 — Energy Management System (EMS) &amp; Software Settlement Tier
          </span>
          <span className="font-mono text-[10px] text-emerald-400">
            Simulated Industrial Control Tier
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BlueprintNode
            label="Smart Meter & Inverter"
            sub="Live kW / kWh Registers"
            accent={WIRE_COLORS.houseAc.color}
            componentId="smart-meter"
            onSelect={onSelectComponentById}
          />
          <ArrowRight className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <BlueprintNode
            label="EMS Gateway"
            sub="Dispatch & Trading Ctrl"
            accent={WIRE_COLORS.emsControl.color}
            componentId="ems-gateway"
            onSelect={onSelectComponentById}
          />
          <ArrowRight className="w-3.5 h-3.5 text-teal shrink-0" />
          <div className="px-3 py-2 rounded-lg border border-teal/40 bg-deepNavy/80">
            <div className="font-mono text-[10px] uppercase text-teal">WINGS Express + SQLite</div>
            <div className="font-sans text-[11px] text-warmWhite/90 mt-0.5">
              Market Clearing &amp; Transaction Ledger
            </div>
          </div>
        </div>
      </div>

      {/* Layer 3: P2P Network & Protective Earth Separation */}
      <div className="pt-2 border-t border-white/8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-warmWhite/90">
          <span className="px-2 py-1 rounded bg-sky-500/15 border border-sky-400/40 text-sky-300">
            House A Meter ({derived.aGen.toFixed(1)} kW)
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
          <span className="px-2 py-1 rounded bg-cyan-500/15 border border-cyan-400/40 text-cyan-200">
            Shared AC P2P Network ({sim.p2pConnected ? `${derived.activeP2pFlowKw.toFixed(2)} kW Live` : 'DISCONNECTED'})
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
          <span className="px-2 py-1 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
            House B Buyer &amp; House C Prosumer (₹{sim.pricePerKwh.toFixed(2)}/kWh)
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-solarAmber">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>P2P flows through shared AC network; protective earth stays separate.</span>
        </div>
      </div>
    </div>
  );
}
