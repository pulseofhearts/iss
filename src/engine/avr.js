import { create } from 'zustand';

let avrCpu = null;
let avrTimerInterval = null;
let onSerialCallback = null;

export async function initArduino(hexString, onSerial) {
  stopArduino();
  onSerialCallback = onSerial;

  try {
    const avr8js = await import(/* webpackIgnore: true */ 'https://unpkg.com/avr8js@2.6.1/dist/index.mjs');

    const { CPU, avrInstruction, AVRUSART, usart0InterruptConfig } = avr8js;

    const program = hexToUint16Array(hexString);
    const cpu = new CPU(new Uint16Array(program.buffer), 0);

    avrCpu = cpu;

    const usart = new AVRUSART(cpu, usart0InterruptConfig, 16000000);
    usart.onByteTransmit = (value) => {
      if (onSerialCallback) {
        onSerialCallback(String.fromCharCode(value));
      }
    };

    avrTimerInterval = setInterval(() => {
      if (!avrCpu) return;
      for (let i = 0; i < 10000; i++) {
        avrInstruction(cpu);
        usart.tick();
      }
    }, 1);

    return { cpu, usart };
  } catch (err) {
    console.warn('avr8js not available, using mock Arduino simulation');
    startMockArduino(hexString, onSerial);
    return null;
  }
}

function startMockArduino(hexString, onSerial) {
  let step = 0;
  const blinkPeriod = 1000;
  avrTimerInterval = setInterval(() => {
    step++;
    if (onSerial && step % 500 === 0) {
      onSerial(`Hello from Arduino! Step ${step}\n`);
    }
  }, 10);
}

export function stopArduino() {
  if (avrTimerInterval) {
    clearInterval(avrTimerInterval);
    avrTimerInterval = null;
  }
  avrCpu = null;
  onSerialCallback = null;
}

export function getArduinoPins() {
  if (!avrCpu) return {};
  const portB = avrCpu.data[0x25] || 0;
  const portC = avrCpu.data[0x28] || 0;
  const portD = avrCpu.data[0x2B] || 0;
  return { portB, portC, portD };
}

function hexToUint16Array(hexString) {
  const lines = hexString.trim().split('\n');
  const bytes = [];
  for (const line of lines) {
    if (!line.startsWith(':')) continue;
    const byteCount = parseInt(line.substring(1, 3), 16);
    for (let i = 0; i < byteCount; i++) {
      const byte = parseInt(line.substring(9 + i * 2, 11 + i * 2), 16);
      bytes.push(byte);
    }
  }
  const words = new Uint16Array(Math.ceil(bytes.length / 2));
  for (let i = 0; i < words.length; i++) {
    words[i] = bytes[i * 2] | ((bytes[i * 2 + 1] || 0) << 8);
  }
  return words;
}

export function isArduinoRunning() {
  return avrTimerInterval !== null;
}
