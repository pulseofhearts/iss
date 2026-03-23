import { create } from 'zustand';

const MAX_HISTORY = 50;

let idCounter = Date.now();
function genId() {
  return 'c_' + (idCounter++);
}

function deepClone(state) {
  return {
    components: state.components.map(c => ({ ...c, pins: c.pins.map(p => ({ ...p })) })),
    wires: state.wires.map(w => ({ ...w, points: [...w.points] })),
    probes: state.probes.map(p => ({ ...p })),
  };
}

export const useSchematicStore = create((set, get) => ({
  components: [],
  wires: [],
  probes: [],
  selectedId: null,
  selectedWireId: null,
  hoveredPin: null,
  wireDrawMode: false,
  wirePoints: [],
  history: [],
  historyIndex: -1,
  nextComponentId: 1,
  nextWireId: 1,
  nextProbeId: 1,

  pushHistory: () => {
    const state = get();
    const snapshot = deepClone(state);
    const history = state.history.slice(0, state.historyIndex + 1);
    history.push(snapshot);
    if (history.length > MAX_HISTORY) history.shift();
    set({ history, historyIndex: history.length - 1 });
  },

  undo: () => {
    const { historyIndex, history } = get();
    if (historyIndex <= 0) return;
    const prev = history[historyIndex - 1];
    set({
      ...prev,
      historyIndex: historyIndex - 1,
      selectedId: null,
      selectedWireId: null,
    });
  },

  redo: () => {
    const { historyIndex, history } = get();
    if (historyIndex >= history.length - 1) return;
    const next = history[historyIndex + 1];
    set({
      ...next,
      historyIndex: historyIndex + 1,
      selectedId: null,
      selectedWireId: null,
    });
  },

  addComponent: (type, x, y, def) => {
    get().pushHistory();
    const id = get().nextComponentId;
    const pins = def.pins.map((p, i) => ({
      id: `p_${id}_${i}`,
      name: p.name,
      x: p.x,
      y: p.y,
      wireId: null,
    }));
    const comp = {
      id: `comp_${id}`,
      type,
      x,
      y,
      rotation: 0,
      label: `${def.prefix}${id}`,
      value: def.defaultValue || '',
      pins,
      def,
    };
    set(s => ({
      components: [...s.components, comp],
      nextComponentId: id + 1,
      selectedId: comp.id,
    }));
    return comp.id;
  },

  removeComponent: (compId) => {
    get().pushHistory();
    set(s => {
      const comp = s.components.find(c => c.id === compId);
      if (!comp) return {};
      const connectedWireIds = comp.pins.filter(p => p.wireId).map(p => p.wireId);
      return {
        components: s.components.filter(c => c.id !== compId),
        wires: s.wires.filter(w => !connectedWireIds.includes(w.id)),
        selectedId: s.selectedId === compId ? null : s.selectedId,
      };
    });
  },

  moveComponent: (compId, x, y) => {
    set(s => ({
      components: s.components.map(c =>
        c.id === compId ? { ...c, x, y } : c
      ),
    }));
  },

  rotateComponent: (compId) => {
    get().pushHistory();
    set(s => ({
      components: s.components.map(c =>
        c.id === compId ? { ...c, rotation: (c.rotation + 90) % 360 } : c
      ),
    }));
  },

  updateComponent: (compId, updates) => {
    get().pushHistory();
    set(s => ({
      components: s.components.map(c =>
        c.id === compId ? { ...c, ...updates } : c
      ),
    }));
  },

  selectComponent: (compId) => set({ selectedId: compId, selectedWireId: null }),
  selectWire: (wireId) => set({ selectedWireId: wireId, selectedId: null }),
  clearSelection: () => set({ selectedId: null, selectedWireId: null }),

  addWire: (points, connectedPinIds = []) => {
    get().pushHistory();
    const id = get().nextWireId;
    const wire = {
      id: `wire_${id}`,
      points: points.map(p => ({ x: p.x, y: p.y })),
      netId: null,
    };
    set(s => ({
      wires: [...s.wires, wire],
      nextWireId: id + 1,
    }));
    connectedPinIds.forEach(pinRef => {
      if (typeof pinRef === 'object' && pinRef.compId && pinRef.pinIdx !== undefined) {
        set(s => ({
          components: s.components.map(c =>
            c.id === pinRef.compId
              ? {
                  ...c,
                  pins: c.pins.map((p, i) =>
                    i === pinRef.pinIdx ? { ...p, wireId: wire.id } : p
                  ),
                }
              : c
          ),
        }));
      }
    });
    return wire.id;
  },

  removeWire: (wireId) => {
    get().pushHistory();
    set(s => ({
      wires: s.wires.filter(w => w.id !== wireId),
      components: s.components.map(c => ({
        ...c,
        pins: c.pins.map(p =>
          p.wireId === wireId ? { ...p, wireId: null } : p
        ),
      })),
      selectedWireId: s.selectedWireId === wireId ? null : s.selectedWireId,
    }));
  },

  addProbe: (x, y, label) => {
    const id = get().nextProbeId;
    const probe = { id: `probe_${id}`, x, y, label: label || `Probe ${id}` };
    set(s => ({
      probes: [...s.probes, probe],
      nextProbeId: id + 1,
    }));
    return probe.id;
  },

  removeProbe: (probeId) => {
    set(s => ({
      probes: s.probes.filter(p => p.id !== probeId),
    }));
  },

  setWireDrawMode: (mode) => set({ wireDrawMode: mode, wirePoints: mode ? get().wirePoints : [] }),
  setWirePoints: (pts) => set({ wirePoints: pts }),

  loadSchematic: (data) => {
    const maxCompId = data.components.reduce((max, c) => {
      const num = parseInt(c.id.replace('comp_', ''), 10);
      return isNaN(num) ? max : Math.max(max, num);
    }, 0);
    const maxWireId = data.wires.reduce((max, w) => {
      const num = parseInt(w.id.replace('wire_', ''), 10);
      return isNaN(num) ? max : Math.max(max, num);
    }, 0);
    set({
      components: data.components,
      wires: data.wires,
      probes: data.probes || [],
      selectedId: null,
      selectedWireId: null,
      history: [],
      historyIndex: -1,
      nextComponentId: maxCompId + 1,
      nextWireId: maxWireId + 1,
    });
  },

  toJSON: () => {
    const { components, wires, probes } = get();
    return { components, wires, probes };
  },
}));
