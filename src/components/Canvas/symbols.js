const GRID = 10;

export function snapToGrid(val) {
  return Math.round(val / GRID) * GRID;
}

export function snapPoint(point) {
  return { x: snapToGrid(point.x), y: snapToGrid(point.y) };
}

export function drawResistor(ctx, selected, hovered) {
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(-20, 0);
  ctx.lineTo(-17, -8);
  ctx.lineTo(-11, 8);
  ctx.lineTo(-5, -8);
  ctx.lineTo(1, 8);
  ctx.lineTo(7, -8);
  ctx.lineTo(13, 8);
  ctx.lineTo(16, 0);
  ctx.lineTo(30, 0);
  ctx.strokeStyle = selected ? '#3b82f6' : hovered ? '#60a5fa' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawCapacitor(ctx, selected) {
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-5, 0);
  ctx.moveTo(-5, -12);
  ctx.lineTo(-5, 12);
  ctx.moveTo(5, -12);
  ctx.lineTo(5, 12);
  ctx.moveTo(5, 0);
  ctx.lineTo(20, 0);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawInductor(ctx, selected) {
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(-22, 0);
  ctx.bezierCurveTo(-22, -12, -14, -12, -14, 0);
  ctx.bezierCurveTo(-14, -12, -6, -12, -6, 0);
  ctx.bezierCurveTo(-6, -12, 2, -12, 2, 0);
  ctx.bezierCurveTo(2, -12, 10, -12, 10, 0);
  ctx.moveTo(10, 0);
  ctx.lineTo(30, 0);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawDCSource(ctx, selected) {
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(0, -15);
  ctx.moveTo(0, 15);
  ctx.lineTo(0, 30);
  ctx.stroke();

  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('+', 0, -6);
  ctx.fillText('−', 0, 6);
}

export function drawACSource(ctx, selected) {
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(0, -15);
  ctx.moveTo(0, 15);
  ctx.lineTo(0, 30);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-8, 0);
  for (let x = -8; x <= 8; x += 0.5) {
    ctx.lineTo(x, 6 * Math.sin((x / 8) * Math.PI));
  }
  ctx.strokeStyle = selected ? '#3b82f6' : '#60a5fa';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawPulseSource(ctx, selected) {
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(0, -15);
  ctx.moveTo(0, 15);
  ctx.lineTo(0, 30);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-8, 4);
  ctx.lineTo(-8, -4);
  ctx.lineTo(-2, -4);
  ctx.lineTo(-2, 4);
  ctx.lineTo(4, 4);
  ctx.lineTo(4, -4);
  ctx.lineTo(8, -4);
  ctx.strokeStyle = selected ? '#3b82f6' : '#60a5fa';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawGround(ctx, selected) {
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(0, 0);
  ctx.moveTo(-10, 0);
  ctx.lineTo(10, 0);
  ctx.moveTo(-6, 5);
  ctx.lineTo(6, 5);
  ctx.moveTo(-3, 10);
  ctx.lineTo(3, 10);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawDiode(ctx, selected) {
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-10, 0);
  ctx.moveTo(10, 0);
  ctx.lineTo(20, 0);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.lineTo(10, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(10, -10);
  ctx.lineTo(10, 10);
  ctx.stroke();
}

export function drawLED(ctx, selected) {
  drawDiode(ctx, selected);

  ctx.beginPath();
  ctx.moveTo(8, -14);
  ctx.lineTo(16, -22);
  ctx.moveTo(12, -22);
  ctx.lineTo(16, -22);
  ctx.lineTo(12, -18);
  ctx.moveTo(14, -12);
  ctx.lineTo(22, -20);
  ctx.moveTo(18, -20);
  ctx.lineTo(22, -20);
  ctx.lineTo(18, -16);
  ctx.strokeStyle = '#f472b6';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawZener(ctx, selected) {
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-10, 0);
  ctx.moveTo(10, 0);
  ctx.lineTo(20, 0);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.lineTo(10, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(10, -12);
  ctx.lineTo(10, 12);
  ctx.moveTo(6, -12);
  ctx.lineTo(10, -12);
  ctx.moveTo(10, 12);
  ctx.lineTo(14, 12);
  ctx.stroke();
}

export function drawNPN(ctx, selected) {
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(-10, 0);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-10, -15);
  ctx.lineTo(-10, 15);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-10, -5);
  ctx.lineTo(20, -20);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-10, 5);
  ctx.lineTo(20, 20);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(14, -14);
  ctx.lineTo(20, -20);
  ctx.lineTo(14, -17);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawPNP(ctx, selected) {
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(-10, 0);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-10, -15);
  ctx.lineTo(-10, 15);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-10, -5);
  ctx.lineTo(20, -20);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-10, 5);
  ctx.lineTo(20, 20);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-4, 14);
  ctx.lineTo(-10, 20);
  ctx.lineTo(-7, 14);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawNMOS(ctx, selected) {
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(-10, 0);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-10, -15);
  ctx.lineTo(-10, 15);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-6, -12);
  ctx.lineTo(-6, -4);
  ctx.lineTo(20, -4);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-6, 4);
  ctx.lineTo(-6, 12);
  ctx.lineTo(20, 12);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(20, 0);
  ctx.lineTo(20, -4);
  ctx.moveTo(20, 0);
  ctx.lineTo(20, 12);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(20, 4);
  ctx.lineTo(14, 4);
  ctx.stroke();
}

export function drawPMOS(ctx, selected) {
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(-10, 0);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-10, -15);
  ctx.lineTo(-10, 15);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-6, -12);
  ctx.lineTo(-6, -4);
  ctx.lineTo(20, -4);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-6, 4);
  ctx.lineTo(-6, 12);
  ctx.lineTo(20, 12);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(20, 0);
  ctx.lineTo(20, -4);
  ctx.moveTo(20, 0);
  ctx.lineTo(20, 12);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(14, -10);
  ctx.lineTo(14, 10);
  ctx.moveTo(14, 0);
  ctx.lineTo(20, 0);
  ctx.stroke();
}

export function drawGate(ctx, type, selected) {
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;

  if (type === 'not_gate') {
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.lineTo(-15, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-15, -12);
    ctx.lineTo(15, 0);
    ctx.lineTo(-15, 12);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(18, 0, 3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(21, 0);
    ctx.lineTo(30, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-30, -10);
    ctx.lineTo(-10, -10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-30, 10);
    ctx.lineTo(-10, 10);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-10, -15);
    ctx.lineTo(-10, 15);
    ctx.lineTo(10, 15);
    ctx.quadraticCurveTo(25, 15, 25, 0);
    ctx.quadraticCurveTo(25, -15, 10, -15);
    ctx.lineTo(-10, -15);
    ctx.stroke();

    if (type === 'nand_gate' || type === 'nor_gate') {
      ctx.beginPath();
      ctx.arc(28, 0, 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(31, 0);
      ctx.lineTo(40, 0);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(25, 0);
      ctx.lineTo(40, 0);
      ctx.stroke();
    }

    ctx.font = '8px monospace';
    ctx.fillStyle = selected ? '#3b82f6' : '#9ca3af';
    ctx.textAlign = 'center';
    const labels = {
      and_gate: '&',
      or_gate: '≥1',
      nand_gate: '&',
      nor_gate: '≥1',
      xor_gate: '=1',
    };
    ctx.fillText(labels[type] || '', 0, 4);
  }
}

export function drawOpAmp(ctx, selected) {
  ctx.beginPath();
  ctx.moveTo(-40, -20);
  ctx.lineTo(-15, -20);
  ctx.lineTo(-15, 20);
  ctx.lineTo(-40, 20);
  ctx.closePath();
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(40, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-40, -15);
  ctx.lineTo(-50, -15);
  ctx.moveTo(-40, 15);
  ctx.lineTo(-50, 15);
  ctx.stroke();

  ctx.font = '10px monospace';
  ctx.fillStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.textAlign = 'center';
  ctx.fillText('+', -30, -8);
  ctx.fillText('−', -30, 10);
}

export function drawIC8(ctx, selected) {
  ctx.beginPath();
  ctx.rect(-40, -35, 80, 70);
  ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = '10px monospace';
  ctx.fillStyle = selected ? '#3b82f6' : '#e4e6eb';
  ctx.textAlign = 'left';
  ctx.fillText('555', -15, 5);
}

export function drawArduinoUno(ctx, selected) {
  ctx.beginPath();
  ctx.roundRect(-55, -55, 110, 110, 8);
  ctx.strokeStyle = selected ? '#3b82f6' : '#00878e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#005f63';
  ctx.fill();

  ctx.font = 'bold 10px monospace';
  ctx.fillStyle = '#e4e6eb';
  ctx.textAlign = 'center';
  ctx.fillText('Arduino', 0, -5);
  ctx.fillText('Uno', 0, 8);

  ctx.font = '7px monospace';
  ctx.fillStyle = '#9ca3af';
  ctx.textAlign = 'left';
  const leftPins = ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7'];
  leftPins.forEach((p, i) => {
    ctx.fillText(p, -52, -38 + i * 10);
  });
  ctx.textAlign = 'right';
  const rightPins = ['D8', 'D9', 'D10', 'D11', 'D12', 'D13', '5V', 'GND'];
  rightPins.forEach((p, i) => {
    ctx.fillText(p, 52, -38 + i * 10);
  });
}

export function drawProbe(ctx) {
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#f472b6';
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(0, 16);
  ctx.lineTo(-4, 20);
  ctx.lineTo(4, 20);
  ctx.lineTo(0, 16);
  ctx.fillStyle = '#f472b6';
  ctx.fill();
}

export function drawComponentSymbol(ctx, symbolType, selected, hovered) {
  switch (symbolType) {
    case 'resistor': drawResistor(ctx, selected, hovered); break;
    case 'capacitor': drawCapacitor(ctx, selected); break;
    case 'inductor': drawInductor(ctx, selected); break;
    case 'dc_source': drawDCSource(ctx, selected); break;
    case 'ac_source': drawACSource(ctx, selected); break;
    case 'pulse_source': drawPulseSource(ctx, selected); break;
    case 'ground': drawGround(ctx, selected); break;
    case 'diode': drawDiode(ctx, selected); break;
    case 'led': drawLED(ctx, selected); break;
    case 'zener': drawZener(ctx, selected); break;
    case 'npn': drawNPN(ctx, selected); break;
    case 'pnp': drawPNP(ctx, selected); break;
    case 'nmos': drawNMOS(ctx, selected); break;
    case 'pmos': drawPMOS(ctx, selected); break;
    case 'opamp': drawOpAmp(ctx, selected); break;
    case 'ic8': drawIC8(ctx, selected); break;
    case 'arduino_uno': drawArduinoUno(ctx, selected); break;
    case 'and_gate':
    case 'or_gate':
    case 'not_gate':
    case 'nand_gate':
    case 'nor_gate':
    case 'xor_gate':
      drawGate(ctx, symbolType, selected);
      break;
    default:
      ctx.beginPath();
      ctx.rect(-15, -15, 30, 30);
      ctx.strokeStyle = selected ? '#3b82f6' : '#e4e6eb';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '8px monospace';
      ctx.fillStyle = '#9ca3af';
      ctx.textAlign = 'center';
      ctx.fillText('?', 0, 4);
  }
}
