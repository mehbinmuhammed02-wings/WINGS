import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clearDemoTransactions, fetchTransactions, recordTransaction } from '../services/api';

const DEFAULT_PRICE_INR = 6.5;
export const MIN_BATTERY_SOC = 15;
export const MAX_BATTERY_SOC = 98;
const MAX_INVERTER_BESS_KW = 3.0;
// 1 real second = 1 simulated minute (dt = 1/60 h) for visible exhibition accumulation
const SIM_HOURS_PER_SEC = 1 / 60;

function formatTimeLabel(date = new Date()) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/**
 * Pure physically conserving microgrid power & availability evaluator.
 * Satisfies: Total Gen + Batt Discharge + Grid Import == Total Load + Batt Charge + Grid Export.
 */
export function computeDerivedMetrics(sim) {
  const dayActive = sim.lightingMode === 'day';

  const aGen = sim.solarEnabled && dayActive ? sim.houseA.solarKw : 0;
  const aLoad = sim.houseA.consumptionKw;

  const bGen = sim.solarEnabled && dayActive ? sim.houseB.solarKw : 0;
  const bLoad = sim.houseB.consumptionKw;

  const cGen = sim.houseCSolarEnabled && sim.solarEnabled && dayActive ? sim.houseC.solarKw : 0;
  const cLoad = sim.houseC.consumptionKw;

  // 1. Self-consumption first at each residence
  const aSelfUsedKw = Math.min(aGen, aLoad);
  const aRawSurplusKw = Math.max(aGen - aLoad, 0);
  const aSelfDeficitKw = Math.max(aLoad - aGen, 0);

  const bSelfDeficitKw = Math.max(bLoad - bGen, 0);

  const cSelfUsedKw = Math.min(cGen, cLoad);
  const cRawSurplusKw = Math.max(cGen - cLoad, 0);
  const cSelfDeficitKw = Math.max(cLoad - cGen, 0);

  // 2. House A BESS power dispatch (conserving kW bounds & SoC limits)
  let aBattChargeKw = 0;
  let aBattDischargeKw = 0;

  if (sim.batteryMode === 'charge' && sim.houseA.batteryPct < MAX_BATTERY_SOC && aRawSurplusKw > 0) {
    // When P2P demo is exporting actively, prioritize peer demand first while trickle-charging surplus
    const reserveForP2p = sim.p2pConnected && sim.demoRunning && sim.gridMode !== 'import'
      ? Math.min(aRawSurplusKw, bSelfDeficitKw + cSelfDeficitKw)
      : 0;
    const leftoverForCharge = Math.max(aRawSurplusKw - reserveForP2p, 0);
    aBattChargeKw = Number(
      Math.min(MAX_INVERTER_BESS_KW, leftoverForCharge > 0 ? leftoverForCharge : Math.min(aRawSurplusKw, 0.7)).toFixed(2)
    );
  } else if (sim.batteryMode === 'discharge' && sim.houseA.batteryPct > MIN_BATTERY_SOC) {
    const potentialDemand =
      aSelfDeficitKw +
      (sim.p2pConnected && sim.demoRunning && sim.gridMode !== 'import'
        ? Math.min(bSelfDeficitKw + cSelfDeficitKw, 2.4)
        : 0);
    aBattDischargeKw = Number(Math.min(MAX_INVERTER_BESS_KW, potentialDemand).toFixed(2));
  }

  // Remaining surplus or unmet load at House A after its BESS stage
  const aDischargeForSelfKw = Math.min(aSelfDeficitKw, aBattDischargeKw);
  const aUnmetKw = Math.max(aSelfDeficitKw - aDischargeForSelfKw, 0);
  const aDischargeForExportKw = Math.max(aBattDischargeKw - aDischargeForSelfKw, 0);
  const aExportCapableKw = Math.max(aRawSurplusKw - aBattChargeKw, 0) + aDischargeForExportKw;

  // 3. Peer-to-peer routing across connected residential meters (0% idealized short-bus loss)
  const p2pFlowAllowed = sim.p2pConnected && sim.demoRunning && sim.gridMode !== 'import';
  const aToBKw = p2pFlowAllowed ? Number(Math.min(aExportCapableKw, bSelfDeficitKw).toFixed(2)) : 0;
  const aRemainingKw = Math.max(aExportCapableKw - aToBKw, 0);
  const aToCKw = p2pFlowAllowed ? Number(Math.min(aRemainingKw, cSelfDeficitKw).toFixed(2)) : 0;
  const cToBKw = p2pFlowAllowed
    ? Number(Math.min(cRawSurplusKw, Math.max(bSelfDeficitKw - aToBKw, 0)).toFixed(2))
    : 0;

  const activeP2pFlowKw = Number((aToBKw + aToCKw + cToBKw).toFixed(2));

  // 4. Residual grid balancing across ALL 3 residences (A + B + C)
  const gridImportKw = Number(
    (
      aUnmetKw +
      Math.max(bSelfDeficitKw - aToBKw - cToBKw, 0) +
      Math.max(cSelfDeficitKw - aToCKw, 0)
    ).toFixed(2)
  );

  const unusedSurplusKw =
    Math.max(aExportCapableKw - aToBKw - aToCKw, 0) + Math.max(cRawSurplusKw - cToBKw, 0);
  const gridExportKw = Number(unusedSurplusKw.toFixed(2));

  const aStoredKwh = Number(((sim.houseA.batteryPct / 100) * sim.houseA.batteryCapacityKwh).toFixed(2));
  const cStoredKwh = Number(((sim.houseC.batteryPct / 100) * sim.houseC.batteryCapacityKwh).toFixed(2));

  // Available kWh deliverable from each potential seller (pure energy units, never mixed with raw kW)
  const aReserveAboveMinKwh = Math.max(
    ((sim.houseA.batteryPct - MIN_BATTERY_SOC) / 100) * sim.houseA.batteryCapacityKwh,
    0
  );
  const cReserveAboveMinKwh = Math.max(
    ((sim.houseC.batteryPct - MIN_BATTERY_SOC) / 100) * sim.houseC.batteryCapacityKwh,
    0
  );

  // Instant surplus sustained over a 1h community window + buffer energy above minimum SoC floor
  const aDeliverableKwh = Number((Math.max(aRawSurplusKw - aBattChargeKw, 0) + aReserveAboveMinKwh).toFixed(2));
  const cDeliverableKwh = Number((cRawSurplusKw + cReserveAboveMinKwh).toFixed(2));

  const dcBusVoltage = sim.solarEnabled && dayActive ? 48.0 : sim.houseA.batteryPct > MIN_BATTERY_SOC ? 47.2 : 45.8;
  const dcCurrentA =
    aGen > 0
      ? Number(((aGen * 1000) / dcBusVoltage).toFixed(1))
      : aBattDischargeKw > 0
        ? Number(((aBattDischargeKw * 1000) / dcBusVoltage).toFixed(1))
        : 0.0;

  return {
    aGen,
    aLoad,
    aSelfUsedKw: Number(aSelfUsedKw.toFixed(2)),
    aExcessKw: Number(aExportCapableKw.toFixed(2)),
    aStoredKwh,
    cStoredKwh,
    aBattChargeKw,
    aBattDischargeKw,
    aDeliverableKwh,
    cDeliverableKwh,
    bGen,
    bLoad,
    bDeficitKw: Number(bSelfDeficitKw.toFixed(2)),
    cGen,
    cLoad,
    cSelfUsedKw: Number(cSelfUsedKw.toFixed(2)),
    cNetKw: Number((cGen - cLoad).toFixed(2)),
    aToBKw,
    aToCKw,
    cToBKw,
    activeP2pFlowKw,
    gridImportKw,
    gridExportKw,
    distributionLossPct: 0,
    dcBusVoltage,
    dcCurrentA,
  };
}

export function getSellerMaxDeliverableKwh(seller, simState, derivedState) {
  const d = derivedState || computeDerivedMetrics(simState);
  if (seller === 'House A') return d.aDeliverableKwh;
  if (seller === 'House C') return d.cDeliverableKwh;
  return 0;
}

function createInitialHistory(sim) {
  const d = computeDerivedMetrics(sim);
  const totalSolar = Number((d.aGen + d.cGen).toFixed(1));
  const totalLoad = Number((d.aLoad + d.bLoad + d.cLoad).toFixed(1));
  const now = Date.now();
  return Array.from({ length: 6 }, (_, i) => {
    const label = i === 5 ? 'LIVE' : formatTimeLabel(new Date(now - (5 - i) * 5000)).slice(0, 5);
    return {
      label,
      solarKw: totalSolar,
      loadKw: totalLoad,
      houseABattPct: Number(sim.houseA.batteryPct.toFixed(1)),
      houseCBattPct: Number(sim.houseC.batteryPct.toFixed(1)),
      p2pFlowKw: d.activeP2pFlowKw,
      gridImportKw: d.gridImportKw,
    };
  });
}

function buildInitialState() {
  return {
    demoRunning: false,
    lightingMode: 'day',
    solarEnabled: true,
    houseCSolarEnabled: true,
    batteryMode: 'charge',
    gridMode: 'auto',
    p2pConnected: true,
    selectedHouseId: 'House A',
    pricePerKwh: DEFAULT_PRICE_INR,
    requestedKwh: 2.0,
    houseA: {
      id: 'House A',
      role: 'Solar Producer',
      solarKw: 5.2,
      consumptionKw: 2.1,
      batteryPct: 84,
      batteryCapacityKwh: 13.5,
      importedKwh: 0.0,
      exportedKwh: 0.0,
    },
    houseB: {
      id: 'House B',
      role: 'Energy Consumer',
      solarKw: 0.0,
      consumptionKw: 3.4,
      batteryPct: 38,
      batteryCapacityKwh: 10.0,
      importedKwh: 0.0,
      exportedKwh: 0.0,
    },
    houseC: {
      id: 'House C',
      role: 'Prosumer',
      solarKw: 3.6,
      consumptionKw: 2.6,
      batteryPct: 72,
      batteryCapacityKwh: 10.0,
      importedKwh: 0.0,
      exportedKwh: 0.0,
    },
    lastTradeBanner: null,
  };
}

export function useMicrogridSimulation(healthState) {
  const [sim, setSim] = useState(buildInitialState);
  const [dbTransactions, setDbTransactions] = useState([]);
  const [sessionTransactions, setSessionTransactions] = useState([]);
  const [chartHistory, setChartHistory] = useState(() => createInitialHistory(buildInitialState()));
  const [isRecording, setIsRecording] = useState(false);

  // Refs eliminate stale closures & enforce synchronous duplicate-click locking
  const simRef = useRef(sim);
  simRef.current = sim;
  const isRecordingRef = useRef(false);

  const loadPersistedTransactions = useCallback(async () => {
    try {
      const res = await fetchTransactions(30);
      if (Array.isArray(res.transactions)) {
        setDbTransactions(res.transactions);
      }
    } catch {
      // Backend unreachable; continue cleanly with local session transactions
    }
  }, []);

  useEffect(() => {
    loadPersistedTransactions();
  }, [healthState.connected, loadPersistedTransactions]);

  const derived = useMemo(() => computeDerivedMetrics(sim), [sim]);

  const pushHistorySample = useCallback((nextSim) => {
    const d = computeDerivedMetrics(nextSim);
    const point = {
      label: formatTimeLabel().slice(0, 8),
      solarKw: Number((d.aGen + d.cGen).toFixed(1)),
      loadKw: Number((d.aLoad + d.bLoad + d.cLoad).toFixed(1)),
      houseABattPct: Number(nextSim.houseA.batteryPct.toFixed(1)),
      houseCBattPct: Number(nextSim.houseC.batteryPct.toFixed(1)),
      p2pFlowKw: d.activeP2pFlowKw,
      gridImportKw: d.gridImportKw,
    };
    setChartHistory((prev) => {
      const updated = prev.slice(-5).map((item, idx) =>
        idx === 4 && item.label === 'LIVE' ? { ...item, label: point.label } : item
      );
      return [...updated, { ...point, label: 'LIVE' }];
    });
  }, []);

  // Continuous conservative 1s time-step tick when simulation is running (1s = 1m simulated)
  useEffect(() => {
    if (!sim.demoRunning) return undefined;

    const timer = setInterval(() => {
      setSim((prev) => {
        const d = computeDerivedMetrics(prev);
        const capA = prev.houseA.batteryCapacityKwh;
        const currKwhA = (prev.houseA.batteryPct / 100) * capA;
        const netDeltaKwhA = (d.aBattChargeKw - d.aBattDischargeKw) * SIM_HOURS_PER_SEC;
        const clampedKwhA = Math.min(
          (MAX_BATTERY_SOC / 100) * capA,
          Math.max((MIN_BATTERY_SOC / 100) * capA, currKwhA + netDeltaKwhA)
        );
        const nextPctA = Number(((clampedKwhA / capA) * 100).toFixed(2));

        // House C buffer trickle if prosumer solar generates a net surplus
        const capC = prev.houseC.batteryCapacityKwh;
        const currKwhC = (prev.houseC.batteryPct / 100) * capC;
        const cSurplusAfterP2p = Math.max(d.cNetKw - d.cToBKw, 0);
        const netDeltaKwhC =
          (cSurplusAfterP2p > 0 ? Math.min(cSurplusAfterP2p, 0.8) : 0) * SIM_HOURS_PER_SEC;
        const nextPctC = Number(
          (
            (Math.min((MAX_BATTERY_SOC / 100) * capC, currKwhC + netDeltaKwhC) / capC) *
            100
          ).toFixed(2)
        );

        const nextState = {
          ...prev,
          houseA: { ...prev.houseA, batteryPct: nextPctA },
          houseC: { ...prev.houseC, batteryPct: nextPctC },
        };
        simRef.current = nextState;
        return nextState;
      });
      pushHistorySample(simRef.current);
    }, 1000);

    return () => clearInterval(timer);
  }, [sim.demoRunning, pushHistorySample]);

  const executeTrade = useCallback(
    async ({ seller = 'House A', buyer = 'House B', kwh = 2.0, pricePerKwh }) => {
      if (isRecordingRef.current) {
        return { ok: false, reason: 'Transaction already recording — please wait.' };
      }

      const currentSim = simRef.current;
      const requested = Number(kwh);
      const effectiveRate = Number(
        pricePerKwh !== undefined ? pricePerKwh : currentSim.pricePerKwh
      );

      if (!Number.isFinite(requested) || requested <= 0) {
        return { ok: false, reason: 'Energy quantity must be greater than 0 kWh.' };
      }
      if (seller === buyer) {
        return { ok: false, reason: 'Seller and buyer houses must be distinct.' };
      }
      if (!currentSim.p2pConnected) {
        const msg = 'P2P Link Disconnected — Reconnect P2P Bus to settle local trades.';
        setSim((prev) => ({ ...prev, lastTradeBanner: msg }));
        return { ok: false, reason: msg };
      }

      const sellerKey = seller === 'House C' ? 'houseC' : 'houseA';
      const buyerKey =
        buyer === 'House C' ? 'houseC' : buyer === 'House A' ? 'houseA' : 'houseB';

      const currentDerived = computeDerivedMetrics(currentSim);
      const maxDeliverableKwh = getSellerMaxDeliverableKwh(seller, currentSim, currentDerived);

      if (requested > maxDeliverableKwh) {
        const msg = `${seller} has only ${maxDeliverableKwh.toFixed(2)} kWh available (need ${requested.toFixed(2)} kWh).`;
        setSim((prev) => ({ ...prev, lastTradeBanner: msg }));
        return { ok: false, reason: msg };
      }

      isRecordingRef.current = true;
      setIsRecording(true);

      try {
        const totalPayment = Number((requested * effectiveRate).toFixed(2));
        let savedRecord = {
          id: `LOCAL-${Date.now()}`,
          seller_house: seller,
          buyer_house: buyer,
          energy_kwh: Number(requested.toFixed(2)),
          price_per_kwh: Number(effectiveRate.toFixed(2)),
          total_cost: totalPayment,
          status: 'LOCAL_SIM',
          localOnly: true,
          created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
        };
        let persisted = false;
        let backendWarning = null;

        try {
          const res = await recordTransaction({
            seller_house: seller,
            buyer_house: buyer,
            energy_kwh: requested,
            price_per_kwh: effectiveRate,
            status: 'COMPLETED',
          });
          if (res?.transaction) {
            savedRecord = { ...res.transaction, localOnly: false };
            persisted = true;
          }
        } catch (err) {
          backendWarning = err?.message || 'Backend offline';
        }

        if (persisted) {
          setDbTransactions((prev) => [savedRecord, ...prev.slice(0, 29)]);
        }
        setSessionTransactions((prev) => [savedRecord, ...prev]);

        // Conservative kWh-to-SoC physics: live instant surplus covers direct transfer first;
        // any shortfall above instant surplus draws exact kWh from seller LFP reserve.
        setSim((prev) => {
          const d = computeDerivedMetrics(prev);
          const sellerInstantSurplusKwh =
            sellerKey === 'houseA'
              ? Math.max(d.aGen - d.aLoad - d.aBattChargeKw, 0)
              : Math.max(d.cNetKw, 0);
          const batteryDrawKwh = Math.max(requested - sellerInstantSurplusKwh, 0);

          const sellerCap = prev[sellerKey].batteryCapacityKwh;
          const buyerCap = prev[buyerKey].batteryCapacityKwh;
          const nextSellerPct = Number(
            Math.max(
              MIN_BATTERY_SOC,
              prev[sellerKey].batteryPct - (batteryDrawKwh / sellerCap) * 100
            ).toFixed(1)
          );

          // Buyer buffers net received kWh above immediate load deficit up to MAX_BATTERY_SOC
          const nextBuyerPct = Number(
            Math.min(
              MAX_BATTERY_SOC,
              prev[buyerKey].batteryPct + ((requested * 0.5) / buyerCap) * 100
            ).toFixed(1)
          );

          const nextSim = {
            ...prev,
            demoRunning: true,
            [sellerKey]: {
              ...prev[sellerKey],
              exportedKwh: Number((prev[sellerKey].exportedKwh + requested).toFixed(2)),
              batteryPct: nextSellerPct,
            },
            [buyerKey]: {
              ...prev[buyerKey],
              importedKwh: Number((prev[buyerKey].importedKwh + requested).toFixed(2)),
              batteryPct: nextBuyerPct,
            },
            lastTradeBanner: persisted
              ? `P2P Trade Recorded (#${savedRecord.id}): ${seller} → ${buyer} • ${requested.toFixed(2)} kWh @ ₹${effectiveRate.toFixed(2)}/kWh = ₹${totalPayment.toFixed(2)}`
              : `Simulated Trade (${backendWarning}): ${seller} → ${buyer} • ${requested.toFixed(2)} kWh (Local Only)`,
          };
          simRef.current = nextSim;
          return nextSim;
        });

        pushHistorySample(simRef.current);
        return { ok: true, persisted, warning: backendWarning, record: savedRecord };
      } finally {
        isRecordingRef.current = false;
        setIsRecording(false);
      }
    },
    [pushHistorySample]
  );

  const startDemoSequence = useCallback(async () => {
    if (isRecordingRef.current) return { ok: false, reason: 'Demo trade recording in progress' };

    const activeState = {
      ...simRef.current,
      demoRunning: true,
      lightingMode: 'day',
      solarEnabled: true,
      p2pConnected: true,
    };
    simRef.current = activeState;
    setSim(activeState);
    pushHistorySample(activeState);

    return executeTrade({
      seller: 'House A',
      buyer: 'House B',
      kwh: 2.0,
      pricePerKwh: activeState.pricePerKwh || DEFAULT_PRICE_INR,
    });
  }, [executeTrade, pushHistorySample]);

  const clearPersistedLedger = useCallback(async () => {
    const res = await clearDemoTransactions();
    setDbTransactions([]);
    setSessionTransactions([]);
    setSim((prev) => {
      const next = {
        ...prev,
        houseA: { ...prev.houseA, importedKwh: 0, exportedKwh: 0 },
        houseB: { ...prev.houseB, importedKwh: 0, exportedKwh: 0 },
        houseC: { ...prev.houseC, importedKwh: 0, exportedKwh: 0 },
        lastTradeBanner: `Demo ledger cleared (${res.deletedCount || 0} SQLite records removed).`,
      };
      simRef.current = next;
      return next;
    });
    return res;
  }, []);

  const actions = useMemo(
    () => ({
      startDemo: startDemoSequence,
      togglePlayPause: () =>
        setSim((prev) => {
          const next = { ...prev, demoRunning: !prev.demoRunning };
          simRef.current = next;
          pushHistorySample(next);
          return next;
        }),
      resetSimulation: () => {
        const fresh = buildInitialState();
        simRef.current = fresh;
        setSim(fresh);
        setSessionTransactions([]);
        setChartHistory(createInitialHistory(fresh));
      },
      toggleSolar: () =>
        setSim((prev) => {
          const next = {
            ...prev,
            solarEnabled: !prev.solarEnabled,
            lastTradeBanner: !prev.solarEnabled
              ? 'Solar PV Generation Enabled (5.2 kW A / 3.6 kW C)'
              : 'Solar PV Toggled OFF (0.0 kW — Battery & Utility Grid Supplying Loads)',
          };
          simRef.current = next;
          pushHistorySample(next);
          return next;
        }),
      toggleHouseCSolar: () =>
        setSim((prev) => {
          const next = {
            ...prev,
            houseCSolarEnabled: !prev.houseCSolarEnabled,
            lastTradeBanner: !prev.houseCSolarEnabled
              ? 'House C Prosumer Solar Enabled (3.6 kW)'
              : 'House C Prosumer Solar OFF (Importing Domestic Load)',
          };
          simRef.current = next;
          pushHistorySample(next);
          return next;
        }),
      cycleBatteryMode: () =>
        setSim((prev) => {
          const nextMode =
            prev.batteryMode === 'charge'
              ? 'discharge'
              : prev.batteryMode === 'discharge'
                ? 'idle'
                : 'charge';
          const next = { ...prev, batteryMode: nextMode };
          simRef.current = next;
          pushHistorySample(next);
          return next;
        }),
      cycleGridMode: () =>
        setSim((prev) => {
          const nextMode =
            prev.gridMode === 'auto' ? 'import' : prev.gridMode === 'import' ? 'export' : 'auto';
          const next = { ...prev, gridMode: nextMode };
          simRef.current = next;
          pushHistorySample(next);
          return next;
        }),
      toggleP2pConnection: () =>
        setSim((prev) => {
          const next = {
            ...prev,
            p2pConnected: !prev.p2pConnected,
            lastTradeBanner: !prev.p2pConnected
              ? 'P2P Microgrid Bus Reconnected'
              : 'P2P Connection Disconnected — Utility Grid Fallback Active',
          };
          simRef.current = next;
          pushHistorySample(next);
          return next;
        }),
      toggleLightingMode: () =>
        setSim((prev) => {
          const nextLight = prev.lightingMode === 'day' ? 'evening' : 'day';
          const next = {
            ...prev,
            lightingMode: nextLight,
            lastTradeBanner:
              nextLight === 'evening'
                ? 'Evening Mode Active — PV Drops to 0.0 kW (Battery & Utility Grid Supply)'
                : 'Daylight Irradiance Restored — Rooftop Solar Active',
          };
          simRef.current = next;
          pushHistorySample(next);
          return next;
        }),
      selectHouse: (houseId) => setSim((prev) => ({ ...prev, selectedHouseId: houseId })),
      setRequestedKwh: (kwh) => setSim((prev) => ({ ...prev, requestedKwh: Number(kwh) })),
      setPricePerKwh: (price) => setSim((prev) => ({ ...prev, pricePerKwh: Number(price) })),
      executeTrade,
      clearPersistedLedger,
      refreshLedger: loadPersistedTransactions,
      clearBanner: () => setSim((prev) => ({ ...prev, lastTradeBanner: null })),
    }),
    [executeTrade, startDemoSequence, pushHistorySample, clearPersistedLedger, loadPersistedTransactions]
  );

  // Merge DB records + unpersisted local fallback session records cleanly without duplicates
  const transactions = useMemo(() => {
    const dbIds = new Set(dbTransactions.map((r) => String(r.id)));
    const localOnly = sessionTransactions.filter((r) => r.localOnly && !dbIds.has(String(r.id)));
    return [...localOnly, ...dbTransactions].slice(0, 30);
  }, [dbTransactions, sessionTransactions]);

  const houseRows = useMemo(
    () => [
      {
        id: 'House A',
        role: 'Solar Producer',
        solarKw: derived.aGen,
        consumptionKw: derived.aLoad,
        batteryPct: Math.round(sim.houseA.batteryPct),
        excessKw: derived.aExcessKw,
        importedKwh: sim.houseA.importedKwh,
        exportedKwh: sim.houseA.exportedKwh,
        status:
          derived.aToBKw + derived.aToCKw > 0
            ? 'EXPORTING P2P'
            : derived.aBattChargeKw > 0
              ? 'CHARGING LFP'
              : derived.aBattDischargeKw > 0
                ? 'DISCHARGING BESS'
                : derived.aGen > 0
                  ? 'GRID EXPORT'
                  : 'GRID FALLBACK',
      },
      {
        id: 'House B',
        role: 'Energy Consumer',
        solarKw: derived.bGen,
        consumptionKw: derived.bLoad,
        batteryPct: Math.round(sim.houseB.batteryPct),
        excessKw: 0.0,
        importedKwh: sim.houseB.importedKwh,
        exportedKwh: sim.houseB.exportedKwh,
        status:
          derived.aToBKw + derived.cToBKw > 0
            ? derived.aToBKw + derived.cToBKw >= derived.bDeficitKw
              ? '100% P2P SUPPLIED'
              : 'HYBRID P2P + GRID'
            : 'GRID IMPORT',
      },
      {
        id: 'House C',
        role: 'Prosumer',
        solarKw: derived.cGen,
        consumptionKw: derived.cLoad,
        batteryPct: Math.round(sim.houseC.batteryPct),
        excessKw: Math.max(derived.cNetKw, 0),
        importedKwh: sim.houseC.importedKwh,
        exportedKwh: sim.houseC.exportedKwh,
        status:
          derived.cToBKw > 0
            ? 'EXPORTING P2P'
            : derived.cNetKw > 0
              ? 'PROSUMER SURPLUS'
              : derived.aToCKw > 0
                ? 'IMPORTING P2P'
                : 'PROSUMER BUY',
      },
    ],
    [derived, sim]
  );

  const hardwareReadings = useMemo(
    () => [
      {
        id: 'PV-ARR-52',
        name: 'Rooftop PV Solar Array',
        type: 'Monocrystalline DC Yield',
        reading: `${derived.aGen.toFixed(1)}`,
        unit: 'kW DC',
        status: derived.aGen > 0 ? 'GENERATING' : sim.lightingMode === 'evening' ? 'NIGHT / DUSK' : 'STANDBY',
      },
      {
        id: 'DC-COMB-65',
        name: 'DC Combiner & Protection',
        type: 'Protected DC String Bus',
        reading: `${derived.dcBusVoltage.toFixed(1)} V / ${derived.dcCurrentA.toFixed(1)} A`,
        unit: 'IP65 SPD',
        status: derived.aGen > 0 ? 'CLOSED / ACTIVE' : 'STANDBY',
      },
      {
        id: 'BESS-LFP-135',
        name: 'Modular BESS Cabinet',
        type: 'LFP State of Charge',
        reading: `${Math.round(sim.houseA.batteryPct)}% (${derived.aStoredKwh})`,
        unit: 'kWh',
        status:
          derived.aBattChargeKw > 0
            ? `CHARGING (${derived.aBattChargeKw.toFixed(1)} kW)`
            : derived.aBattDischargeKw > 0
              ? `DISCHARGING (${derived.aBattDischargeKw.toFixed(1)} kW)`
              : sim.houseA.batteryPct >= MAX_BATTERY_SOC
                ? 'FULL (98%)'
                : 'IDLE',
      },
      {
        id: 'INV-HYB-06',
        name: 'Grid-Connected Hybrid Inverter',
        type: 'Synchronized AC Output',
        reading: `${(derived.aSelfUsedKw + derived.aBattDischargeKw + derived.aToBKw + derived.aToCKw).toFixed(1)}`,
        unit: 'kW AC',
        status: 'SYNCED',
      },
      {
        id: 'SM-P2P-HA',
        name: 'Bidirectional Smart Meter',
        type: 'Session Net Export',
        reading: `${sim.houseA.exportedKwh.toFixed(2)}`,
        unit: 'kWh',
        status: sim.p2pConnected ? 'P2P LINKED' : 'DISCONNECTED',
      },
      {
        id: 'EMS-GW-01',
        name: 'EMS Gateway Controller',
        type: 'Software Coordination',
        reading: sim.p2pConnected ? `ACTIVE (₹${sim.pricePerKwh.toFixed(2)}/kWh)` : 'LOCAL ONLY',
        unit: 'SIMULATED',
        status: sim.demoRunning ? 'TRADING' : 'READY',
      },
    ],
    [derived, sim]
  );

  return {
    sim,
    derived,
    houseRows,
    hardwareReadings,
    transactions,
    sessionTransactions,
    chartHistory,
    isRecording,
    actions,
  };
}
