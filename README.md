# CircuitLab - Web Circuit Simulator

A modern, browser-based electronics circuit simulator built with Next.js. No backend required — runs 100% in the browser.

## Features

- **Schematic Editor**: Drag-and-drop component placement with grid snapping, wire drawing, undo/redo
- **Component Library**: Resistors, capacitors, inductors, voltage sources, diodes, LEDs, transistors, logic gates, ICs, Arduino Uno
- **SPICE Simulation**: Transient, DC sweep, and AC analysis using ngspice-wasm (with built-in local fallback solver)
- **Waveform Viewer**: Multi-channel canvas-based waveform display with zoom, pan, and cursor
- **Virtual Instruments**: Oscilloscope probe, voltmeter readings, signal generator info
- **Arduino Simulation**: Upload .hex files, view serial output
- **Save/Load**: Export schematics as JSON files, auto-saves to localStorage

## Quick Start

```bash
# Install dependencies
bun install

# Run development server (uses --webpack for fallback config)
bun dev

# Build for production (static export to /out directory)
bun build
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

The build produces a fully static site in the `/out` directory — can be served by any static file server or wrapped with Tauri for desktop use.

## How to Use

1. **Place Components**: Drag components from the left library panel onto the canvas
2. **Draw Wires**: Click a pin (yellow dot) to start a wire, click another pin or point to connect
3. **Select & Edit**: Click a component to select it, edit properties in the right panel
4. **Rotate/Delete**: Press `R` to rotate, `Delete` to remove selected component
5. **Simulate**: Click the ▶ Run button or press Space to run SPICE simulation
6. **View Results**: Switch between Waveform, Serial Monitor, Netlist, and Instruments tabs

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `R` | Rotate selected component |
| `Delete` | Delete selected component/wire |
| `Ctrl+Z` | Undo |
| `Ctrl+Y` | Redo |
| `Space` | Run simulation |
| `Ctrl+S` | Save schematic |
| `Ctrl+O` | Open schematic |
| `Escape` | Cancel wire drawing / deselect |
| `?` | Show keyboard shortcuts help |

## How Simulation Works

1. **Netlist Generation** (`src/engine/netlist.js`): Converts the schematic JSON into a SPICE `.cir` netlist
   - Uses Union-Find algorithm to assign node IDs to electrically connected wire segments
   - Ground node is always node 0
   - Appends analysis commands (`.tran`, `.dc`, `.ac`) based on selected mode
   - Appends `.model` lines for semiconductor devices

2. **SPICE Simulation** (`src/engine/spice.js`): Runs the netlist
   - Attempts to load ngspice-wasm from CDN for full SPICE accuracy
   - Falls back to a built-in local solver for basic RC/RL/transient analysis
   - Parses output into `{ time, nodes, currents }` arrays

3. **Waveform Display** (`src/components/Simulation/WaveformViewer.js`): Canvas-based plotting
   - Multi-channel display with distinct colors
   - Zoom, pan, and cursor with value readout

## Architecture

```
src/
  app/
    layout.js           Root layout (dark theme)
    page.js             Main simulator page (full-screen, no layout chrome)
  components/
    Canvas/
      SchematicCanvas.js    Canvas-based schematic editor (HTML5 Canvas)
      symbols.js            Component symbol drawing functions
    Library/
      LibraryPanel.js       Component browser sidebar
    Simulation/
      PropertiesPanel.js    Selected component property editor
      WaveformViewer.js     Waveform display panel
      SerialMonitor.js      Arduino serial output
      NetlistViewer.js      Generated SPICE netlist display
    Instruments/
      InstrumentPanel.js    Voltmeter, oscilloscope probe, signal gen info
  engine/
    netlist.js          Schematic JSON → SPICE netlist generator
    spice.js            ngspice-wasm wrapper + local solver
    avr.js              avr8js Arduino simulation wrapper
  data/
    components.json     All component definitions, SPICE models, pin layouts
    samples/            Sample schematic JSON files
  store/
    schematic.js        Zustand schematic state (components, wires, undo/redo)
    simulation.js       Zustand simulation state (mode, status, results)
```

## Adding New Components

Edit `src/data/components.json`. Each component needs:

```json
{
  "type": "my_component",
  "name": "My Component",
  "prefix": "X",
  "defaultValue": "default_value",
  "spiceTemplate": "X{id} {n1} {n2} {model}",
  "model": ".model MYMODEL ...",
  "pins": [
    { "name": "pin1", "x": -30, "y": 0 },
    { "name": "pin2", "x": 30, "y": 0 }
  ],
  "symbol": "my_symbol"
}
```

Then add a drawing function in `src/components/Canvas/symbols.js` and handle it in `src/engine/netlist.js` generateNetlist() switch statement.

## Sample Circuits

- `rc-circuit.json` — RC low-pass filter (AC source + resistor + capacitor)
- `led-resistor.json` — LED with current-limiting resistor (DC source + resistor + LED)
- `arduino-blink.json` — Arduino Uno with LED on pin D13

## Tech Stack

- **Next.js 16** (App Router) with static export
- **Tailwind CSS v4** for styling
- **Zustand** for state management
- **HTML5 Canvas** for schematic rendering
- **ngspice-wasm** for SPICE simulation (with local fallback)
- **avr8js** for Arduino/ATmega328P simulation

## License

MIT
