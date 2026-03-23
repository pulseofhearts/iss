'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useSimulationStore } from '@/store/simulation';

export default function WaveformViewer() {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const simStore = useSimulationStore();
  const { result, activeNodes, visibleNodes, nodeColors, toggleNode, setAllNodesVisible } = simStore;

  const [dims, setDims] = useState({ w: 600, h: 180 });
  const [xZoom, setXZoom] = useState(1);
  const [xOffset, setXOffset] = useState(0);
  const [cursorPos, setCursorPos] = useState(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const obs = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      setDims({ w: Math.max(width, 100), h: Math.max(height, 100) });
    });
    obs.observe(container);
    return () => obs.disconnect();
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !result) return;
    const ctx = canvas.getContext('2d');
    const { w, h } = dims;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0c10';
    ctx.fillRect(0, 0, w, h);

    const margin = { top: 20, right: 20, bottom: 30, left: 70 };
    const plotW = w - margin.left - margin.right;
    const plotH = h - margin.top - margin.bottom;

    if (!result.time || result.time.length === 0) {
      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('No simulation data', w / 2, h / 2);
      return;
    }

    const time = result.time;
    const tMin = time[0];
    const tMax = time[time.length - 1];
    const tRange = (tMax - tMin) / xZoom;
    const tStart = tMin + xOffset;
    const tEnd = tStart + tRange;

    ctx.save();
    ctx.beginPath();
    ctx.rect(margin.left, margin.top, plotW, plotH);
    ctx.clip();

    const visibleEntries = activeNodes.filter(n => visibleNodes[n]);
    let globalMin = Infinity;
    let globalMax = -Infinity;

    visibleEntries.forEach(nodeName => {
      const data = result.nodes[nodeName] || result.currents[nodeName];
      if (!data) return;
      for (let i = 0; i < time.length; i++) {
        if (time[i] < tStart || time[i] > tEnd) continue;
        if (data[i] < globalMin) globalMin = data[i];
        if (data[i] > globalMax) globalMax = data[i];
      }
    });

    if (globalMin === Infinity) { globalMin = -1; globalMax = 1; }
    if (globalMin === globalMax) { globalMin -= 1; globalMax += 1; }
    const yPad = (globalMax - globalMin) * 0.1;
    globalMin -= yPad;
    globalMax += yPad;

    ctx.strokeStyle = '#1e2030';
    ctx.lineWidth = 0.5;
    const gridDivX = 10;
    const gridDivY = 6;
    for (let i = 0; i <= gridDivX; i++) {
      const x = margin.left + (i / gridDivX) * plotW;
      ctx.beginPath();
      ctx.moveTo(x, margin.top);
      ctx.lineTo(x, margin.top + plotH);
      ctx.stroke();
    }
    for (let i = 0; i <= gridDivY; i++) {
      const y = margin.top + (i / gridDivY) * plotH;
      ctx.beginPath();
      ctx.moveTo(margin.left, y);
      ctx.lineTo(margin.left + plotW, y);
      ctx.stroke();
    }

    visibleEntries.forEach(nodeName => {
      const data = result.nodes[nodeName] || result.currents[nodeName];
      if (!data) return;
      const color = nodeColors[nodeName] || '#60a5fa';

      ctx.beginPath();
      let started = false;
      for (let i = 0; i < time.length; i++) {
        if (time[i] < tStart) continue;
        if (time[i] > tEnd) break;

        const x = margin.left + ((time[i] - tStart) / tRange) * plotW;
        const y = margin.top + plotH - ((data[i] - globalMin) / (globalMax - globalMin)) * plotH;

        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    ctx.restore();

    if (cursorPos !== null) {
      const timeAtCursor = tStart + (cursorPos / plotW) * tRange;
      const cx = margin.left + cursorPos;
      ctx.beginPath();
      ctx.moveTo(cx, margin.top);
      ctx.lineTo(cx, margin.top + plotH);
      ctx.strokeStyle = '#f472b688';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      visibleEntries.forEach(nodeName => {
        const data = result.nodes[nodeName] || result.currents[nodeName];
        if (!data) return;

        let idx = 0;
        for (let i = 0; i < time.length; i++) {
          if (time[i] >= timeAtCursor) { idx = i; break; }
        }
        const val = data[idx] || 0;
        const cy = margin.top + plotH - ((val - globalMin) / (globalMax - globalMin)) * plotH;

        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fillStyle = nodeColors[nodeName] || '#60a5fa';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      ctx.fillStyle = '#e4e6eb';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`t = ${formatTime(timeAtCursor)}`, cx + 8, margin.top + 12);
    }

    ctx.strokeStyle = '#3a3d4a';
    ctx.lineWidth = 1;
    ctx.strokeRect(margin.left, margin.top, plotW, plotH);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 5; i++) {
      const t = tStart + (i / 5) * tRange;
      const x = margin.left + (i / 5) * plotW;
      ctx.fillText(formatTime(t), x, h - 8);
    }

    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const val = globalMin + (i / 4) * (globalMax - globalMin);
      const y = margin.top + plotH - (i / 4) * plotH;
      ctx.fillText(formatValue(val), margin.left - 5, y + 4);
    }
  }, [dims, result, activeNodes, visibleNodes, nodeColors, xZoom, xOffset, cursorPos]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleMouseMove = useCallback((e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - 70;
    if (x >= 0 && x <= dims.w - 90) {
      setCursorPos(x);
    }
    if (isPanning && panStart) {
      const dx = e.clientX - panStart.x;
      const time = result?.time;
      if (time && time.length > 0) {
        const tRange = (time[time.length - 1] - time[0]) / xZoom;
        setXOffset(prev => Math.max(0, prev - (dx / (dims.w - 90)) * tRange));
      }
      setPanStart({ x: e.clientX, y: e.clientY });
    }
  }, [dims, xZoom, result, isPanning, panStart]);

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    setXZoom(prev => Math.min(Math.max(prev * factor, 0.5), 100));
  }, [xZoom]);

  if (!result || result.time?.length === 0) {
    return (
      <div ref={containerRef} className="h-full flex items-center justify-center bg-bg-primary">
        <p className="text-xs text-text-secondary">Run a simulation to see waveforms</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-bg-primary">
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-border overflow-x-auto">
        <button onClick={() => setAllNodesVisible(true)} className="text-[10px] text-accent hover:text-accent-hover whitespace-nowrap">
          All
        </button>
        <button onClick={() => setAllNodesVisible(false)} className="text-[10px] text-text-secondary hover:text-text-primary whitespace-nowrap">
          None
        </button>
        <div className="w-px h-4 bg-border mx-1" />
        {activeNodes.map((node, i) => (
          <label key={node} className="flex items-center gap-1 text-[10px] text-text-primary whitespace-nowrap cursor-pointer">
            <input
              type="checkbox"
              checked={!!visibleNodes[node]}
              onChange={() => toggleNode(node)}
              className="w-3 h-3 accent-blue-500"
            />
            <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: nodeColors[node] }} />
            {node}
          </label>
        ))}
      </div>
      <div ref={containerRef} className="flex-1 relative">
        <canvas
          ref={canvasRef}
          style={{ width: dims.w, height: dims.h }}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => { setCursorPos(null); setIsPanning(false); }}
          onMouseDown={() => setIsPanning(true)}
          onMouseUp={() => setIsPanning(false)}
          onWheel={handleWheel}
        />
      </div>
    </div>
  );
}

function formatTime(val) {
  if (Math.abs(val) < 1e-9) return (val * 1e12).toFixed(1) + 'ps';
  if (Math.abs(val) < 1e-6) return (val * 1e9).toFixed(1) + 'ns';
  if (Math.abs(val) < 1e-3) return (val * 1e6).toFixed(1) + 'us';
  if (Math.abs(val) < 1) return (val * 1e3).toFixed(1) + 'ms';
  return val.toFixed(2) + 's';
}

function formatValue(val) {
  if (Math.abs(val) < 1e-9) return '0';
  if (Math.abs(val) < 1e-6) return (val * 1e9).toFixed(1) + 'n';
  if (Math.abs(val) < 1e-3) return (val * 1e6).toFixed(1) + 'u';
  if (Math.abs(val) < 1) return (val * 1e3).toFixed(1) + 'm';
  return val.toFixed(2);
}
