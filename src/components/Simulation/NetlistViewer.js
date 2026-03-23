'use client';

import React, { useState } from 'react';
import { useSimulationStore } from '@/store/simulation';

export default function NetlistViewer() {
  const netlist = useSimulationStore(s => s.netlist);
  const errorMessage = useSimulationStore(s => s.errorMessage);
  const status = useSimulationStore(s => s.status);

  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(netlist).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="h-full flex flex-col bg-bg-primary">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border">
        <span className="text-[10px] font-medium text-text-secondary uppercase tracking-wider">SPICE Netlist</span>
        <div className="flex items-center gap-2">
          {status === 'error' && (
            <span className="text-[10px] text-red-400 font-medium">Error</span>
          )}
          <button
            onClick={handleCopy}
            className="text-[10px] text-text-secondary hover:text-text-primary px-2 py-0.5 rounded hover:bg-bg-hover"
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>

      {status === 'error' && errorMessage && (
        <div className="px-3 py-2 bg-red-900/30 border-b border-red-800/50">
          <div className="text-xs text-red-400 font-medium">Error</div>
          <div className="text-[11px] text-red-300 mt-1">{errorMessage}</div>
        </div>
      )}

      <div className="flex-1 overflow-auto p-2">
        {netlist ? (
          <pre className="font-mono text-[11px] text-text-primary whitespace-pre-wrap">{netlist}</pre>
        ) : (
          <div className="text-text-secondary text-xs text-center py-4">
            No netlist generated yet. Run a simulation to see the SPICE netlist.
          </div>
        )}
      </div>
    </div>
  );
}
