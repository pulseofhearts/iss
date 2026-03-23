# Active Context: CircuitLab - Web Circuit Simulator

## Current State

**Project Status**: ✅ Build successful, fully functional

CircuitLab is a complete modern web-based electronics circuit simulator targeting schools. It runs 100% in the browser with no backend required.

## Recently Completed

- [x] Full project setup: Next.js 16 with static export, Tailwind CSS v4, Zustand
- [x] Component definitions data (`src/data/components.json`) with 20+ component types
- [x] Zustand schematic store with undo/redo, component/wire management
- [x] Zustand simulation store with mode switching, result tracking
- [x] Netlist generator (`src/engine/netlist.js`) — Union-Find node assignment, full SPICE .cir output
- [x] SPICE simulation engine (`src/engine/spice.js`) — ngspice-wasm loader + local fallback solver
- [x] AVR simulation engine (`src/engine/avr.js`) — avr8js wrapper for Arduino
- [x] Schematic canvas (`src/components/Canvas/SchematicCanvas.js`) — HTML5 Canvas with drag, wire, zoom/pan
- [x] Component symbol drawing (`src/components/Canvas/symbols.js`) — 20+ symbol renderers
- [x] Component library panel with search and drag-to-canvas
- [x] Properties panel for selected component editing
- [x] Waveform viewer with multi-channel display, zoom, pan, cursor
- [x] Serial monitor for Arduino output
- [x] Netlist viewer with copy functionality
- [x] Instruments panel (voltmeter, oscilloscope probe, Arduino upload)
- [x] Main page layout with collapsible panels, resizable bottom panel
- [x] Keyboard shortcuts (R, Delete, Ctrl+Z/Y, Space, Ctrl+S/O, ?, Escape)
- [x] Sample schematics: RC circuit, LED+resistor, Arduino blink
- [x] README with full documentation
- [x] Static export build verified

## Current Structure

```
src/
  app/
    layout.js           Root layout (dark theme)
    page.js             Main simulator page
    globals.css         Tailwind CSS styles
  components/
    Canvas/
      SchematicCanvas.js    Canvas-based schematic editor
      symbols.js            Component symbol drawing functions
    Library/
      LibraryPanel.js       Component browser sidebar
    Simulation/
      PropertiesPanel.js    Component property editor
      WaveformViewer.js     Waveform display
      SerialMonitor.js      Arduino serial output
      NetlistViewer.js      SPICE netlist display
    Instruments/
      InstrumentPanel.js    Voltmeter, oscilloscope, signal gen
  engine/
    netlist.js          Schematic JSON → SPICE netlist
    spice.js            ngspice-wasm + local solver
    avr.js              avr8js Arduino wrapper
  data/
    components.json     Component definitions, SPICE models
    samples/            Sample schematic JSONs
  store/
    schematic.js        Zustand schematic state
    simulation.js       Zustand simulation state
public/
  examples/             Downloadable sample schematics
```

## Technical Notes

- Next.js 16 uses Turbopack by default; must use `--webpack` flag for webpack fallback config
- `jsconfig.json` provides `@/*` path alias (replaces removed `tsconfig.json`)
- All canvas/simulation code uses `'use client'` directive
- HTML5 Canvas used instead of react-konva (no SSR issues with canvas)
- ngspice-wasm loaded dynamically; falls back to local solver for basic circuits
- Static export mode via `output: 'export'` in `next.config.mjs`

## Session History

| Date | Changes |
|------|---------|
| 2026-03-23 | Built complete CircuitLab simulator from template |