const NGSPICE_CDN = 'https://unpkg.com/@wokwi/ngspice-wasm@0.0.7/dist/ngspice.mjs';

let ngspiceInstance = null;
let loadPromise = null;

export async function loadNgspice() {
  if (ngspiceInstance) return ngspiceInstance;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      const mod = await import(/* webpackIgnore: true */ NGSPICE_CDN);
      if (mod.default) {
        ngspiceInstance = await mod.default();
      } else if (typeof mod === 'function') {
        ngspiceInstance = await mod();
      } else {
        ngspiceInstance = mod;
      }
      return ngspiceInstance;
    } catch (err) {
      loadPromise = null;
      throw new Error(`Failed to load ngspice-wasm: ${err.message}`);
    }
  })();

  return loadPromise;
}

export async function runSimulation(netlistString) {
  const ngspice = await loadNgspice();

  return new Promise((resolve, reject) => {
    try {
      let rawOutput = '';
      const captureData = {};
      let inDataSection = false;
      let variables = [];
      let dataPoints = [];

      const origPrint = ngspice.print;
      ngspice.print = (text) => {
        rawOutput += text + '\n';
      };

      const origErr = ngspice.printErr;
      ngspice.printErr = (text) => {
        rawOutput += 'ERR: ' + text + '\n';
      };

      if (typeof ngspice.run === 'function') {
        ngspice.run(netlistString);
      } else if (typeof ngspice.Command === 'function') {
        ngspice.Command(netlistString);
      }

      ngspice.print = origPrint;
      ngspice.printErr = origErr;

      const parsed = parseNgspiceOutput(rawOutput);
      resolve(parsed);
    } catch (err) {
      reject(new Error(`Simulation error: ${err.message}`));
    }
  });
}

function parseNgspiceOutput(raw) {
  const result = {
    time: null,
    nodes: {},
    currents: {},
    raw: raw,
  };

  const lines = raw.split('\n');
  let inData = false;
  let variables = [];
  let dataPoints = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (line.startsWith('Index') && line.includes('time')) {
      inData = true;
      variables = line.split(/\s+/).filter(v => v !== 'Index');
      continue;
    }

    if (inData && /^\d+\s+/.test(line)) {
      const values = line.split(/\s+/).map(Number);
      if (values.length > 1) {
        dataPoints.push(values.slice(1));
      }
    }

    if (line.includes('ERROR') || line.includes('error')) {
      const errMatch = line.match(/(?:ERROR|error)[:\s]*(.*)/i);
      if (errMatch) {
        result.error = errMatch[1];
      }
    }
  }

  if (variables.length > 0 && dataPoints.length > 0) {
    for (let v = 0; v < variables.length; v++) {
      const varName = variables[v];
      const dataArray = new Float64Array(dataPoints.length);
      for (let p = 0; p < dataPoints.length; p++) {
        dataArray[p] = dataPoints[p][v] !== undefined ? dataPoints[p][v] : 0;
      }

      if (varName.toLowerCase() === 'time' || varName.toLowerCase() === 'frequency') {
        result.time = dataArray;
      } else if (varName.toUpperCase().startsWith('I(')) {
        result.currents[varName] = dataArray;
      } else {
        result.nodes[varName] = dataArray;
      }
    }
  }

  if (!result.time && dataPoints.length > 0) {
    result.time = new Float64Array(dataPoints.map((_, i) => i));
  }

  return result;
}

export function simulateLocally(netlistString) {
  const lines = netlistString.split('\n');
  let tranStop = 0.01;
  let tranStep = 0.000001;
  const components = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('.tran')) {
      const parts = trimmed.split(/\s+/);
      tranStep = parseSpiceValue(parts[1] || '1u');
      tranStop = parseSpiceValue(parts[2] || '10m');
    }
    const rMatch = trimmed.match(/^R(\S+)\s+(\S+)\s+(\S+)\s+(\S+)/i);
    if (rMatch) {
      components.push({ type: 'R', id: rMatch[1], n1: rMatch[2], n2: rMatch[3], value: parseSpiceValue(rMatch[4]) });
    }
    const cMatch = trimmed.match(/^C(\S+)\s+(\S+)\s+(\S+)\s+(\S+)/i);
    if (cMatch) {
      components.push({ type: 'C', id: cMatch[1], n1: cMatch[2], n2: cMatch[3], value: parseSpiceValue(cMatch[4]) });
    }
    const vMatch = trimmed.match(/^V(\S+)\s+(\S+)\s+(\S+)\s+DC\s+(\S+)/i);
    if (vMatch) {
      components.push({ type: 'V', id: vMatch[1], nplus: vMatch[2], nminus: vMatch[3], value: parseSpiceValue(vMatch[4]) });
    }
    const vSinMatch = trimmed.match(/^V(\S+)\s+(\S+)\s+(\S+)\s+SIN\((.+)\)/i);
    if (vSinMatch) {
      const sinParts = vSinMatch[4].trim().split(/\s+/);
      components.push({
        type: 'VSIN', id: vSinMatch[1], nplus: vSinMatch[2], nminus: vSinMatch[3],
        offset: parseFloat(sinParts[0]) || 0,
        amp: parseFloat(sinParts[1]) || 5,
        freq: parseFloat(sinParts[2]) || 1000,
      });
    }
    const vPulseMatch = trimmed.match(/^V(\S+)\s+(\S+)\s+(\S+)\s+PULSE\((.+)\)/i);
    if (vPulseMatch) {
      const pulseParts = vPulseMatch[4].trim().split(/\s+/);
      components.push({
        type: 'VPULSE', id: vPulseMatch[1], nplus: vPulseMatch[2], nminus: vPulseMatch[3],
        v1: parseFloat(pulseParts[0]) || 0,
        v2: parseFloat(pulseParts[1]) || 5,
        period: parseSpiceValue(pulseParts[6] || '1m'),
      });
    }
  }

  const numSteps = Math.min(Math.ceil(tranStop / tranStep), 50000);
  const actualStep = tranStop / numSteps;
  const time = new Float64Array(numSteps + 1);

  const nodeSet = new Set();
  components.forEach(c => {
    if (c.n1) nodeSet.add(c.n1);
    if (c.n2) nodeSet.add(c.n2);
    if (c.nplus) nodeSet.add(c.nplus);
    if (c.nminus) nodeSet.add(c.nminus);
  });

  const nodeVoltages = {};
  const nodes = {};
  const currents = {};
  nodeSet.forEach(n => {
    if (n !== '0') {
      nodeVoltages[n] = 0;
      nodes[`V(${n})`] = new Float64Array(numSteps + 1);
    }
  });

  components.forEach(c => {
    if (c.type === 'V' || c.type === 'VSIN' || c.type === 'VPULSE') {
      currents[`I(V${c.id})`] = new Float64Array(numSteps + 1);
    }
  });

  for (let step = 0; step <= numSteps; step++) {
    const t = step * actualStep;
    time[step] = t;

    const vSources = {};
    components.forEach(c => {
      if (c.type === 'V') {
        vSources[c.nplus] = c.value;
        vSources[c.nminus] = 0;
      } else if (c.type === 'VSIN') {
        const val = c.offset + c.amp * Math.sin(2 * Math.PI * c.freq * t);
        vSources[c.nplus] = val;
      } else if (c.type === 'VPULSE') {
        const halfPeriod = c.period / 2;
        const val = (t % c.period) < halfPeriod ? c.v2 : c.v1;
        vSources[c.nplus] = val;
      }
    });

    nodeSet.forEach(n => {
      if (n !== '0' && vSources[n] !== undefined) {
        nodeVoltages[n] = vSources[n];
      } else if (n !== '0') {
        let totalG = 0;
        let totalI = 0;
        components.forEach(c => {
          if (c.type === 'R' && (c.n1 === n || c.n2 === n)) {
            const other = c.n1 === n ? c.n2 : c.n1;
            totalG += 1 / c.value;
            totalI += (nodeVoltages[other] || 0) / c.value;
          }
        });
        components.forEach(c => {
          if (c.type === 'C' && (c.n1 === n || c.n2 === n)) {
            const other = c.n1 === n ? c.n2 : c.n1;
            const dv = (nodeVoltages[n] || 0) - (nodeVoltages[other] || 0);
            const iCap = c.value * dv / actualStep;
            totalI -= iCap * 0.001;
          }
        });
        if (totalG > 0) {
          nodeVoltages[n] = totalI / totalG;
        }
      }
    });

    nodeSet.forEach(n => {
      if (n !== '0' && nodes[`V(${n})`]) {
        nodes[`V(${n})`][step] = nodeVoltages[n] || 0;
      }
    });

    components.forEach(c => {
      if (c.type === 'V' || c.type === 'VSIN' || c.type === 'VPULSE') {
        const key = `I(V${c.id})`;
        if (currents[key]) {
          let totalCurrent = 0;
          if (c.nplus !== '0') {
            components.forEach(r => {
              if (r.type === 'R' && (r.n1 === c.nplus || r.n2 === c.nplus)) {
                const other = r.n1 === c.nplus ? r.n2 : r.n1;
                totalCurrent += (nodeVoltages[c.nplus] || 0) - (nodeVoltages[other] || 0);
              }
            });
          }
          currents[key][step] = totalCurrent * 0.001;
        }
      }
    });
  }

  return { time, nodes, currents, raw: 'Local simulation (built-in solver)' };
}

function parseSpiceValue(str) {
  if (typeof str === 'number') return str;
  if (!str) return 0;
  str = String(str).trim();
  const multipliers = {
    'T': 1e12, 'G': 1e9, 'MEG': 1e6, 'Meg': 1e6,
    'K': 1e3, 'k': 1e3, 'm': 1e-3, 'u': 1e-6,
    'n': 1e-9, 'p': 1e-12, 'f': 1e-15,
  };
  for (const [suffix, mult] of Object.entries(multipliers)) {
    if (str.toUpperCase().endsWith(suffix.toUpperCase())) {
      const num = parseFloat(str.slice(0, -suffix.length));
      if (!isNaN(num)) return num * mult;
    }
  }
  return parseFloat(str) || 0;
}
