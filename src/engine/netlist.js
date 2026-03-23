import componentsData from '@/data/components.json';

function findComponentDef(type) {
  for (const cat of componentsData.categories) {
    for (const comp of cat.components) {
      if (comp.type === type) return comp;
    }
  }
  return null;
}

class UnionFind {
  constructor() {
    this.parent = {};
    this.rank = {};
  }

  find(x) {
    if (!(x in this.parent)) {
      this.parent[x] = x;
      this.rank[x] = 0;
    }
    if (this.parent[x] !== x) {
      this.parent[x] = this.find(this.parent[x]);
    }
    return this.parent[x];
  }

  union(x, y) {
    const xr = this.find(x);
    const yr = this.find(y);
    if (xr === yr) return;
    if (this.rank[xr] < this.rank[yr]) {
      this.parent[xr] = yr;
    } else if (this.rank[xr] > this.rank[yr]) {
      this.parent[yr] = xr;
    } else {
      this.parent[yr] = xr;
      this.rank[xr]++;
    }
  }
}

function getPinWorldPos(comp, pinIndex) {
  const pin = comp.pins[pinIndex];
  if (!pin) return null;
  const rad = (comp.rotation || 0) * Math.PI / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: comp.x + pin.x * cos - pin.y * sin,
    y: comp.y + pin.x * sin + pin.y * cos,
  };
}

function dist(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

export function generateNetlist(schematic, simMode, simParams) {
  const { components, wires } = schematic;

  if (components.length === 0) {
    return { netlist: '', error: 'No components on the canvas.' };
  }

  const uf = new UnionFind();
  const pinKeys = [];
  const pinToCompPin = {};

  components.forEach((comp) => {
    comp.pins.forEach((pin, pinIdx) => {
      const key = `${comp.id}_${pinIdx}`;
      uf.find(key);
      pinKeys.push(key);
      pinToCompPin[key] = { compId: comp.id, pinIdx, comp, pin };
    });
  });

  wires.forEach((wire) => {
    if (!wire.points || wire.points.length < 2) return;
    const wireEndA = wire.points[0];
    const wireEndB = wire.points[wire.points.length - 1];
    const snapDist = 15;

    const connectedKeys = [];
    pinKeys.forEach((key) => {
      const { comp, pinIdx } = pinToCompPin[key];
      const worldPos = getPinWorldPos(comp, pinIdx);
      if (worldPos) {
        if (dist(worldPos, wireEndA) < snapDist || dist(worldPos, wireEndB) < snapDist) {
          connectedKeys.push(key);
        }
        wire.points.forEach((wp) => {
          if (dist(worldPos, wp) < snapDist) {
            connectedKeys.push(key);
          }
        });
      }
    });

    for (let i = 0; i < connectedKeys.length; i++) {
      for (let j = i + 1; j < connectedKeys.length; j++) {
        uf.union(connectedKeys[i], connectedKeys[j]);
      }
    }
  });

  const groundComps = components.filter(c => c.type === 'ground');
  let groundRoot = null;
  groundComps.forEach(gc => {
    const key = `${gc.id}_0`;
    groundRoot = uf.find(key);
  });

  const rootToNode = {};
  let nodeCounter = 1;
  pinKeys.forEach((key) => {
    const root = uf.find(key);
    if (groundRoot && root === groundRoot) {
      rootToNode[root] = '0';
    } else if (!(root in rootToNode)) {
      rootToNode[root] = String(nodeCounter++);
    }
  });

  const compPinToNode = {};
  pinKeys.forEach((key) => {
    const root = uf.find(key);
    const { compId, pinIdx } = pinToCompPin[key];
    if (!compPinToNode[compId]) compPinToNode[compId] = {};
    compPinToNode[compId][pinIdx] = rootToNode[root];
  });

  let hasGround = components.some(c => c.type === 'ground');
  if (!hasGround) {
    return { netlist: '', error: 'No ground node found. Add a Ground component to your circuit.' };
  }

  const lines = [];
  const title = 'CircuitLab Simulation';
  lines.push(`* ${title}`);
  lines.push('');

  const usedModels = new Set();
  const modelLines = [];
  const subLines = [];

  components.forEach((comp) => {
    const nodes = compPinToNode[comp.id] || {};
    const def = comp.def || findComponentDef(comp.type);
    if (!def) return;

    const isFloating = Object.values(nodes).some(n => n === undefined);
    if (isFloating && comp.type !== 'ground') {
      return;
    }

    switch (comp.type) {
      case 'resistor': {
        const val = parseValue(comp.value || '1k');
        lines.push(`R${comp.label.replace(/^R/, '')} ${nodes[0]} ${nodes[1]} ${val}`);
        break;
      }
      case 'capacitor': {
        const val = parseValue(comp.value || '100n');
        lines.push(`C${comp.label.replace(/^C/, '')} ${nodes[0]} ${nodes[1]} ${val}`);
        break;
      }
      case 'inductor': {
        const val = parseValue(comp.value || '1m');
        lines.push(`L${comp.label.replace(/^L/, '')} ${nodes[0]} ${nodes[1]} ${val}`);
        break;
      }
      case 'dc_source': {
        const val = parseValue(comp.value || '5');
        lines.push(`V${comp.label.replace(/^V/, '')} ${nodes[0]} ${nodes[1]} DC ${val}`);
        break;
      }
      case 'ac_source': {
        const parts = (comp.value || '5 1k').split(/\s+/);
        const amp = parseValue(parts[0] || '5');
        const freq = parseValue(parts[1] || '1k');
        lines.push(`V${comp.label.replace(/^V/, '')} ${nodes[0]} ${nodes[1]} SIN(0 ${amp} ${freq})`);
        break;
      }
      case 'pulse_source': {
        const parts = (comp.value || '0 5 1m').split(/\s+/);
        const v1 = parseValue(parts[0] || '0');
        const v2 = parseValue(parts[1] || '5');
        const period = parseValue(parts[2] || '1m');
        const pw = parseValue(String(parseFloat(parts[2] || '1m') / 2));
        lines.push(`V${comp.label.replace(/^V/, '')} ${nodes[0]} ${nodes[1]} PULSE(${v1} ${v2} 0 1n 1n ${period}/2 ${period})`);
        break;
      }
      case 'ground':
        break;
      case 'diode': {
        const model = comp.value || '1N4148';
        lines.push(`D${comp.label.replace(/^D/, '')} ${nodes[0]} ${nodes[1]} ${model}`);
        usedModels.add('1N4148');
        break;
      }
      case 'zener': {
        const model = comp.value || '5V1';
        lines.push(`D${comp.label.replace(/^D/, '')} ${nodes[0]} ${nodes[1]} ${model}`);
        usedModels.add('5V1');
        break;
      }
      case 'led': {
        const model = comp.value || 'LED_RED';
        lines.push(`D${comp.label.replace(/^D/, '')} ${nodes[0]} ${nodes[1]} ${model}`);
        usedModels.add('LED_RED');
        break;
      }
      case 'npn': {
        const model = comp.value || '2N2222';
        lines.push(`Q${comp.label.replace(/^Q/, '')} ${nodes[0]} ${nodes[1]} ${nodes[2]} ${model}`);
        usedModels.add('2N2222');
        break;
      }
      case 'pnp': {
        const model = comp.value || '2N2907';
        lines.push(`Q${comp.label.replace(/^Q/, '')} ${nodes[0]} ${nodes[1]} ${nodes[2]} ${model}`);
        usedModels.add('2N2907');
        break;
      }
      case 'nmos': {
        const model = comp.value || '2N7000';
        lines.push(`M${comp.label.replace(/^M/, '')} ${nodes[0]} ${nodes[1]} ${nodes[2]} ${nodes[2]} ${model}`);
        usedModels.add('2N7000');
        break;
      }
      case 'pmos': {
        const model = comp.value || 'BS250';
        lines.push(`M${comp.label.replace(/^M/, '')} ${nodes[0]} ${nodes[1]} ${nodes[2]} ${nodes[2]} ${model}`);
        usedModels.add('BS250');
        break;
      }
      case 'and_gate':
      case 'or_gate':
      case 'not_gate':
      case 'nand_gate':
      case 'nor_gate':
      case 'xor_gate': {
        const pinStr = Object.keys(nodes).sort((a, b) => Number(a) - Number(b)).map(k => nodes[k]).join(' ');
        const modelName = comp.type.toUpperCase();
        lines.push(`X${comp.label.replace(/^X/, '')} ${pinStr} ${modelName}`);
        break;
      }
      case '555_timer': {
        const pinOrder = ['TRIG', 'THR', 'DIS', 'CTRL', 'OUT', 'RESET', 'VCC', 'GND'];
        const pinStr = pinOrder.map((_, i) => nodes[i] || '0').join(' ');
        lines.push(`X${comp.label.replace(/^X/, '')} ${pinStr} NE555`);
        break;
      }
      case 'lm741':
      case 'lm358': {
        const pinStr = Object.keys(nodes).sort((a, b) => Number(a) - Number(b)).map(k => nodes[k]).join(' ');
        const modelName = comp.type.toUpperCase();
        lines.push(`X${comp.label.replace(/^X/, '')} ${pinStr} ${modelName}`);
        break;
      }
      case 'arduino_uno':
        break;
      default:
        break;
    }
  });

  if (lines.length <= 2) {
    return { netlist: '', error: 'No valid circuit connections found. Connect components with wires.' };
  }

  lines.push('');

  switch (simMode) {
    case 'tran': {
      const step = simParams?.tranStep || '1u';
      const stop = simParams?.tranStop || '10m';
      lines.push(`.tran ${step} ${stop}`);
      break;
    }
    case 'dc': {
      const source = simParams?.dcSource || 'V1';
      const start = simParams?.dcStart || '0';
      const stop = simParams?.dcStop || '5';
      const step = simParams?.dcStep || '0.1';
      lines.push(`.dc ${source} ${start} ${stop} ${step}`);
      break;
    }
    case 'ac': {
      const points = simParams?.acPoints || '100';
      const fstart = simParams?.acFstart || '1';
      const fstop = simParams?.acFstop || '1Meg';
      lines.push(`.ac dec ${points} ${fstart} ${fstop}`);
      break;
    }
    default: {
      lines.push('.tran 1u 10m');
    }
  }

  lines.push('');

  usedModels.forEach((modelName) => {
    const modelStr = getSpiceModel(modelName);
    if (modelStr) lines.push(modelStr);
  });

  const gateTypes = new Set();
  components.forEach(c => {
    if (['and_gate', 'or_gate', 'not_gate', 'nand_gate', 'nor_gate', 'xor_gate'].includes(c.type)) {
      gateTypes.add(c.type.toUpperCase());
    }
  });
  gateTypes.forEach(gt => {
    const sub = getGateSubcircuit(gt);
    if (sub) lines.push(sub);
  });

  const icTypes = new Set();
  components.forEach(c => {
    if (['555_timer', 'lm741', 'lm358'].includes(c.type)) {
      icTypes.add(c.type.toUpperCase());
    }
  });
  icTypes.forEach(t => {
    const sub = getIcSubcircuit(t);
    if (sub) lines.push(sub);
  });

  lines.push('.end');

  return { netlist: lines.join('\n'), error: null, compPinToNode };
}

function parseValue(str) {
  if (!str) return '0';
  str = String(str).trim();
  const multipliers = {
    'T': 1e12, 'G': 1e9, 'MEG': 1e6, 'Meg': 1e6,
    'K': 1e3, 'k': 1e3, 'm': 1e-3, 'u': 1e-6,
    'µ': 1e-6, 'n': 1e-9, 'p': 1e-12, 'f': 1e-15,
  };
  const match = str.match(/^([0-9.]+)\s*([a-zA-Zµ]+)?$/);
  if (!match) return str;
  const num = parseFloat(match[1]);
  const suffix = match[2] || '';
  if (suffix in multipliers) {
    return String(num * multipliers[suffix]);
  }
  return str;
}

function getSpiceModel(name) {
  const models = {
    '1N4148': '.model 1N4148 D(Is=2.52n Rs=0.568 N=1.752 Cjo=4p M=0.4 tt=20n)',
    '5V1': '.model 5V1 D(Is=10f N=1.5 BV=5.1 IBV=1m)',
    'LED_RED': '.model LED_RED D(Is=1e-20 N=1.8 Rs=5 BV=5 IBV=10u Cjo=10p)',
    '2N2222': '.model 2N2222 NPN(Is=14.34f Xti=3 Eg=1.11 Vaf=74.03 Bf=255.9 Ne=1.307 Ise=14.34f Ikf=.2847 Xtb=1.5 Br=6.092 Nc=2 Isc=0 Ikr=0 Rc=1 Cjc=7.306p Mjc=.3416 Vjc=.75 Fc=.5 Cje=22.01p Mje=.377 Vje=.75 Tr=46.91n Tf=411.1p Itf=.6 Vtf=1.7 Xtf=3 Rb=10)',
    '2N2907': '.model 2N2907 PNP(Is=6.506f Xti=3 Eg=1.11 Vaf=115.7 Bf=231.7 Ne=1.829 Ise=6.506f Ikf=.9617 Xtb=1.5 Br=3.563 Nc=2 Isc=0 Ikr=0 Rc=1.5 Cjc=14.76p Mjc=.5383 Vjc=.75 Fc=.5 Cje=19.82p Mje=.3357 Vje=.75 Tr=111.3n Tf=603.7p Itf=1.7 Vtf=5 Xtf=13 Rb=10)',
    '2N7000': '.model 2N7000 NMOS(Vto=1.824 Kp=2.536m Lambda=2.7m Rd=1.5 Rs=1.5 Rg=3 Cgdmax=46p Cgdmin=12p Cgs=26p Cjo=45p M=.5 Vj=.7 Pb=.8 Is=10f)',
    'BS250': '.model BS250 PMOS(Vto=-3.2 Kp=0.35m Lambda=4m Rd=3 Rs=3 Rg=3 Cgdmax=37p Cgdmin=12p Cgs=29p Cjo=55p M=.5 Vj=.7 Pb=.8 Is=10f)',
  };
  return models[name] || '';
}

function getGateSubcircuit(type) {
  const subs = {
    'AND_GATE': `.subckt AND_GATE a b out\n.ends AND_GATE`,
    'OR_GATE': `.subckt OR_GATE a b out\n.ends OR_GATE`,
    'NOT_GATE': `.subckt NOT_GATE a out\n.ends NOT_GATE`,
    'NAND_GATE': `.subckt NAND_GATE a b out\n.ends NAND_GATE`,
    'NOR_GATE': `.subckt NOR_GATE a b out\n.ends NOR_GATE`,
    'XOR_GATE': `.subckt XOR_GATE a b out\n.ends XOR_GATE`,
  };
  return subs[type] || '';
}

function getIcSubcircuit(type) {
  const subs = {
    'NE555': `.subckt NE555 TRIG THR DIS CTRL OUT RESET VCC GND\n.ends NE555`,
    'LM741': `.subckt LM741 inp inn vcc vee out\n.ends LM741`,
    'LM358': `.subckt LM358 inp inn vcc gnd out\n.ends LM358`,
  };
  return subs[type] || '';
}
