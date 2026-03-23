'use client';

import React, { useRef, useEffect } from 'react';
import { useSimulationStore } from '@/store/simulation';

export default function SerialMonitor() {
  const scrollRef = useRef(null);
  const serialOutput = useSimulationStore(s => s.serialOutput);
  const clearSerial = useSimulationStore(s => s.clearSerial);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [serialOutput]);

  return (
    <div className="h-full flex flex-col bg-bg-primary">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border">
        <span className="text-[10px] font-medium text-text-secondary uppercase tracking-wider">Serial Monitor</span>
        <button
          onClick={clearSerial}
          className="text-[10px] text-text-secondary hover:text-text-primary px-2 py-0.5 rounded hover:bg-bg-hover"
        >
          Clear
        </button>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-2 font-mono text-xs">
        {serialOutput.length === 0 ? (
          <div className="text-text-secondary text-center py-4">
            No serial output. Upload a .hex file to an Arduino component.
          </div>
        ) : (
          serialOutput.map((entry, i) => (
            <div key={i} className="text-green-400 whitespace-pre-wrap break-all">
              {entry.text}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
