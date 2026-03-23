import { create } from 'zustand';

export const useSimulationStore = create((set, get) => ({
  mode: 'tran',
  tranStep: '1u',
  tranStop: '10m',
  dcSource: '',
  dcStart: '0',
  dcStop: '5',
  dcStep: '0.1',
  acPoints: '100',
  acFstart: '1',
  acFstop: '1Meg',

  status: 'idle',
  result: null,
  errorMessage: '',
  netlist: '',
  activeNodes: [],
  visibleNodes: {},
  nodeColors: {},

  serialOutput: [],
  arduinoHex: '',

  setMode: (mode) => set({ mode }),
  setTranParams: (step, stop) => set({ tranStep: step, tranStop: stop }),
  setDcParams: (source, start, stop, step) => set({ dcSource: source, dcStart: start, dcStop: stop, dcStep: step }),
  setAcParams: (points, fstart, fstop) => set({ acPoints: points, acFstart: fstart, acFstop: fstop }),

  setRunning: () => set({ status: 'running', result: null, errorMessage: '' }),
  setDone: (result, netlist) => {
    const nodeNames = Object.keys(result.nodes || {});
    const currentNames = Object.keys(result.currents || {});
    const allNodes = [...nodeNames, ...currentNames];
    const colors = [
      '#60a5fa', '#f472b6', '#34d399', '#fbbf24', '#a78bfa',
      '#fb923c', '#2dd4bf', '#f87171', '#818cf8', '#4ade80',
    ];
    const nodeColors = {};
    const visibleNodes = {};
    allNodes.forEach((n, i) => {
      nodeColors[n] = colors[i % colors.length];
      visibleNodes[n] = i < 4;
    });
    set({
      status: 'done',
      result,
      netlist: netlist || get().netlist,
      activeNodes: allNodes,
      nodeColors,
      visibleNodes,
    });
  },
  setError: (msg, netlist) => set({ status: 'error', errorMessage: msg, netlist: netlist || get().netlist }),
  setIdle: () => set({ status: 'idle', result: null, errorMessage: '' }),

  setNetlist: (netlist) => set({ netlist }),

  toggleNode: (nodeName) => set(s => ({
    visibleNodes: {
      ...s.visibleNodes,
      [nodeName]: !s.visibleNodes[nodeName],
    },
  })),

  setAllNodesVisible: (visible) => set(s => {
    const v = {};
    s.activeNodes.forEach(n => { v[n] = visible; });
    return { visibleNodes: v };
  }),

  appendSerial: (text) => set(s => ({
    serialOutput: [...s.serialOutput.slice(-500), { time: Date.now(), text }],
  })),

  clearSerial: () => set({ serialOutput: [] }),

  setArduinoHex: (hex) => set({ arduinoHex: hex }),
}));
