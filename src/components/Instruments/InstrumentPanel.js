'use client';

import React, { useState } from 'react';
import { useSimulationStore } from '@/store/simulation';
import { useSchematicStore } from '@/store/schematic';

export default function InstrumentPanel() {
  const simResult = useSimulationStore(s => s.result);
  const status = useSimulationStore(s => s.status);
  const components = useSchematicStore(s => s.components);
  const [selectedProbe, setSelectedProbe] = useState('');

  const dcSources = components.filter(c => c.type === 'dc_source' || c.type === 'ac_source');

  return (
    <div className="p-3 space-y-3">
      <div className="text-[10px] font-medium text-text-secondary uppercase tracking-wider">Instruments</div>

      <div className="bg-bg-tertiary rounded p-2">
        <div className="text-xs font-medium text-text-primary mb-2">Voltmeter</div>
        {status === 'done' && simResult ? (
          <div className="space-y-1">
            {Object.entries(simResult.nodes).slice(0, 6).map(([name, data]) => {
              const lastVal = data[data.length - 1] || 0;
              return (
                <div key={name} className="flex items-center justify-between text-xs">
                  <span className="text-text-secondary">{name}</span>
                  <span className="font-mono text-green-400">{lastVal.toFixed(4)} V</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-[10px] text-text-secondary">Run simulation to see readings</div>
        )}
      </div>

      <div className="bg-bg-tertiary rounded p-2">
        <div className="text-xs font-medium text-text-primary mb-2">Oscilloscope Probe</div>
        <select
          value={selectedProbe}
          onChange={e => setSelectedProbe(e.target.value)}
          className="w-full text-xs bg-bg-primary border border-border rounded px-2 py-1 text-text-primary"
        >
          <option value="">Select a node...</option>
          {status === 'done' && simResult && Object.keys(simResult.nodes).map(n => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
        {selectedProbe && status === 'done' && simResult && simResult.nodes[selectedProbe] && (
          <div className="mt-2 space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-text-secondary">Min:</span>
              <span className="font-mono text-text-primary">
                {Math.min(...simResult.nodes[selectedProbe]).toFixed(4)} V
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Max:</span>
              <span className="font-mono text-text-primary">
                {Math.max(...simResult.nodes[selectedProbe]).toFixed(4)} V
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Vpp:</span>
              <span className="font-mono text-text-primary">
                {(Math.max(...simResult.nodes[selectedProbe]) - Math.min(...simResult.nodes[selectedProbe])).toFixed(4)} V
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="bg-bg-tertiary rounded p-2">
        <div className="text-xs font-medium text-text-primary mb-2">Signal Generator</div>
        <div className="text-[10px] text-text-secondary">
          Place AC Voltage or Pulse Source components from the library. Configure frequency, amplitude, and waveform in the properties panel.
        </div>
      </div>

      <div className="bg-bg-tertiary rounded p-2">
        <div className="text-xs font-medium text-text-primary mb-2">Arduino Upload</div>
        <ArduinoUpload />
      </div>
    </div>
  );
}

function ArduinoUpload() {
  const arduinoHex = useSimulationStore(s => s.arduinoHex);
  const setArduinoHex = useSimulationStore(s => s.setArduinoHex);
  const appendSerial = useSimulationStore(s => s.appendSerial);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setArduinoHex(ev.target.result);
      appendSerial(`[System] Loaded ${file.name}\n`);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-2">
      <input
        type="file"
        accept=".hex"
        onChange={handleFileUpload}
        className="text-[10px] text-text-secondary file:mr-2 file:px-2 file:py-1 file:rounded file:border-0 file:bg-bg-hover file:text-text-primary file:text-[10px] file:cursor-pointer"
      />
      {arduinoHex && (
        <div className="text-[10px] text-green-400">Hex loaded ({arduinoHex.length} bytes)</div>
      )}
      <textarea
        value={arduinoHex}
        onChange={e => setArduinoHex(e.target.value)}
        placeholder="Or paste .hex content here..."
        className="w-full h-16 text-[10px] font-mono bg-bg-primary border border-border rounded p-1.5 text-text-primary placeholder-text-secondary resize-none"
      />
    </div>
  );
}
