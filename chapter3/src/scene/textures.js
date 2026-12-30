import * as THREE from 'three';

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureTexture(canvas, { repeatX = 1, repeatY = 1, isColor = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Veined warm ivory Makrana marble with subtle brass inlay grid.
 */
export function createMarbleTextures({ repeat = 6, withInlay = true } = {}) {
  const size = 512;
  const { canvas: cColor, ctx } = makeCanvas(size, size);
  const { canvas: cRough, ctx: rCtx } = makeCanvas(size, size);
  const { canvas: cBump, ctx: bCtx } = makeCanvas(size, size);
  const rand = seededRandom(1042);

  // Base warm ivory gradient
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#efe5d2');
  grad.addColorStop(0.5, '#e8dac2');
  grad.addColorStop(1, '#f2e8d7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#383838'; // glossy polished marble base
  rCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);

  // Soft cloudy patches
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 40 + rand() * 110;
    const cg = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = rand() > 0.5 ? 'rgba(210, 190, 160, 0.14)' : 'rgba(255, 250, 240, 0.14)';
    cg.addColorStop(0, tone);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Organic warm grey & faint gold veins
  for (let v = 0; v < 26; v++) {
    let x = rand() * size;
    let y = rand() * size;
    const gold = v % 7 === 0;
    ctx.strokeStyle = gold
      ? `rgba(196, 158, 92, ${0.14 + rand() * 0.14})`
      : `rgba(142, 126, 108, ${0.08 + rand() * 0.14})`;
    ctx.lineWidth = gold ? 0.9 + rand() * 1.4 : 0.6 + rand() * 2.4;

    rCtx.strokeStyle = 'rgba(110, 110, 110, 0.28)';
    rCtx.lineWidth = ctx.lineWidth * 1.4;

    ctx.beginPath();
    rCtx.beginPath();
    ctx.moveTo(x, y);
    rCtx.moveTo(x, y);
    const steps = 16 + Math.floor(rand() * 18);
    const driftX = (rand() - 0.5) * 2.2;
    const driftY = 0.6 + rand() * 1.4;
    for (let s = 0; s < steps; s++) {
      x += (rand() - 0.5) * 26 + driftX * 8;
      y += driftY * 14 + (rand() - 0.5) * 14;
      ctx.lineTo(x, y);
      rCtx.lineTo(x, y);
    }
    ctx.stroke();
    rCtx.stroke();
  }

  if (withInlay) {
    // Subtle tile seam + warm brass corner diamonds
    ctx.strokeStyle = 'rgba(130, 108, 82, 0.34)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, size - 3, size - 3);
    ctx.beginPath();
    ctx.moveTo(size / 2, 0); ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2); ctx.lineTo(size, size / 2);
    ctx.stroke();

    bCtx.strokeStyle = '#333333';
    bCtx.lineWidth = 4;
    bCtx.strokeRect(2, 2, size - 4, size - 4);
    bCtx.beginPath();
    bCtx.moveTo(size / 2, 0); bCtx.lineTo(size / 2, size);
    bCtx.moveTo(0, size / 2); bCtx.lineTo(size, size / 2);
    bCtx.stroke();

    // Inner brass hairline border inside each tile quadrant
    const drawDiamond = (cx, cy, rad) => {
      ctx.fillStyle = 'rgba(202, 162, 74, 0.58)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - rad);
      ctx.lineTo(cx + rad, cy);
      ctx.lineTo(cx, cy + rad);
      ctx.lineTo(cx - rad, cy);
      ctx.closePath();
      ctx.fill();

      rCtx.fillStyle = '#1f1f1f';
      rCtx.beginPath();
      rCtx.moveTo(cx, cy - rad);
      rCtx.lineTo(cx + rad, cy);
      rCtx.lineTo(cx, cy + rad);
      rCtx.lineTo(cx - rad, cy);
      rCtx.closePath();
      rCtx.fill();
    };

    drawDiamond(0, 0, 18);
    drawDiamond(size, 0, 18);
    drawDiamond(0, size, 18);
    drawDiamond(size, size, 18);
    drawDiamond(size / 2, size / 2, 14);
    drawDiamond(size / 2, 0, 12);
    drawDiamond(size / 2, size, 12);
    drawDiamond(0, size / 2, 12);
    drawDiamond(size, size / 2, 12);
  }

  return {
    map: configureTexture(cColor, { repeatX: repeat, repeatY: repeat, isColor: true }),
    roughnessMap: configureTexture(cRough, { repeatX: repeat, repeatY: repeat, isColor: false }),
    bumpMap: configureTexture(cBump, { repeatX: repeat, repeatY: repeat, isColor: false }),
  };
}

/**
 * Carved Rajasthani warm sandstone texture for colonnade, pillars & arch.
 */
export function createSandstoneTextures({ repeatX = 2, repeatY = 2 } = {}) {
  const size = 512;
  const { canvas: cColor, ctx } = makeCanvas(size, size);
  const { canvas: cBump, ctx: bCtx } = makeCanvas(size, size);
  const rand = seededRandom(7731);

  ctx.fillStyle = '#c8a57d';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle horizontal sedimentary strata
  for (let y = 0; y < size; y += 2) {
    const shade = Math.floor((rand() - 0.5) * 18);
    const r = Math.min(255, Math.max(0, 200 + shade));
    const g = Math.min(255, Math.max(0, 165 + shade * 0.85));
    const b = Math.min(255, Math.max(0, 126 + shade * 0.7));
    ctx.fillStyle = `rgba(${r},${g},${b},0.35)`;
    ctx.fillRect(0, y, size, 2);
  }

  // Fine mineral grain
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const light = rand() > 0.5;
    ctx.fillStyle = light ? 'rgba(244, 224, 195, 0.14)' : 'rgba(110, 78, 52, 0.14)';
    ctx.fillRect(x, y, 2, 2);
    bCtx.fillStyle = light ? 'rgba(200,200,200,0.22)' : 'rgba(70,70,70,0.22)';
    bCtx.fillRect(x, y, 2, 2);
  }

  // Faint carved stone ashlar joints
  ctx.strokeStyle = 'rgba(112, 78, 50, 0.24)';
  ctx.lineWidth = 2;
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 3;
  const rows = 4;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke();
    bCtx.beginPath(); bCtx.moveTo(0, y); bCtx.lineTo(size, y); bCtx.stroke();
    const offset = r % 2 === 0 ? 0 : size / 4;
    for (let c = 0; c < 2; c++) {
      const x = (c * size / 2 + offset) % size;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + rowH); ctx.stroke();
      bCtx.beginPath(); bCtx.moveTo(x, y); bCtx.lineTo(x, y + rowH); bCtx.stroke();
    }
  }

  return {
    map: configureTexture(cColor, { repeatX, repeatY, isColor: true }),
    bumpMap: configureTexture(cBump, { repeatX, repeatY, isColor: false }),
  };
}

/**
 * Woven silk fabric texture with subtle gold zari embroidery border.
 */
export function createSilkTexture({
  baseColor = '#f4ead6',
  weaveColor = '#dfceb0',
  accentColor = '#d4a644',
  withBorder = true,
  repeatX = 1,
  repeatY = 1,
} = {}) {
  const size = 512;
  const { canvas: cColor, ctx } = makeCanvas(size, size);
  const { canvas: cBump, ctx: bCtx } = makeCanvas(size, size);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Fine cross-hatch silk weave
  ctx.strokeStyle = weaveColor;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1;
  bCtx.strokeStyle = '#a8a8a8';
  bCtx.lineWidth = 1;
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    if (i % 8 === 0) {
      bCtx.beginPath(); bCtx.moveTo(i, 0); bCtx.lineTo(i, size); bCtx.stroke();
      bCtx.beginPath(); bCtx.moveTo(0, i); bCtx.lineTo(size, i); bCtx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // Delicate diagonal sheen bands
  const sheen = ctx.createLinearGradient(0, 0, size, size);
  sheen.addColorStop(0, 'rgba(255,250,235,0.08)');
  sheen.addColorStop(0.5, 'rgba(0,0,0,0.05)');
  sheen.addColorStop(1, 'rgba(255,245,220,0.1)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);

  if (withBorder) {
    // Ornate bottom zari embroidery band
    const bandY = size - 78;
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, bandY, size, 6);
    ctx.fillRect(0, size - 16, size, 8);
    ctx.globalAlpha = 0.92;
    for (let x = 16; x < size; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, bandY + 12);
      ctx.lineTo(x + 12, bandY + 32);
      ctx.lineTo(x, bandY + 52);
      ctx.lineTo(x - 12, bandY + 32);
      ctx.closePath();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(x, bandY + 32, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Tiny scalloped dots above border
      ctx.beginPath();
      ctx.arc(x, bandY - 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    bCtx.fillStyle = '#cfcfcf';
    bCtx.fillRect(0, bandY, size, 6);
    bCtx.fillRect(0, size - 16, size, 8);
  }

  return {
    map: configureTexture(cColor, { repeatX, repeatY, isColor: true }),
    bumpMap: configureTexture(cBump, { repeatX, repeatY, isColor: false }),
  };
}

/**
 * Circular inlaid floral mandala medallion for the center of the mandap floor.
 */
export function createLotusMedallionTexture() {
  const size = 1024;
  const { canvas, ctx } = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#efe2cc';
  ctx.fillRect(0, 0, size, size);

  // Concentric royal rings
  const rings = [
    { r: 495, color: '#9e2629', w: 28 },
    { r: 468, color: '#c89b3c', w: 10 },
    { r: 432, color: '#e9d8be', w: 30 },
    { r: 405, color: '#c89b3c', w: 6 },
    { r: 280, color: '#b4302d', w: 14 },
    { r: 256, color: '#d4ab4e', w: 6 },
    { r: 120, color: '#c89b3c', w: 8 },
  ];
  for (const ring of rings) {
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.w;
    ctx.stroke();
  }

  // Outer 24 lotus petals
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 24; i++) {
    ctx.rotate((Math.PI * 2) / 24);
    ctx.beginPath();
    ctx.moveTo(0, -292);
    ctx.quadraticCurveTo(38, -352, 0, -402);
    ctx.quadraticCurveTo(-38, -352, 0, -292);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(182, 46, 44, 0.85)' : 'rgba(218, 165, 62, 0.8)';
    ctx.fill();
    ctx.strokeStyle = '#d9b159';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Inner 16 delicate petals
  for (let i = 0; i < 16; i++) {
    ctx.rotate((Math.PI * 2) / 16);
    ctx.beginPath();
    ctx.moveTo(0, -130);
    ctx.quadraticCurveTo(28, -195, 0, -245);
    ctx.quadraticCurveTo(-28, -195, 0, -130);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(216, 168, 66, 0.82)' : 'rgba(235, 118, 52, 0.65)';
    ctx.fill();
  }

  // Center jewel rosette
  ctx.beginPath();
  ctx.arc(0, 0, 112, 0, Math.PI * 2);
  ctx.fillStyle = '#922022';
  ctx.fill();

  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.quadraticCurveTo(18, -58, 0, -96);
    ctx.quadraticCurveTo(-18, -58, 0, -16);
    ctx.fillStyle = '#e5be5f';
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
