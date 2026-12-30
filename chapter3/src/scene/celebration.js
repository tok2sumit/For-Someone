import * as THREE from 'three';

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeGlowSpriteTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,236,185,0.85)');
  g.addColorStop(0.62, 'rgba(255,190,105,0.28)');
  g.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an elegant multi-layered glowing gold announcement plate
 * ("18th January" + optional year + ornamental divider) using Playfair Display.
 */
function buildDateTextGroup(dateText, yearText) {
  const group = new THREE.Group();
  group.name = 'WeddingDateText';

  const drawTexture = () => {
    const w = 1536;
    const h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Subtle warm outer glow
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Gold gradient fill
    const grad = ctx.createLinearGradient(0, 90, 0, 340);
    grad.addColorStop(0, '#fff2c2');
    grad.addColorStop(0.32, '#f2ca62');
    grad.addColorStop(0.65, '#d49d2d');
    grad.addColorStop(1, '#ffdf88');

    // Eyebrow Flourish (subtle dark feather behind gold glow keeps it razor-legible over fireworks)
    ctx.font = '600 34px Inter, sans-serif';
    ctx.fillStyle = 'rgba(255, 228, 160, 0.96)';
    ctx.letterSpacing = '12px';
    ctx.shadowColor = 'rgba(18, 8, 6, 0.85)';
    ctx.shadowBlur = 16;
    ctx.fillText('SAVE THE DATE', w / 2, 108);

    // Hero Date — crisp dark contrast halo then glowing gold layer
    ctx.font = '700 160px "Playfair Display", Georgia, serif';
    ctx.shadowColor = 'rgba(18, 8, 6, 0.82)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = grad;
    ctx.fillText(dateText, w / 2, 248);
    ctx.shadowColor = 'rgba(255, 198, 92, 0.88)';
    ctx.shadowBlur = 26;
    ctx.fillText(dateText, w / 2, 248);

    // Ornamental divider lines & diamond
    ctx.shadowBlur = 16;
    ctx.strokeStyle = 'rgba(244, 206, 108, 0.88)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 230, 354);
    ctx.lineTo(w / 2 - 24, 354);
    ctx.moveTo(w / 2 + 24, 354);
    ctx.lineTo(w / 2 + 230, 354);
    ctx.stroke();

    ctx.fillStyle = '#ffe59c';
    ctx.beginPath();
    ctx.moveTo(w / 2, 340);
    ctx.lineTo(w / 2 + 12, 354);
    ctx.lineTo(w / 2, 368);
    ctx.lineTo(w / 2 - 12, 354);
    ctx.closePath();
    ctx.fill();

    // Year underneath
    if (yearText) {
      ctx.font = '600 64px "Playfair Display", Georgia, serif';
      ctx.fillStyle = '#ffebb4';
      ctx.shadowBlur = 24;
      ctx.fillText(yearText, w / 2, 418);
    }

    return canvas;
  };

  const tex = new THREE.CanvasTexture(drawTexture());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  // Refresh once Google Font finishes loading so Playfair Display renders crisply
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      const updated = drawTexture();
      tex.image = updated;
      tex.needsUpdate = true;
    });
  }

  const plateW = 7.4;
  const plateH = 2.46;

  // Slight stacked depth extrusion feel (3 thin layers)
  const backMat = new THREE.MeshBasicMaterial({
    map: tex,
    color: new THREE.Color(0.55, 0.34, 0.09),
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const midMat = new THREE.MeshBasicMaterial({
    map: tex,
    color: new THREE.Color(0.95, 0.68, 0.25),
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  // HDR front face triggers crisp golden UnrealBloom halo!
  const frontMat = new THREE.MeshBasicMaterial({
    map: tex,
    color: new THREE.Color(1.75, 1.44, 0.8),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });

  const geo = new THREE.PlaneGeometry(plateW, plateH);
  const back = new THREE.Mesh(geo, backMat);
  back.position.z = -0.06;
  const mid = new THREE.Mesh(geo, midMat);
  mid.position.z = -0.03;
  const front = new THREE.Mesh(geo, frontMat);

  group.add(back, mid, front);
  group.position.set(0, 9.95, -1.6);

  return {
    group,
    setOpacity(alpha) {
      frontMat.opacity = alpha;
      midMat.opacity = alpha * 0.72;
      backMat.opacity = alpha * 0.45;
      group.visible = alpha > 0.01;
    },
  };
}

/**
 * Deterministic celebration system (scrub-safe forwards & backwards!):
 * - Aerial golden/rose/champagne fireworks bursting behind the courtyard arch
 * - GPU-instanced falling marigold & rose petals
 * - GPU-instanced spinning metallic gold/ivory confetti
 * - Glowing gold "18th January 2027" announcement reveal
 */
export function createCelebration(scene, { dateText = '18th January', yearText = '2027', liteMode = false } = {}) {
  const root = new THREE.Group();
  root.name = 'CelebrationEffects';
  scene.add(root);

  const rand = seededRand(20270118);
  const glowTex = makeGlowSpriteTexture();

  // --- 1. Glowing Gold Date Reveal ---
  const dateDisplay = buildDateTextGroup(dateText, yearText);
  root.add(dateDisplay.group);

  // --- 2. Choreographed Aerial Fireworks (strictly flanking left & right so text stays crystal clear!) ---
  const shellSpecs = [
    { startP: 0.445, x: -9.6, y: 10.6, z: -13.8, color: new THREE.Color(3.0, 2.1, 0.78), radius: 3.5 },
    { startP: 0.46,  x: 9.8,  y: 11.2, z: -14.2, color: new THREE.Color(3.0, 1.25, 1.1), radius: 3.7 },
    { startP: 0.485, x: -7.8, y: 13.6, z: -16.2, color: new THREE.Color(3.0, 2.35, 1.15), radius: 3.6 },
    { startP: 0.515, x: -11.0, y: 11.8, z: -15.0, color: new THREE.Color(2.9, 1.75, 0.65), radius: 3.3 },
    { startP: 0.535, x: 10.6, y: 10.4, z: -13.6, color: new THREE.Color(3.0, 1.45, 0.9), radius: 3.5 },
    { startP: 0.565, x: 8.4,  y: 13.4, z: -15.8, color: new THREE.Color(2.9, 2.2, 0.95), radius: 3.6 },
    { startP: 0.68,  x: -9.4, y: 11.6, z: -14.4, color: new THREE.Color(2.9, 1.35, 0.98), radius: 3.5 },
    { startP: 0.78,  x: 9.8,  y: 11.8, z: -14.8, color: new THREE.Color(3.0, 2.18, 0.8), radius: 3.6 },
    { startP: 0.88,  x: -8.6, y: 13.0, z: -15.8, color: new THREE.Color(2.9, 1.9, 0.98), radius: 3.6 },
  ];

  const sparksPerShell = liteMode ? 75 : 140;
  const fireworks = shellSpecs.map((spec, sIdx) => {
    const dirs = new Float32Array(sparksPerShell * 3);
    const speeds = new Float32Array(sparksPerShell);
    const positions = new Float32Array(sparksPerShell * 3);
    const r = seededRand(8100 + sIdx * 97);

    for (let i = 0; i < sparksPerShell; i++) {
      // Uniform golden sphere burst with slight layered inner ring
      const u = r();
      const v = r();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      dirs[i * 3] = Math.sin(phi) * Math.cos(theta);
      dirs[i * 3 + 1] = Math.sin(phi) * Math.sin(theta);
      dirs[i * 3 + 2] = Math.cos(phi);
      speeds[i] = spec.radius * (i % 4 === 0 ? 0.58 : 0.82 + r() * 0.34);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      map: glowTex,
      color: spec.color.clone(),
      size: 0.68,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    root.add(points);

    return { spec, dirs, speeds, positions, geo, mat, points };
  });

  // --- 3. GPU-Instanced Falling Rose & Marigold Petals ---
  const petalCount = liteMode ? 170 : 420;
  const petalGeo = new THREE.PlaneGeometry(0.088, 0.115, 2, 2);
  // Gentle organic cup curl on petal geometry
  const pPos = petalGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const px = pPos.getX(i);
    const py = pPos.getY(i);
    pPos.setZ(i, (px * px + py * py) * 4.5);
  }
  petalGeo.computeVertexNormals();
  const petalMat = new THREE.MeshStandardMaterial({
    roughness: 0.72,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petalPalette = [
    new THREE.Color('#c81d25'), // deep crimson rose
    new THREE.Color('#e63946'), // vibrant rose
    new THREE.Color('#ff8c12'), // marigold saffron
    new THREE.Color('#ffb824'), // warm yellow marigold
    new THREE.Color('#f7b2b7'), // soft blush rose
  ];
  const petalData = [];
  for (let i = 0; i < petalCount; i++) {
    petals.setColorAt(i, petalPalette[Math.floor(rand() * petalPalette.length)]);
    petalData.push({
      x0: (rand() - 0.5) * 11.5,
      z0: (rand() - 0.5) * 9.5 + 0.5,
      yOffset: rand() * 8.5,
      speed: 0.75 + rand() * 0.65,
      driftAmp: 0.25 + rand() * 0.45,
      phase: rand() * Math.PI * 2,
      spinX: (rand() - 0.5) * 3.5,
      spinY: (rand() - 0.5) * 3.0,
      scale: 0.75 + rand() * 0.65,
    });
  }
  if (petals.instanceColor) petals.instanceColor.needsUpdate = true;
  root.add(petals);

  // --- 4. GPU-Instanced Spinning Gold & Ivory Confetti ---
  const confettiCount = liteMode ? 100 : 240;
  const confGeo = new THREE.PlaneGeometry(0.06, 0.032);
  const confMat = new THREE.MeshStandardMaterial({
    roughness: 0.22,
    metalness: 0.88,
    side: THREE.DoubleSide,
  });
  const confetti = new THREE.InstancedMesh(confGeo, confMat, confettiCount);
  const confPalette = [
    new THREE.Color('#f3c85b'), // bright gold foil
    new THREE.Color('#ffeaad'), // champagne gold
    new THREE.Color('#fbf4e4'), // ivory pearl
    new THREE.Color('#d97d54'), // rose-gold copper
  ];
  const confData = [];
  for (let i = 0; i < confettiCount; i++) {
    confetti.setColorAt(i, confPalette[Math.floor(rand() * confPalette.length)]);
    const angle = rand() * Math.PI * 2;
    const radial = 0.6 + rand() * 5.2;
    confData.push({
      x0: Math.cos(angle) * radial,
      z0: Math.sin(angle) * radial + 0.2,
      yStart: 2.2 + rand() * 5.5,
      speed: 0.9 + rand() * 0.75,
      phase: rand() * Math.PI * 2,
      spin: 3.0 + rand() * 5.0,
      scale: 0.85 + rand() * 0.7,
    });
  }
  if (confetti.instanceColor) confetti.instanceColor.needsUpdate = true;
  root.add(confetti);

  const dummy = new THREE.Object3D();

  return {
    root,
    dateGroup: dateDisplay.group,
    /**
     * Pure deterministic update driven by timeline progress `p` [0..1]
     * so scrubbing forwards & backwards is always seamless.
     */
    update(p, elapsed = 0) {
      const active = p >= 0.43;
      root.visible = active;
      if (!active) return;

      // Normalized celebration age starting at 44%
      const age = Math.max(0, (p - 0.44) * 30); // seconds since ring seated

      // --- Date Reveal ("18th January 2027") ---
      const fadeIn = THREE.MathUtils.smoothstep(p, 0.465, 0.53);
      const alpha = fadeIn * 0.98;
      dateDisplay.setOpacity(alpha);
      // Graceful slight rise & settle cleanly in open sky above the mandap kalash dome
      const rise = THREE.MathUtils.smoothstep(p, 0.45, 0.54);
      dateDisplay.group.position.y = THREE.MathUtils.lerp(9.1, 9.95, rise) + Math.sin(elapsed * 1.4) * 0.04;
      dateDisplay.group.scale.setScalar(THREE.MathUtils.lerp(0.92, 1.0, rise));

      // --- Fireworks ---
      for (const fw of fireworks) {
        const dt = (p - fw.spec.startP) * 30; // local seconds
        if (dt <= 0 || dt > 4.2) {
          fw.points.visible = false;
          continue;
        }
        fw.points.visible = true;
        // Fast radial expansion eased by air drag + gentle gravity droop
        const tNorm = Math.min(dt / 3.4, 1);
        const drag = 1 - Math.pow(1 - tNorm, 2.6);
        const gravity = 0.42 * dt * dt;
        const opacity = dt < 0.16
          ? dt / 0.16
          : Math.max(0, 1 - THREE.MathUtils.smoothstep(dt, 1.0, 3.6));

        fw.mat.opacity = opacity;
        fw.mat.size = 0.82 + drag * 0.46;
        const arr = fw.positions;
        for (let i = 0; i < sparksPerShell; i++) {
          const dist = fw.speeds[i] * drag;
          arr[i * 3] = fw.spec.x + fw.dirs[i * 3] * dist;
          arr[i * 3 + 1] = fw.spec.y + fw.dirs[i * 3 + 1] * dist - gravity;
          arr[i * 3 + 2] = fw.spec.z + fw.dirs[i * 3 + 2] * dist;
        }
        fw.geo.attributes.position.needsUpdate = true;
      }

      // --- Falling Marigold & Rose Petals ---
      const petalFade = THREE.MathUtils.smoothstep(p, 0.44, 0.48);
      for (let i = 0; i < petalCount; i++) {
        const d = petalData[i];
        const cycle = (age * d.speed + d.yOffset) % 8.5;
        const y = 8.4 - cycle;
        const swayX = d.x0 + Math.sin(age * 1.4 + d.phase) * d.driftAmp;
        const swayZ = d.z0 + Math.cos(age * 1.1 + d.phase * 1.3) * d.driftAmp * 0.7;
        dummy.position.set(swayX, Math.max(0.06, y), swayZ);
        dummy.rotation.set(age * d.spinX + d.phase, age * d.spinY, Math.sin(age + d.phase) * 0.8);
        dummy.scale.setScalar(d.scale * petalFade);
        dummy.updateMatrix();
        petals.setMatrixAt(i, dummy.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;

      // --- Metallic Gold Confetti Burst ---
      const confFade = THREE.MathUtils.smoothstep(p, 0.445, 0.475);
      for (let i = 0; i < confettiCount; i++) {
        const d = confData[i];
        const t = age * d.speed;
        const cycle = (t + d.phase) % 6.8;
        const y = 7.4 - cycle;
        const spread = 1 + Math.min(age, 1.5) * 0.25;
        dummy.position.set(
          d.x0 * spread + Math.sin(t * 1.8 + d.phase) * 0.25,
          Math.max(0.08, y),
          d.z0 * spread + Math.cos(t * 1.5 + d.phase) * 0.25
        );
        dummy.rotation.set(t * d.spin, t * d.spin * 0.7, d.phase);
        dummy.scale.setScalar(d.scale * confFade);
        dummy.updateMatrix();
        confetti.setMatrixAt(i, dummy.matrix);
      }
      confetti.instanceMatrix.needsUpdate = true;
    },
  };
}
