'use client';

import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useSchematicStore } from '@/store/schematic';
import { useSimulationStore } from '@/store/simulation';
import LibraryPanel from '@/components/Library/LibraryPanel';
import PropertiesPanel from '@/components/Simulation/PropertiesPanel';
import WaveformViewer from '@/components/Simulation/WaveformViewer';
import SerialMonitor from '@/components/Simulation/SerialMonitor';
import NetlistViewer from '@/components/Simulation/NetlistViewer';
import InstrumentPanel from '@/components/Instruments/InstrumentPanel';
import sampleRcCircuit from '@/data/samples/rc-circuit.json';
import sampleLedResistor from '@/data/samples/led-resistor.json';
import sampleArduinoBlink from '@/data/samples/arduino-blink.json';

const SchematicCanvas = dynamic(
  () => import('@/components/Canvas/SchematicCanvas'),
  { ssr: false }
);

export default function SimulatorPage() {
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [bottomOpen, setBottomOpen] = useState(true);
  const [bottomTab, setBottomTab] = useState('waveform');
  const [bottomHeight, setBottomHeight] = useState(220);
  const [leftWidth] = useState(240);
  const [rightWidth] = useState(260);
  const [isDraggingSplitter, setIsDraggingSplitter] = useState(false);
  const [showExamples, setShowExamples] = useState(false);

  const loadSchematic = useSchematicStore(s => s.loadSchematic);
  const toJSON = useSchematicStore(s => s.toJSON);
  const simStatus = useSimulationStore(s => s.status);
  const simMode = useSimulationStore(s => s.mode);
  const setSimMode = useSimulationStore(s => s.setMode);

  useEffect(() => {
    const state = useSchematicStore.getState();
    if (state.components.length === 0) {
      loadSchematic(sampleRcCircuit);
    }
  }, []);

  const handleNew = () => {
    if (confirm('Clear current schematic and start fresh?')) {
      loadSchematic({ components: [], wires: [], probes: [] });
      useSimulationStore.getState().setIdle();
    }
  };

  const handleSave = () => {
    const data = JSON.stringify(toJSON(), null, 2);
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
          loadSchematic(data);
          useSimulationStore.getState().setIdle();
        } catch (err) {
          alert('Invalid schematic file');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const loadExample = (data) => {
    loadSchematic(data);
    useSimulationStore.getState().setIdle();
    setShowExamples(false);
  };

  const handleSplitterDrag = useCallback((e) => {
    if (!isDraggingSplitter) return;
    const container = document.getElementById('main-layout');
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const newH = rect.bottom - e.clientY;
    setBottomHeight(Math.max(100, Math.min(newH, rect.height * 0.6)));
  }, [isDraggingSplitter]);

  useEffect(() => {
    if (isDraggingSplitter) {
      const onMove = (e) => handleSplitterDrag(e);
      const onUp = () => setIsDraggingSplitter(false);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      return () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
    }
  }, [isDraggingSplitter, handleSplitterDrag]);

  return (
    <div className="h-screen w-screen flex flex-col bg-bg-primary overflow-hidden">
      {/* Top Bar */}
      <header className="h-10 flex items-center px-3 bg-bg-secondary border-b border-border gap-1 shrink-0">
        <div className="flex items-center gap-2 mr-3">
          <span className="text-accent font-bold text-sm tracking-tight">⚡ CircuitLab</span>
        </div>

        <button onClick={handleNew} className="px-2 py-1 text-xs rounded hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors">
          New
        </button>
        <button onClick={handleOpen} className="px-2 py-1 text-xs rounded hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors">
          Open
        </button>
        <button onClick={handleSave} className="px-2 py-1 text-xs rounded hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors">
          Save
        </button>

        <div className="relative">
          <button
            onClick={() => setShowExamples(!showExamples)}
            className="px-2 py-1 text-xs rounded hover:bg-bg-hover text-text-secondary hover:text-text-primary transition-colors"
          >
            Examples ▾
          </button>
          {showExamples && (
            <div className="absolute top-full left-0 mt-1 w-48 bg-bg-secondary border border-border rounded shadow-xl z-50">
              <button onClick={() => loadExample(sampleRcCircuit)}
                className="w-full text-left px-3 py-2 text-xs hover:bg-bg-hover text-text-primary">
                RC Low-Pass Filter
              </button>
              <button onClick={() => loadExample(sampleLedResistor)}
                className="w-full text-left px-3 py-2 text-xs hover:bg-bg-hover text-text-primary">
                LED + Resistor
              </button>
              <button onClick={() => loadExample(sampleArduinoBlink)}
                className="w-full text-left px-3 py-2 text-xs hover:bg-bg-hover text-text-primary">
                Arduino Blink
              </button>
            </div>
          )}
        </div>

        <div className="w-px h-5 bg-border mx-1" />

        <div className="flex items-center gap-2">
          <select value={simMode} onChange={e => setSimMode(e.target.value)}
            className="bg-bg-tertiary border border-border rounded px-2 py-1 text-xs text-text-secondary">
            <option value="tran">Transient</option>
            <option value="dc">DC Sweep</option>
            <option value="ac">AC Analysis</option>
          </select>
        </div>

        <div className="flex-1" />

        <div className={`text-[10px] font-medium px-2 py-0.5 rounded ${
          simStatus === 'running' ? 'bg-yellow-500/20 text-yellow-400' :
          simStatus === 'done' ? 'bg-green-500/20 text-green-400' :
          simStatus === 'error' ? 'bg-red-500/20 text-red-400' :
          'bg-bg-tertiary text-text-secondary'
        }`}>
          {simStatus === 'idle' ? 'Ready' :
           simStatus === 'running' ? 'Simulating...' :
           simStatus === 'done' ? 'Simulation Complete' :
           'Error'}
        </div>

        <button onClick={() => setLeftOpen(!leftOpen)}
          className={`ml-2 w-6 h-6 rounded text-xs flex items-center justify-center transition-colors ${leftOpen ? 'bg-accent/20 text-accent' : 'hover:bg-bg-hover text-text-secondary'}`}
          title="Toggle Library">
          ☰
        </button>
        <button onClick={() => setRightOpen(!rightOpen)}
          className={`w-6 h-6 rounded text-xs flex items-center justify-center transition-colors ${rightOpen ? 'bg-accent/20 text-accent' : 'hover:bg-bg-hover text-text-secondary'}`}
          title="Toggle Properties">
          ⚙
        </button>
        <button onClick={() => setBottomOpen(!bottomOpen)}
          className={`w-6 h-6 rounded text-xs flex items-center justify-center transition-colors ${bottomOpen ? 'bg-accent/20 text-accent' : 'hover:bg-bg-hover text-text-secondary'}`}
          title="Toggle Bottom Panel">
          ▦
        </button>
      </header>

      {/* Main Layout */}
      <div id="main-layout" className="flex-1 flex overflow-hidden">
        {/* Left Panel */}
        {leftOpen && (
          <div style={{ width: leftWidth }} className="shrink-0">
            <LibraryPanel />
          </div>
        )}

        {/* Center Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Canvas */}
          <div className="flex-1 overflow-hidden">
            <SchematicCanvas />
          </div>

          {/* Bottom Splitter */}
          {bottomOpen && (
            <div
              className="h-1 bg-border hover:bg-accent cursor-row-resize shrink-0"
              onMouseDown={() => setIsDraggingSplitter(true)}
            />
          )}

          {/* Bottom Panel */}
          {bottomOpen && (
            <div style={{ height: bottomHeight }} className="shrink-0 flex flex-col border-t border-border">
              {/* Tabs */}
              <div className="flex items-center bg-bg-secondary border-b border-border shrink-0">
                {[
                  { id: 'waveform', label: 'Waveform' },
                  { id: 'serial', label: 'Serial Monitor' },
                  { id: 'netlist', label: 'Netlist' },
                  { id: 'instruments', label: 'Instruments' },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setBottomTab(tab.id)}
                    className={`px-4 py-1.5 text-xs font-medium transition-colors ${
                      bottomTab === tab.id
                        ? 'text-accent border-b-2 border-accent bg-bg-primary'
                        : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              {/* Tab Content */}
              <div className="flex-1 overflow-hidden">
                {bottomTab === 'waveform' && <WaveformViewer />}
                {bottomTab === 'serial' && <SerialMonitor />}
                {bottomTab === 'netlist' && <NetlistViewer />}
                {bottomTab === 'instruments' && (
                  <div className="h-full overflow-y-auto">
                    <InstrumentPanel />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Panel */}
        {rightOpen && (
          <div style={{ width: rightWidth }} className="shrink-0">
            <PropertiesPanel />
          </div>
        )}
      </div>

      {/* Keyboard shortcuts help overlay - shown on ? key */}
      <KeyboardHelp />
    </div>
  );
}

function KeyboardHelp() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        setShow(prev => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  if (!show) return null;

  const shortcuts = [
    ['R', 'Rotate selected component'],
    ['Delete', 'Delete selected component/wire'],
    ['Ctrl+Z', 'Undo'],
    ['Ctrl+Y', 'Redo'],
    ['Space', 'Run simulation'],
    ['Ctrl+S', 'Save schematic'],
    ['Ctrl+O', 'Open schematic'],
    ['Escape', 'Cancel wire drawing / deselect'],
    ['?', 'Toggle this help'],
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShow(false)}>
      <div className="bg-bg-secondary border border-border rounded-lg p-4 w-80 shadow-xl" onClick={e => e.stopPropagation()}>
        <h3 className="text-sm font-semibold text-text-primary mb-3">Keyboard Shortcuts</h3>
        <div className="space-y-1.5">
          {shortcuts.map(([key, desc]) => (
            <div key={key} className="flex items-center justify-between text-xs">
              <span className="text-text-secondary">{desc}</span>
              <kbd className="px-1.5 py-0.5 bg-bg-tertiary border border-border rounded text-text-primary font-mono text-[10px]">{key}</kbd>
            </div>
          ))}
        </div>
        <button onClick={() => setShow(false)} className="mt-3 w-full px-3 py-1.5 text-xs rounded bg-bg-hover text-text-primary hover:bg-border transition-colors">
          Close
        </button>
      </div>
    </div>
  );
}
