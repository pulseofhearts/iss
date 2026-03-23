'use client';

import React, { useState } from 'react';
import { useSchematicStore } from '@/store/schematic';
import { useSimulationStore } from '@/store/simulation';

export default function PropertiesPanel() {
  const components = useSchematicStore(s => s.components);
  const selectedId = useSchematicStore(s => s.selectedId);
  const updateComponent = useSchematicStore(s => s.updateComponent);
  const rotateComponent = useSchematicStore(s => s.rotateComponent);
  const removeComponent = useSchematicStore(s => s.removeComponent);

  const comp = components.find(c => c.id === selectedId);

  if (!comp) {
    return (
      <div className="h-full flex flex-col bg-bg-secondary border-l border-border">
        <div className="p-3 border-b border-border">
          <h2 className="text-sm font-semibold text-text-primary">Properties</h2>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <p className="text-xs text-text-secondary text-center">
            Select a component on the canvas to edit its properties.
          </p>
        </div>
      </div>
    );
  }

  const handleLabelChange = (e) => {
    updateComponent(comp.id, { label: e.target.value });
  };

  const handleValueChange = (e) => {
    updateComponent(comp.id, { value: e.target.value });
  };

  const handleRotationChange = (deg) => {
    updateComponent(comp.id, { rotation: deg });
  };

  return (
    <div className="h-full flex flex-col bg-bg-secondary border-l border-border">
      <div className="p-3 border-b border-border">
        <h2 className="text-sm font-semibold text-text-primary">Properties</h2>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        <div>
          <div className="text-[10px] font-medium text-text-secondary uppercase tracking-wider mb-1">Type</div>
          <div className="text-sm text-text-primary font-medium">{comp.def?.name || comp.type}</div>
        </div>

        <div>
          <label className="text-[10px] font-medium text-text-secondary uppercase tracking-wider block mb-1">Label</label>
          <input
            type="text"
            value={comp.label}
            onChange={handleLabelChange}
            className="w-full px-2 py-1.5 text-sm bg-bg-tertiary border border-border rounded text-text-primary"
          />
        </div>

        {comp.type !== 'ground' && comp.type !== 'arduino_uno' && (
          <div>
            <label className="text-[10px] font-medium text-text-secondary uppercase tracking-wider block mb-1">Value</label>
            <input
              type="text"
              value={comp.value}
              onChange={handleValueChange}
              className="w-full px-2 py-1.5 text-sm bg-bg-tertiary border border-border rounded text-text-primary"
              placeholder={comp.def?.defaultValue || 'Enter value'}
            />
            {comp.def?.defaultValue && (
              <div className="text-[10px] text-text-secondary mt-1">Default: {comp.def.defaultValue}</div>
            )}
          </div>
        )}

        <div>
          <label className="text-[10px] font-medium text-text-secondary uppercase tracking-wider block mb-1">Rotation</label>
          <div className="flex gap-1">
            {[0, 90, 180, 270].map(deg => (
              <button
                key={deg}
                onClick={() => handleRotationChange(deg)}
                className={`flex-1 px-2 py-1 text-xs rounded ${
                  comp.rotation === deg
                    ? 'bg-accent text-white'
                    : 'bg-bg-tertiary text-text-secondary hover:bg-bg-hover'
                }`}
              >
                {deg}°
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[10px] font-medium text-text-secondary uppercase tracking-wider block mb-1">Position</label>
          <div className="flex gap-2">
            <div className="flex-1">
              <span className="text-[10px] text-text-secondary">X:</span>
              <span className="text-xs text-text-primary ml-1">{comp.x.toFixed(0)}</span>
            </div>
            <div className="flex-1">
              <span className="text-[10px] text-text-secondary">Y:</span>
              <span className="text-xs text-text-primary ml-1">{comp.y.toFixed(0)}</span>
            </div>
          </div>
        </div>

        {comp.pins && comp.pins.length > 0 && (
          <div>
            <label className="text-[10px] font-medium text-text-secondary uppercase tracking-wider block mb-1">Pins</label>
            <div className="space-y-1">
              {comp.pins.map((pin, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span className={`w-2 h-2 rounded-full ${pin.wireId ? 'bg-green-400' : 'bg-gray-500'}`} />
                  <span className="text-text-primary">{pin.name}</span>
                  {pin.wireId && <span className="text-[10px] text-green-400">connected</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-border space-y-2">
          <button
            onClick={() => rotateComponent(comp.id)}
            className="w-full px-3 py-1.5 text-xs rounded bg-bg-tertiary text-text-secondary hover:bg-bg-hover hover:text-text-primary transition-colors"
          >
            Rotate 90° (R)
          </button>
          <button
            onClick={() => removeComponent(comp.id)}
            className="w-full px-3 py-1.5 text-xs rounded bg-red-600/20 text-red-400 hover:bg-red-600/30 transition-colors"
          >
            Delete Component
          </button>
        </div>
      </div>
    </div>
  );
}
