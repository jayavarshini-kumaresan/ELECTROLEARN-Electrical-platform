import type {
  BreadboardWire,
  CircuitComponentMeasurement,
  CircuitSimulationResult,
  PlacedComponent,
} from '../types/electolearn';

/**
 * Generates canonical internal net IDs for a standard 30-column solderless breadboard.
 * - Top & Bottom rails are powered together like an engineering trainer board:
 *   `top-pos-*` & `bot-pos-*` -> `rail-pos`; `top-neg-*` & `bot-neg-*` -> `rail-neg`.
 * - Top terminal strips: rows `A`..`E`, cols `1`..`30` -> each column shares `strip-top-{col}`.
 * - Bottom terminal strips: rows `F`..`J`, cols `1`..`30` -> each column shares `strip-bot-{col}`.
 */
export function getBreadboardBaseNet(holeId: string): string {
  if (holeId.startsWith('top-pos-') || holeId.startsWith('bot-pos-')) return 'rail-pos';
  if (holeId.startsWith('top-neg-') || holeId.startsWith('bot-neg-')) return 'rail-neg';

  const match = /^([A-J])-(\d{1,2})$/.exec(holeId);
  if (match) {
    const row = match[1];
    const col = match[2];
    if ('ABCDE'.includes(row)) return `strip-top-${col}`;
    return `strip-bot-${col}`;
  }
  return holeId;
}

class UnionFind {
  private parent = new Map<string, string>();

  find(x: string): string {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
      return x;
    }
    const p = this.parent.get(x)!;
    if (p === x) return x;
    const root = this.find(p);
    this.parent.set(x, root);
    return root;
  }

  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) {
      this.parent.set(rb, ra);
    }
  }
}

/**
 * Solves a linear system A * x = b using Gaussian elimination with partial pivoting.
 */
function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-12) return null;
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      if (Math.abs(factor) < 1e-15) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n];
    for (let c = r + 1; c < n; c++) {
      sum -= M[r][c] * x[c];
    }
    x[r] = sum / M[r][r];
  }
  return x;
}

export interface SimulationOptions {
  supplyVoltage: number;
  capacitorVoltages?: Record<string, number>;
  dtSeconds?: number;
}

/**
 * Deterministic educational Modified Nodal Analysis (MNA) circuit solver for the ElectoLearn Virtual Breadboard.
 * Fixes & capabilities:
 * - Powered top & bottom DC rails (+V / GND) + standalone battery cell branch currents
 * - Damped iterative piecewise-linear solver with hysteresis for Diodes (~0.7V), LEDs (~2.0V), and NPN BJTs
 * - Exact KCL branch current estimation for closed slide switches & push buttons
 * - Backward-Euler RC transient integration with accurate closed-loop detection during capacitor discharge
 * - DC & Vibration Motors with RPM proportional to terminal voltage
 * - Potentiometer 3-terminal voltage divider
 */
export function simulateBreadboardCircuit(
  components: PlacedComponent[],
  wires: BreadboardWire[],
  options: SimulationOptions,
): CircuitSimulationResult {
  const uf = new UnionFind();
  const warnings: string[] = [];

  // Pre-seed main power rails (top & bottom connected like a powered breadboard trainer)
  uf.find('rail-pos');
  uf.find('rail-neg');

  // Union jumper wires
  for (const wire of wires) {
    const n1 = getBreadboardBaseNet(wire.fromHole);
    const n2 = getBreadboardBaseNet(wire.toHole);
    uf.union(n1, n2);
  }

  // Union closed switches & push buttons (we compute their exact branch currents afterward via KCL)
  for (const comp of components) {
    if ((comp.type === 'slide-switch' || comp.type === 'push-button') && comp.closed) {
      if (comp.terminals.length >= 2) {
        uf.union(
          getBreadboardBaseNet(comp.terminals[0].holeId),
          getBreadboardBaseNet(comp.terminals[1].holeId),
        );
      }
    }
  }

  // Collect all referenced holes
  const holeToNet: Record<string, string> = {};
  const allHoles = new Set<string>([
    'top-pos-1',
    'top-neg-1',
    'bot-pos-1',
    'bot-neg-1',
  ]);
  for (const w of wires) {
    allHoles.add(w.fromHole);
    allHoles.add(w.toHole);
  }
  for (const c of components) {
    for (const t of c.terminals) {
      allHoles.add(t.holeId);
    }
  }

  const netRoots = new Set<string>();
  for (const hole of allHoles) {
    const root = uf.find(getBreadboardBaseNet(hole));
    holeToNet[hole] = root;
    netRoots.add(root);
  }

  const gndNet = uf.find('rail-neg');
  const posRailNet = uf.find('rail-pos');

  // Detect direct short across supply rail
  const railShorted = gndNet === posRailNet && options.supplyVoltage > 0;
  if (railShorted) {
    warnings.push('Short circuit detected directly between +V and GND rails.');
  }

  // Collect independent voltage sources: bench supply (if > 0 and not identically shorted out of matrix) + batteries
  interface VoltageSource {
    id: string;
    posNet: string;
    negNet: string;
    voltage: number;
    componentId?: string;
  }
  const voltageSources: VoltageSource[] = [];
  if (options.supplyVoltage > 0) {
    voltageSources.push({
      id: 'bench-supply',
      posNet: posRailNet,
      negNet: gndNet,
      voltage: options.supplyVoltage,
    });
  }
  for (const comp of components) {
    if (comp.type === 'battery' && comp.terminals.length >= 2) {
      const pNet = holeToNet[comp.terminals[0].holeId];
      const nNet = holeToNet[comp.terminals[1].holeId];
      if (pNet === nNet && comp.value > 0) {
        warnings.push(`${comp.label} terminals are shorted on the same breadboard net.`);
      } else {
        voltageSources.push({
          id: `bat-${comp.id}`,
          posNet: pNet,
          negNet: nNet,
          voltage: comp.value,
          componentId: comp.id,
        });
      }
    }
  }

  const nonGroundNets = Array.from(netRoots).filter((n) => n !== gndNet);
  const netIndex = new Map<string, number>();
  nonGroundNets.forEach((n, idx) => netIndex.set(n, idx));

  const N = nonGroundNets.length;
  const M = voltageSources.length;
  const dim = N + M;

  // Track nonlinear conduction states explicitly with hysteresis to prevent chattering
  const diodeOnState = new Map<string, boolean>();
  const npnOnState = new Map<string, boolean>();

  let prevVoltages = new Array<number>(N).fill(0);
  let lastSolution: number[] | null = null;
  const dt = Math.max(0.01, options.dtSeconds ?? 0.05);

  const MAX_ITERS = 24;
  for (let iter = 0; iter < MAX_ITERS; iter++) {
    const G: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
    const rhs: number[] = new Array<number>(dim).fill(0);

    // Tiny bleed conductance to prevent singular floating subcircuits
    for (let i = 0; i < N; i++) {
      G[i][i] += 1e-9;
    }

    const addConductance = (n1: string, n2: string, g: number) => {
      if (n1 === n2) return;
      const i1 = netIndex.get(n1);
      const i2 = netIndex.get(n2);
      if (i1 !== undefined) G[i1][i1] += g;
      if (i2 !== undefined) G[i2][i2] += g;
      if (i1 !== undefined && i2 !== undefined) {
        G[i1][i2] -= g;
        G[i2][i1] -= g;
      }
    };

    const addCurrentSource = (fromNet: string, toNet: string, current: number) => {
      if (fromNet === toNet) return;
      const iFrom = netIndex.get(fromNet);
      const iTo = netIndex.get(toNet);
      if (iFrom !== undefined) rhs[iFrom] -= current;
      if (iTo !== undefined) rhs[iTo] += current;
    };

    const getNetV = (net: string): number => {
      if (net === gndNet) return 0;
      const idx = netIndex.get(net);
      return idx !== undefined ? prevVoltages[idx] : 0;
    };

    // Stamp voltage sources
    voltageSources.forEach((vs, sIdx) => {
      const row = N + sIdx;
      const iPos = netIndex.get(vs.posNet);
      const iNeg = netIndex.get(vs.negNet);
      if (iPos !== undefined) {
        G[iPos][row] += 1;
        G[row][iPos] += 1;
      }
      if (iNeg !== undefined) {
        G[iNeg][row] -= 1;
        G[row][iNeg] -= 1;
      }
      // Small series internal resistance (0.05 ohm) keeps matrix nonsingular on direct shorts
      G[row][row] -= 0.05;
      rhs[row] = vs.voltage;
    });

    let stateChanged = false;

    for (const comp of components) {
      if (comp.terminals.length < 2) continue;
      const n0 = holeToNet[comp.terminals[0].holeId];
      const n1 = holeToNet[comp.terminals[1].holeId];

      if (comp.type === 'resistor') {
        const r = Math.max(1, comp.value);
        addConductance(n0, n1, 1 / r);
      } else if (comp.type === 'inductor') {
        addConductance(n0, n1, 1 / 2);
      } else if (comp.type === 'dc-motor') {
        addConductance(n0, n1, 1 / 24);
      } else if (comp.type === 'vibration-motor') {
        addConductance(n0, n1, 1 / 35);
      } else if (comp.type === 'potentiometer' && comp.terminals.length >= 3) {
        const nWiper = holeToNet[comp.terminals[1].holeId];
        const nEnd = holeToNet[comp.terminals[2].holeId];
        const totalR = Math.max(100, comp.value);
        const rawRatio = comp.wiperRatio ?? 0.5;
        const ratio = Math.min(0.98, Math.max(0.02, rawRatio));
        const r1 = totalR * ratio;
        const r2 = totalR * (1 - ratio);
        addConductance(n0, nWiper, 1 / r1);
        addConductance(nWiper, nEnd, 1 / r2);
      } else if (comp.type === 'capacitor') {
        // Backward-Euler companion model: G_eq = C / dt, I_eq = G_eq * V_prev
        const cFarads = Math.max(1e-6, comp.value * 1e-6);
        const gEq = cFarads / dt;
        const vPrev = options.capacitorVoltages?.[comp.id] ?? 0;
        addConductance(n0, n1, gEq);
        addCurrentSource(n1, n0, gEq * vPrev);
      } else if (comp.type === 'diode' || comp.type === 'led') {
        const vf = comp.type === 'led' ? 2.0 : 0.7;
        const rOn = comp.type === 'led' ? 15 : 8;
        const vAnode = getNetV(n0);
        const vCathode = getNetV(n1);
        const vd = vAnode - vCathode;
        const wasOn = diodeOnState.get(comp.id) ?? false;
        const turnOnV = vf - 0.08;
        const holdV = vf - 0.14;
        const isOn = iter === 0 ? false : wasOn ? vd >= holdV : vd >= turnOnV;
        if (isOn !== wasOn) {
          diodeOnState.set(comp.id, isOn);
          stateChanged = true;
        }
        if (isOn) {
          addConductance(n0, n1, 1 / rOn);
          addCurrentSource(n1, n0, vf / rOn);
        } else {
          addConductance(n0, n1, 1e-7);
        }
      } else if (comp.type === 'transistor-npn' && comp.terminals.length >= 3) {
        const nE = holeToNet[comp.terminals[0].holeId];
        const nB = holeToNet[comp.terminals[1].holeId];
        const nC = holeToNet[comp.terminals[2].holeId];
        const vBE = getNetV(nB) - getNetV(nE);
        const wasOn = npnOnState.get(comp.id) ?? false;
        const isOn = iter === 0 ? false : wasOn ? vBE >= 0.58 : vBE >= 0.65;
        if (isOn !== wasOn) {
          npnOnState.set(comp.id, isOn);
          stateChanged = true;
        }
        if (isOn) {
          const rBE = 120;
          addConductance(nB, nE, 1 / rBE);
          addCurrentSource(nE, nB, 0.65 / rBE);
          const iBase = Math.max(0, (vBE - 0.65) / rBE);
          const gCE = Math.min(0.25, Math.max(0.025, iBase * 80));
          addConductance(nC, nE, gCE);
        } else {
          addConductance(nB, nE, 1e-7);
          addConductance(nC, nE, 1e-7);
        }
      }
    }

    const sol = solveLinearSystem(G, rhs);
    if (!sol) break;
    lastSolution = sol;

    const nextV = sol.slice(0, N);
    let maxDiff = 0;
    for (let i = 0; i < N; i++) {
      maxDiff = Math.max(maxDiff, Math.abs(nextV[i] - prevVoltages[i]));
    }

    // Damped update when nonlinear states just switched prevents oscillation near thresholds
    if (stateChanged && iter >= 2 && iter < MAX_ITERS - 2) {
      prevVoltages = nextV.map((v, i) => prevVoltages[i] * 0.45 + v * 0.55);
    } else {
      prevVoltages = nextV;
    }

    if (!stateChanged && maxDiff < 1e-4 && iter >= 2) break;
  }

  // Raw (high-precision) node voltages for accurate branch current calculation
  const rawVoltages: Record<string, number> = { [gndNet]: 0 };
  const nodeVoltages: Record<string, number> = { [gndNet]: 0 };
  nonGroundNets.forEach((net, idx) => {
    const val = lastSolution ? lastSolution[idx] : 0;
    const clean = Number.isFinite(val) ? val : 0;
    rawVoltages[net] = clean;
    nodeVoltages[net] = Number(clean.toFixed(3));
  });

  // Extract branch currents for all independent voltage sources
  const sourceCurrentsMa = new Map<string, number>();
  let benchSupplyCurrentMa = 0;
  let totalBatteryCurrentMa = 0;

  voltageSources.forEach((vs, sIdx) => {
    const rawI = lastSolution && lastSolution.length > N + sIdx ? Math.abs(lastSolution[N + sIdx]) * 1000 : 0;
    const currentMa = Number.isFinite(rawI) ? Number(rawI.toFixed(2)) : 0;
    sourceCurrentsMa.set(vs.id, currentMa);
    if (vs.id === 'bench-supply') {
      benchSupplyCurrentMa = currentMa;
    } else if (vs.componentId) {
      totalBatteryCurrentMa += currentMa;
    }
  });

  // Helper to compute exact component-level measurements
  const componentMeasurements: Record<string, CircuitComponentMeasurement> = {};
  let maxActiveBranchMa = 0;

  for (const comp of components) {
    if (comp.terminals.length < 2) continue;
    const n0 = holeToNet[comp.terminals[0].holeId];
    const n1 = holeToNet[comp.terminals[1].holeId];
    const v0 = rawVoltages[n0] ?? 0;
    const v1 = rawVoltages[n1] ?? 0;
    const vDrop = v0 - v1;

    if (comp.type === 'resistor') {
      const r = Math.max(1, comp.value);
      const currentMa = (vDrop / r) * 1000;
      const powerMw = Math.abs(vDrop * currentMa);
      maxActiveBranchMa = Math.max(maxActiveBranchMa, Math.abs(currentMa));
      componentMeasurements[comp.id] = {
        componentId: comp.id,
        voltageDrop: Number(vDrop.toFixed(2)),
        currentMa: Number(currentMa.toFixed(2)),
        powerMw: Number(powerMw.toFixed(2)),
        stateLabel: Math.abs(currentMa) > 0.05 ? 'Conducting' : 'Idle',
      };
    } else if (comp.type === 'led') {
      const vf = 2.0;
      const isOn = diodeOnState.get(comp.id) ?? false;
      const currentMa = isOn ? Math.max(0, ((vDrop - vf) / 15) * 1000) : 0;
      const isLit = currentMa >= 0.8;
      const overCurrent = currentMa > 35;
      const brightness = Math.min(1, currentMa / 20);
      maxActiveBranchMa = Math.max(maxActiveBranchMa, Math.abs(currentMa));
      if (overCurrent) {
        warnings.push(`${comp.label} current (${currentMa.toFixed(1)} mA) exceeds 35 mA safe limit. Add or increase a series resistor.`);
      }
      componentMeasurements[comp.id] = {
        componentId: comp.id,
        voltageDrop: Number(vDrop.toFixed(2)),
        currentMa: Number(currentMa.toFixed(2)),
        powerMw: Number((Math.max(0, vDrop) * currentMa).toFixed(2)),
        stateLabel: overCurrent ? 'Overcurrent' : isLit ? 'Lit' : vDrop < -0.5 ? 'Reverse Biased' : 'Off',
        isLit,
        brightness,
        overCurrent,
      };
    } else if (comp.type === 'diode') {
      const isOn = diodeOnState.get(comp.id) ?? false;
      const currentMa = isOn ? Math.max(0, ((vDrop - 0.7) / 8) * 1000) : 0;
      maxActiveBranchMa = Math.max(maxActiveBranchMa, Math.abs(currentMa));
      componentMeasurements[comp.id] = {
        componentId: comp.id,
        voltageDrop: Number(vDrop.toFixed(2)),
        currentMa: Number(currentMa.toFixed(2)),
        powerMw: Number((Math.max(0, vDrop) * currentMa).toFixed(2)),
        stateLabel: currentMa > 0.2 ? 'Forward Conducting' : vDrop < -0.2 ? 'Blocking (Reverse)' : 'Below Threshold',
      };
    } else if (comp.type === 'capacitor') {
      const prevCapV = options.capacitorVoltages?.[comp.id] ?? 0;
      const cFarads = Math.max(1e-6, comp.value * 1e-6);
      const gEq = cFarads / dt;
      const currentMa = (vDrop - prevCapV) * gEq * 1000;
      maxActiveBranchMa = Math.max(maxActiveBranchMa, Math.abs(currentMa));
      componentMeasurements[comp.id] = {
        componentId: comp.id,
        voltageDrop: Number(vDrop.toFixed(2)),
        currentMa: Number(currentMa.toFixed(2)),
        powerMw: Number(Math.abs(vDrop * currentMa).toFixed(2)),
        capacitorVoltage: Number(vDrop.toFixed(3)),
        stateLabel:
          Math.abs(currentMa) > 0.15
            ? currentMa > 0
              ? 'Charging'
              : 'Discharging'
            : Math.abs(vDrop) > 0.15
            ? 'Charged'
            : 'Discharged',
      };
    } else if (comp.type === 'inductor') {
      const currentMa = (vDrop / 2) * 1000;
      maxActiveBranchMa = Math.max(maxActiveBranchMa, Math.abs(currentMa));
      componentMeasurements[comp.id] = {
        componentId: comp.id,
        voltageDrop: Number(vDrop.toFixed(2)),
        currentMa: Number(currentMa.toFixed(2)),
        powerMw: Number(Math.abs(vDrop * currentMa).toFixed(2)),
        stateLabel: Math.abs(currentMa) > 1 ? 'Magnetic Field Active' : 'Idle',
      };
    } else if (comp.type === 'dc-motor' || comp.type === 'vibration-motor') {
      const rMotor = comp.type === 'dc-motor' ? 24 : 35;
      const currentMa = (vDrop / rMotor) * 1000;
      const rpm = Math.round(Math.min(6000, Math.abs(vDrop) * 520));
      maxActiveBranchMa = Math.max(maxActiveBranchMa, Math.abs(currentMa));
      componentMeasurements[comp.id] = {
        componentId: comp.id,
        voltageDrop: Number(vDrop.toFixed(2)),
        currentMa: Number(currentMa.toFixed(2)),
        powerMw: Number(Math.abs(vDrop * currentMa).toFixed(2)),
        motorRpm: rpm,
        stateLabel: rpm > 120 ? `Spinning (${rpm} RPM)` : 'Stopped',
      };
    } else if (comp.type === 'transistor-npn' && comp.terminals.length >= 3) {
      const nE = holeToNet[comp.terminals[0].holeId];
      const nB = holeToNet[comp.terminals[1].holeId];
      const nC = holeToNet[comp.terminals[2].holeId];
      const vBE = (rawVoltages[nB] ?? 0) - (rawVoltages[nE] ?? 0);
      const vCE = (rawVoltages[nC] ?? 0) - (rawVoltages[nE] ?? 0);
      const isOn = npnOnState.get(comp.id) ?? false;
      const iBaseMa = isOn ? Math.max(0, ((vBE - 0.65) / 120) * 1000) : 0;
      const gCE = isOn ? Math.min(0.25, Math.max(0.025, (iBaseMa / 1000) * 80)) : 1e-7;
      const iCollectorMa = vCE * gCE * 1000;
      maxActiveBranchMa = Math.max(maxActiveBranchMa, Math.abs(iCollectorMa));
      componentMeasurements[comp.id] = {
        componentId: comp.id,
        voltageDrop: Number(vCE.toFixed(2)),
        currentMa: Number(iCollectorMa.toFixed(2)),
        powerMw: Number(Math.abs(vCE * iCollectorMa).toFixed(2)),
        stateLabel: isOn ? (vCE < 0.45 ? 'Saturation (ON)' : 'Active (ON)') : 'Cut-off (OFF)',
      };
    } else if (comp.type === 'potentiometer' && comp.terminals.length >= 3) {
      const nWiper = holeToNet[comp.terminals[1].holeId];
      const nEnd = holeToNet[comp.terminals[2].holeId];
      const vWiper = rawVoltages[nWiper] ?? 0;
      const vEnd = rawVoltages[nEnd] ?? 0;
      const totalR = Math.max(100, comp.value);
      const ratio = Math.min(0.98, Math.max(0.02, comp.wiperRatio ?? 0.5));
      const iTopMa = ((v0 - vWiper) / (totalR * ratio)) * 1000;
      const iBotMa = ((vWiper - vEnd) / (totalR * (1 - ratio))) * 1000;
      const currentMa = Math.max(Math.abs(iTopMa), Math.abs(iBotMa));
      maxActiveBranchMa = Math.max(maxActiveBranchMa, currentMa);
      componentMeasurements[comp.id] = {
        componentId: comp.id,
        voltageDrop: Number(vWiper.toFixed(2)),
        currentMa: Number(currentMa.toFixed(2)),
        powerMw: Number(Math.abs((v0 - vWiper) * iTopMa + (vWiper - vEnd) * iBotMa).toFixed(2)),
        stateLabel: `Wiper ${vWiper.toFixed(2)} V`,
      };
    } else if (comp.type === 'battery') {
      const batCurrentMa = sourceCurrentsMa.get(`bat-${comp.id}`) ?? 0;
      maxActiveBranchMa = Math.max(maxActiveBranchMa, batCurrentMa);
      componentMeasurements[comp.id] = {
        componentId: comp.id,
        voltageDrop: comp.value,
        currentMa: batCurrentMa,
        powerMw: Number((comp.value * batCurrentMa).toFixed(2)),
        stateLabel: batCurrentMa > 0.1 ? `Supplying (${batCurrentMa.toFixed(1)} mA)` : `${comp.value} V Source`,
      };
    }
  }

  // Compute exact branch currents for closed slide switches & push buttons via KCL on terminal-1's local strip
  const ufNoSwitch = new UnionFind();
  ufNoSwitch.find('rail-pos');
  ufNoSwitch.find('rail-neg');
  for (const w of wires) {
    ufNoSwitch.union(getBreadboardBaseNet(w.fromHole), getBreadboardBaseNet(w.toHole));
  }
  const getPreSwitchNet = (holeId: string) => ufNoSwitch.find(getBreadboardBaseNet(holeId));

  for (const comp of components) {
    if (comp.type !== 'slide-switch' && comp.type !== 'push-button') continue;
    if (comp.terminals.length < 2) continue;

    if (!comp.closed) {
      const n0 = holeToNet[comp.terminals[0].holeId];
      const n1 = holeToNet[comp.terminals[1].holeId];
      const vDrop = (rawVoltages[n0] ?? 0) - (rawVoltages[n1] ?? 0);
      componentMeasurements[comp.id] = {
        componentId: comp.id,
        voltageDrop: Number(vDrop.toFixed(2)),
        currentMa: 0,
        powerMw: 0,
        stateLabel: 'Open (OFF)',
      };
      continue;
    }

    // Sum signed currents leaving the switch's OUT side pre-switch island via other components
    const outIsland = getPreSwitchNet(comp.terminals[1].holeId);
    const inIsland = getPreSwitchNet(comp.terminals[0].holeId);
    let estimatedMa = 0;

    if (outIsland !== inIsland) {
      const sideIsland = outIsland === getPreSwitchNet('top-pos-1') || outIsland === getPreSwitchNet('top-neg-1') ? inIsland : outIsland;
      for (const other of components) {
        if (other.id === comp.id || other.type === 'slide-switch' || other.type === 'push-button') continue;
        const m = componentMeasurements[other.id];
        if (!m) continue;
        const hasT0 = getPreSwitchNet(other.terminals[0].holeId) === sideIsland;
        const hasT1 = other.terminals[1] && getPreSwitchNet(other.terminals[1].holeId) === sideIsland;
        if (hasT0 && !hasT1) estimatedMa += m.currentMa;
        else if (hasT1 && !hasT0) estimatedMa -= m.currentMa;
      }
    }

    const switchMa = Math.abs(estimatedMa);
    componentMeasurements[comp.id] = {
      componentId: comp.id,
      voltageDrop: 0,
      currentMa: Number(switchMa.toFixed(2)),
      powerMw: 0,
      stateLabel: 'Closed (ON)',
    };
  }

  const reportedSupplyMa = benchSupplyCurrentMa > 0.05 ? benchSupplyCurrentMa : Number(totalBatteryCurrentMa.toFixed(2));
  const isShortCircuit = railShorted || reportedSupplyMa > 1500;
  const hasClosedLoop = reportedSupplyMa > 0.05 || maxActiveBranchMa > 0.15;
  const equivalentResistanceOhm =
    options.supplyVoltage > 0 && benchSupplyCurrentMa > 0.01
      ? Number((options.supplyVoltage / (benchSupplyCurrentMa / 1000)).toFixed(1))
      : null;

  return {
    nodeVoltages,
    holeToNet,
    componentMeasurements,
    totalSupplyCurrentMa: reportedSupplyMa,
    equivalentResistanceOhm,
    warnings,
    isShortCircuit,
    hasClosedLoop,
  };
}
