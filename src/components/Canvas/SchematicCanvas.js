'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useSchematicStore } from '@/store/schematic';
import { useSimulationStore } from '@/store/simulation';
import { drawComponentSymbol, drawProbe, snapToGrid } from './symbols';

const GRID_SIZE = 10;
const PIN_RADIUS = 5;
const SNAP_DIST = 15;

export default function SchematicCanvas() {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [dims, setDims] = useState({ w: 800, h: 600 });
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(null);
  const [wireMode, setWireMode] = useState(false);
  const [wirePoints, setWirePoints] = useState([]);
  const [hoveredPin, setHoveredPin] = useState(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState(null);
  const [dragOffset, setDragOffset] = useState(null);
  const [dropComponent, setDropComponent] = useState(null);

  const store = useSchematicStore();
  const simStore = useSimulationStore();

  const {
    components, wires, probes, selectedId, selectedWireId,
    addComponent, removeComponent, moveComponent, rotateComponent,
    selectComponent, selectWire, clearSelection, addWire, removeWire,
    addProbe, undo, redo,
  } = store;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const obs = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      setDims({ w: width, h: height });
    });
    obs.observe(container);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

      if (e.key === 'r' || e.key === 'R') {
        if (selectedId) rotateComponent(selectedId);
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedId) removeComponent(selectedId);
        if (selectedWireId) removeWire(selectedWireId);
      }
      if (e.key === 'Escape') {
        setWireMode(false);
        setWirePoints([]);
        clearSelection();
      }
      if (e.key === ' ' && !e.repeat) {
        e.preventDefault();
        handleRunSimulation();
      }
      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        undo();
      }
      if (e.ctrlKey && e.key === 'y') {
        e.preventDefault();
        redo();
      }
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
      if (e.ctrlKey && e.key === 'o') {
        e.preventDefault();
        handleOpen();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, selectedWireId]);

  const screenToWorld = useCallback((sx, sy) => {
    return {
      x: (sx - pan.x) / zoom,
      y: (sy - pan.y) / zoom,
    };
  }, [pan, zoom]);

  const worldToScreen = useCallback((wx, wy) => {
    return {
      x: wx * zoom + pan.x,
      y: wy * zoom + pan.y,
    };
  }, [pan, zoom]);

  const getPinWorldPos = useCallback((comp, pinIdx) => {
    const pin = comp.pins[pinIdx];
    if (!pin) return null;
    const rad = (comp.rotation || 0) * Math.PI / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return {
      x: comp.x + pin.x * cos - pin.y * sin,
      y: comp.y + pin.x * sin + pin.y * cos,
    };
  }, []);

  const findPinAt = useCallback((worldX, worldY) => {
    let best = null;
    let bestDist = SNAP_DIST;
    components.forEach(comp => {
      comp.pins.forEach((pin, idx) => {
        const pos = getPinWorldPos(comp, idx);
        if (!pos) return;
        const d = Math.sqrt((pos.x - worldX) ** 2 + (pos.y - worldY) ** 2);
        if (d < bestDist) {
          bestDist = d;
          best = { compId: comp.id, pinIdx: idx, x: pos.x, y: pos.y };
        }
      });
    });
    return best;
  }, [components, getPinWorldPos]);

  const findComponentAt = useCallback((worldX, worldY) => {
    for (let i = components.length - 1; i >= 0; i--) {
      const comp = components[i];
      const hw = 40;
      const hh = 40;
      if (worldX >= comp.x - hw && worldX <= comp.x + hw &&
          worldY >= comp.y - hh && worldY <= comp.y + hh) {
        return comp.id;
      }
    }
    return null;
  }, [components]);

  const handleMouseDown = useCallback((e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const world = screenToWorld(sx, sy);
    const snapped = { x: snapToGrid(world.x), y: snapToGrid(world.y) };

    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
      return;
    }

    if (wireMode) {
      const pin = findPinAt(world.x, world.y);
      const pt = pin ? { x: pin.x, y: pin.y } : snapped;
      const newPoints = [...wirePoints, pt];
      setWirePoints(newPoints);

      if (wirePoints.length > 0) {
        const firstPt = wirePoints[0];
        const lastPt = pt;
        if (Math.abs(lastPt.x - firstPt.x) < 5 && Math.abs(lastPt.y - firstPt.y) < 5 && wirePoints.length > 1) {
          addWire(wirePoints);
          setWirePoints([]);
          setWireMode(false);
        }
      }
      return;
    }

    if (dropComponent) {
      store.pushHistory();
      addComponent(dropComponent.type, snapped.x, snapped.y, dropComponent.def);
      if (!e.shiftKey) {
        setDropComponent(null);
      }
      return;
    }

    const pin = findPinAt(world.x, world.y);
    if (pin) {
      setWireMode(true);
      setWirePoints([{ x: pin.x, y: pin.y }]);
      clearSelection();
      return;
    }

    const compId = findComponentAt(world.x, world.y);
    if (compId) {
      selectComponent(compId);
      setDragging(compId);
      const comp = components.find(c => c.id === compId);
      if (comp) {
        setDragOffset({ x: world.x - comp.x, y: world.y - comp.y });
      }
      return;
    }

    if (e.button === 0) {
      clearSelection();
    }
  }, [wireMode, wirePoints, dropComponent, components, screenToWorld, pan,
      findPinAt, findComponentAt, selectComponent, clearSelection,
      addWire, addComponent, store]);

  const handleMouseMove = useCallback((e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const world = screenToWorld(sx, sy);

    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
      return;
    }

    if (dragging && dragOffset) {
      const snapped = {
        x: snapToGrid(world.x - dragOffset.x),
        y: snapToGrid(world.y - dragOffset.y),
      };
      moveComponent(dragging, snapped.x, snapped.y);
      return;
    }

    const pin = findPinAt(world.x, world.y);
    setHoveredPin(pin);
  }, [isPanning, panStart, dragging, dragOffset, screenToWorld, findPinAt, moveComponent]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
    setPanStart(null);
    setDragging(null);
    setDragOffset(null);
  }, []);

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const rect = canvasRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const scaleFactor = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.min(Math.max(zoom * scaleFactor, 0.1), 5);

    const wx = (mx - pan.x) / zoom;
    const wy = (my - pan.y) / zoom;

    setPan({
      x: mx - wx * newZoom,
      y: my - wy * newZoom,
    });
    setZoom(newZoom);
  }, [zoom, pan]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      if (data.type && data.def) {
        const rect = canvasRef.current.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const world = screenToWorld(sx, sy);
        const snapped = { x: snapToGrid(world.x), y: snapToGrid(world.y) };
        store.pushHistory();
        addComponent(data.type, snapped.x, snapped.y, data.def);
      }
    } catch (err) {}
  }, [screenToWorld, addComponent, store]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { w, h } = dims;

    canvas.width = w * (window.devicePixelRatio || 1);
    canvas.height = h * (window.devicePixelRatio || 1);
    ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);

    ctx.fillStyle = '#0f1117';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    const gridSpacing = GRID_SIZE;
    const startX = Math.floor(-pan.x / zoom / gridSpacing) * gridSpacing;
    const startY = Math.floor(-pan.y / zoom / gridSpacing) * gridSpacing;
    const endX = startX + (w / zoom) + gridSpacing;
    const endY = startY + (h / zoom) + gridSpacing;

    ctx.fillStyle = '#1e2030';
    for (let x = startX; x < endX; x += gridSpacing) {
      for (let y = startY; y < endY; y += gridSpacing) {
        ctx.fillRect(x - 0.5, y - 0.5, 1, 1);
      }
    }

    wires.forEach(wire => {
      if (!wire.points || wire.points.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(wire.points[0].x, wire.points[0].y);
      for (let i = 1; i < wire.points.length; i++) {
        ctx.lineTo(wire.points[i].x, wire.points[i].y);
      }
      const isSelected = wire.id === selectedWireId;
      ctx.strokeStyle = isSelected ? '#3b82f6' : '#60a5fa';
      ctx.lineWidth = isSelected ? 2.5 : 1.5;
      ctx.stroke();
    });

    if (wireMode && wirePoints.length > 0) {
      ctx.beginPath();
      ctx.moveTo(wirePoints[0].x, wirePoints[0].y);
      for (let i = 1; i < wirePoints.length; i++) {
        ctx.lineTo(wirePoints[i].x, wirePoints[i].y);
      }
      ctx.strokeStyle = '#60a5fa88';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    components.forEach(comp => {
      ctx.save();
      ctx.translate(comp.x, comp.y);
      ctx.rotate((comp.rotation || 0) * Math.PI / 180);

      const isSelected = comp.id === selectedId;
      const hasError = simStore.status === 'error' && simStore.errorMessage.includes(comp.label);
      drawComponentSymbol(ctx, comp.def?.symbol || comp.type, isSelected || hasError, false);

      if (hasError) {
        ctx.beginPath();
        ctx.arc(0, 0, 25, 0, Math.PI * 2);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();

      if (comp.label) {
        ctx.font = `${11 / zoom * zoom}px monospace`;
        ctx.fillStyle = '#9ca3af';
        ctx.textAlign = 'center';
        ctx.fillText(comp.label, comp.x, comp.y + 30);
      }
      if (comp.value && comp.type !== 'ground' && comp.type !== 'arduino_uno') {
        ctx.font = `${10 / zoom * zoom}px monospace`;
        ctx.fillStyle = '#6b7280';
        ctx.textAlign = 'center';
        ctx.fillText(comp.value, comp.x, comp.y + 42);
      }

      comp.pins.forEach((pin, idx) => {
        const pos = getPinWorldPos(comp, idx);
        if (!pos) return;
        const isHovered = hoveredPin && hoveredPin.compId === comp.id && hoveredPin.pinIdx === idx;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, isHovered ? PIN_RADIUS + 2 : PIN_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = isHovered ? '#fbbf24' : '#fbbf2466';
        ctx.fill();
        if (isHovered) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });
    });

    probes.forEach(probe => {
      ctx.save();
      ctx.translate(probe.x, probe.y);
      drawProbe(ctx);
      ctx.restore();
      ctx.font = '10px monospace';
      ctx.fillStyle = '#f472b6';
      ctx.textAlign = 'center';
      ctx.fillText(probe.label, probe.x, probe.y + 30);
    });

    ctx.restore();

    ctx.fillStyle = '#9ca3af';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Zoom: ${(zoom * 100).toFixed(0)}%`, 10, h - 10);
    ctx.fillText(`Pan: ${pan.x.toFixed(0)}, ${pan.y.toFixed(0)}`, 120, h - 10);

    if (wireMode) {
      ctx.fillStyle = '#60a5fa';
      ctx.font = '12px monospace';
      ctx.textAlign = 'right';
      ctx.fillText('Wire Mode — click pins/points, ESC to cancel', w - 10, h - 10);
    }
  }, [dims, pan, zoom, components, wires, probes, selectedId, selectedWireId,
      wireMode, wirePoints, hoveredPin, getPinWorldPos, simStore]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleSave = () => {
    const data = JSON.stringify(store.toJSON(), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'schematic.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpen = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target.result);
          store.loadSchematic(data);
        } catch (err) {
          alert('Invalid schematic file');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleRunSimulation = async () => {
    const { generateNetlist } = await import('@/engine/netlist');
    const mode = useSimulationStore.getState().mode;
    const params = {
      tranStep: useSimulationStore.getState().tranStep,
      tranStop: useSimulationStore.getState().tranStop,
      dcSource: useSimulationStore.getState().dcSource,
      dcStart: useSimulationStore.getState().dcStart,
      dcStop: useSimulationStore.getState().dcStop,
      dcStep: useSimulationStore.getState().dcStep,
      acPoints: useSimulationStore.getState().acPoints,
      acFstart: useSimulationStore.getState().acFstart,
      acFstop: useSimulationStore.getState().acFstop,
    };
    const schematic = store.toJSON();
    const { netlist, error } = generateNetlist(schematic, mode, params);

    if (error) {
      simStore.setError(error);
      return;
    }

    simStore.setNetlist(netlist);
    simStore.setRunning();

    try {
      const { simulateLocally } = await import('@/engine/spice');
      const result = simulateLocally(netlist);
      simStore.setDone(result, netlist);
    } catch (err) {
      simStore.setError(err.message || 'Simulation failed', netlist);
    }
  };

  const handleStopSimulation = () => {
    simStore.setIdle();
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-1 px-2 py-1 bg-bg-secondary border-b border-border text-xs">
        <button onClick={handleRunSimulation}
          className="flex items-center gap-1 px-3 py-1.5 rounded bg-green-600 hover:bg-green-500 text-white font-medium">
          ▶ Run
        </button>
        <button onClick={handleStopSimulation}
          className="flex items-center gap-1 px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white font-medium">
          ■ Stop
        </button>
        <div className="w-px h-5 bg-border mx-1" />
        <button onClick={handleSave} className="px-2 py-1 rounded hover:bg-bg-hover text-text-secondary">
          💾 Save
        </button>
        <button onClick={handleOpen} className="px-2 py-1 rounded hover:bg-bg-hover text-text-secondary">
          📂 Open
        </button>
        <div className="w-px h-5 bg-border mx-1" />
        <button onClick={undo} className="px-2 py-1 rounded hover:bg-bg-hover text-text-secondary" title="Undo (Ctrl+Z)">
          ↩
        </button>
        <button onClick={redo} className="px-2 py-1 rounded hover:bg-bg-hover text-text-secondary" title="Redo (Ctrl+Y)">
          ↪
        </button>
        <div className="w-px h-5 bg-border mx-1" />
        <button onClick={() => { setWireMode(!wireMode); setWirePoints([]); }}
          className={`px-2 py-1 rounded font-medium ${wireMode ? 'bg-accent text-white' : 'hover:bg-bg-hover text-text-secondary'}`}>
          〰 Wire
        </button>
        <button onClick={() => {
          const world = screenToWorld(dims.w / 2, dims.h / 2);
          addProbe(snapToGrid(world.x), snapToGrid(world.y));
        }}
          className="px-2 py-1 rounded hover:bg-bg-hover text-text-secondary">
          ⊕ Probe
        </button>

        <div className="flex-1" />

        <select value={simStore.mode}
          onChange={e => simStore.setMode(e.target.value)}
          className="bg-bg-tertiary border border-border rounded px-2 py-1 text-text-secondary text-xs">
          <option value="tran">Transient</option>
          <option value="dc">DC Sweep</option>
          <option value="ac">AC Analysis</option>
        </select>
        {simStore.mode === 'tran' && (
          <span className="text-text-secondary ml-1">
            <input value={simStore.tranStep} onChange={e => simStore.setTranParams(e.target.value, simStore.tranStop)}
              className="w-14 px-1 py-0.5 bg-bg-tertiary border border-border rounded text-xs" placeholder="step" />
            <input value={simStore.tranStop} onChange={e => simStore.setTranParams(simStore.tranStep, e.target.value)}
              className="w-14 px-1 py-0.5 bg-bg-tertiary border border-border rounded text-xs ml-1" placeholder="stop" />
          </span>
        )}

        <div className="w-px h-5 bg-border mx-1" />
        <span className={`text-xs font-medium px-2 py-0.5 rounded ${
          simStore.status === 'running' ? 'bg-yellow-500/20 text-yellow-400' :
          simStore.status === 'done' ? 'bg-green-500/20 text-green-400' :
          simStore.status === 'error' ? 'bg-red-500/20 text-red-400' :
          'text-text-secondary'
        }`}>
          {simStore.status === 'idle' ? 'Idle' :
           simStore.status === 'running' ? 'Running...' :
           simStore.status === 'done' ? 'Done' :
           'Error'}
        </span>
      </div>

      <div
        ref={containerRef}
        className="flex-1 relative overflow-hidden"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        <canvas
          ref={canvasRef}
          width={dims.w}
          height={dims.h}
          style={{ width: dims.w, height: dims.h, cursor: wireMode ? 'crosshair' : isPanning ? 'grabbing' : 'default' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
        />
      </div>
    </div>
  );
}
