'use client';

import React, { useState } from 'react';
import componentsData from '@/data/components.json';

export default function LibraryPanel() {
  const [search, setSearch] = useState('');
  const [expandedCat, setExpandedCat] = useState(null);

  const filtered = componentsData.categories.map(cat => ({
    ...cat,
    components: cat.components.filter(c =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.type.toLowerCase().includes(search.toLowerCase())
    ),
  })).filter(cat => cat.components.length > 0);

  const handleDragStart = (e, comp) => {
    e.dataTransfer.setData('application/json', JSON.stringify({
      type: comp.type,
      def: comp,
    }));
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div className="h-full flex flex-col bg-bg-secondary border-r border-border">
      <div className="p-3 border-b border-border">
        <h2 className="text-sm font-semibold text-text-primary mb-2">Component Library</h2>
        <input
          type="text"
          placeholder="Search components..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full px-2 py-1.5 text-xs bg-bg-tertiary border border-border rounded text-text-primary placeholder-text-secondary"
        />
      </div>
      <div className="flex-1 overflow-y-auto">
        {(search ? filtered : componentsData.categories).map((cat, ci) => (
          <div key={ci}>
            <button
              className="w-full px-3 py-2 flex items-center gap-2 text-xs font-medium text-text-secondary hover:bg-bg-hover hover:text-text-primary transition-colors"
              onClick={() => setExpandedCat(expandedCat === ci ? null : ci)}
            >
              <span className="w-5 text-center font-mono text-[10px]">{cat.icon}</span>
              <span className="flex-1 text-left">{cat.name}</span>
              <span className="text-[10px]">{expandedCat === ci || search ? '▾' : '▸'}</span>
            </button>
            {(expandedCat === ci || search) && cat.components.map((comp, j) => (
              <div
                key={j}
                draggable
                onDragStart={(e) => handleDragStart(e, comp)}
                className="px-3 pl-10 py-1.5 text-xs text-text-primary hover:bg-bg-hover cursor-grab active:cursor-grabbing flex items-center gap-2 transition-colors"
              >
                <ComponentIcon symbol={comp.symbol} />
                <div>
                  <div className="font-medium">{comp.name}</div>
                  {comp.defaultValue && (
                    <div className="text-[10px] text-text-secondary">{comp.defaultValue}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function ComponentIcon({ symbol }) {
  const icons = {
    resistor: '⏛',
    capacitor: '⊣⊢',
    inductor: '⌇',
    dc_source: '⊕',
    ac_source: '∿',
    pulse_source: '⊓',
    ground: '⏚',
    diode: '▷|',
    led: '💡',
    zener: '▷|̄',
    npn: '⎔',
    pnp: '⎔',
    nmos: '⊤',
    pmos: '⊥',
    and_gate: '&',
    or_gate: '≥1',
    not_gate: '1',
    nand_gate: '&̄',
    nor_gate: '≥̄1',
    xor_gate: '=1',
    opamp: '▷',
    ic8: '⊞',
    arduino_uno: 'µC',
  };
  return (
    <span className="w-6 text-center text-[10px] text-text-secondary font-mono">
      {icons[symbol] || '?'}
    </span>
  );
}
