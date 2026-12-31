/**
 * Sumit & Simran — Chapter 3: Photorealistic Scroll-Scrubbed Engagement Film
 *
 * Uses your exact banquet hall + Sumit & Simran's real photos across 6 seamless
 * cinema frames with silky cross-dissolves, continuous Ken Burns camera motion,
 * live golden dust / cold-sparklers / falling rose petals / diamond glint FX,
 * glowing gold "18th January 2027" reveal, scroll scrubbing & 30s autoplay.
 *
 * OPTIONAL FULL-MOTION UPGRADE:
 * Drop a generated 30s video at `wedding/film.mp4` and set `VIDEO_SRC = './film.mp4'`.
 */
const FILM_DURATION_SECONDS = 30;
const VIDEO_SRC = null; // e.g. './film.mp4' after generating clips in Veo/Kling/Runway

const SHOTS = [
  {
    src: './frames/anim_03_celebration.jpg', // Opening establishing wide glide down the hall before cut to couple
    start: 0.00,
    end: 0.14,
    fadeIn: 0.0,
    fadeOut: 0.055,
    focus: '50% 56%',
    scaleFrom: 1.01,
    scaleTo: 1.14,
    panXFrom: 0.0,
    panXTo: 0.0,
    panYFrom: 1.2,
    panYTo: -1.4,
  },
  {
    src: './frames/anim_01_couple.jpg', // Heartwarming eye-contact two-shot on the floral stage
    start: 0.09,
    end: 0.30,
    fadeIn: 0.055,
    fadeOut: 0.05,
    focus: '50% 42%',
    scaleFrom: 1.02,
    scaleTo: 1.10,
    panXFrom: -0.8,
    panXTo: 0.6,
    panYFrom: 0.4,
    panYTo: -0.4,
  },
  {
    src: './frames/anim_02_ring.jpg', // Sparkling solitaire diamond ring close-up
    start: 0.25,
    end: 0.48,
    fadeIn: 0.05,
    fadeOut: 0.05,
    focus: '52% 48%',
    scaleFrom: 1.02,
    scaleTo: 1.12,
    panXFrom: -0.9,
    panXTo: 0.7,
    panYFrom: 0.2,
    panYTo: -0.2,
  },
  {
    src: './frames/anim_03_celebration.jpg', // Cold-sparkler fountains + "18th January 2027" reveal
    start: 0.43,
    end: 0.70,
    fadeIn: 0.045,
    fadeOut: 0.065,
    focus: '50% 52%',
    scaleFrom: 1.10,
    scaleTo: 1.01,
    panXFrom: 0.0,
    panXTo: 0.0,
    panYFrom: 1.2,
    panYTo: -0.6,
  },
  {
    src: './frames/anim_04_families.jpg', // Both families cheering, clapping & showering petals finale
    start: 0.635,
    end: 1.01,
    fadeIn: 0.065,
    fadeOut: 0.0,
    focus: '50% 50%',
    scaleFrom: 1.08,
    scaleTo: 1.00,
    panXFrom: 0.0,
    panXTo: 0.0,
    panYFrom: 0.8,
    panYTo: -0.4,
  },
];

// --- Helpers ---
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

// Always High Quality (Lite/High toggle removed per user preference)
const state = {
  progress: 0,
  smoothProgress: 0,
  playing: false,
  liteMode: false,
  useVideo: Boolean(VIDEO_SRC),
  lastSetScrollY: -1,
};

// --- DOM Elements ---
const frameStack = document.getElementById('frameStack');
const filmVideo = document.getElementById('filmVideo');
const burstFlash = document.getElementById('burstFlash');
const fxCanvas = document.getElementById('fxCanvas');
const ctx = fxCanvas.getContext('2d');
const dateOverlay = document.getElementById('dateOverlay');
const dateNames = document.getElementById('dateNames');
const closingNote = document.getElementById('closingNote');
const loaderEl = document.getElementById('loader');
const scrollCueEl = document.getElementById('scrollCue');
const playBtn = document.getElementById('playBtn');
const playIcon = document.getElementById('playIcon');
const pauseIcon = document.getElementById('pauseIcon');
const restartBtn = document.getElementById('restartBtn');
const bgMusic = document.getElementById('bgMusic');
const enterGate = document.getElementById('enterGate');
const enterGateBtn = document.getElementById('enterGateBtn');
bgMusic.src = '../music.mp3';
bgMusic.volume = 0.7;

let autoplayStarted = false;

function startFilmAutomatically() {
  if (autoplayStarted) return;
  autoplayStarted = true;
  setPlaying(true);
}

function hideGate() {
  if (!enterGate) return;
  enterGate.classList.add('is-hidden');
  enterGate.setAttribute('aria-hidden', 'true');
  startFilmAutomatically();
}

function showGate() {
  if (!enterGate) return;
  enterGate.classList.remove('is-hidden');
  enterGate.setAttribute('aria-hidden', 'false');
}

async function ensureMusicPlaying({ showGateOnBlock = false } = {}) {
  if (!bgMusic.paused) {
    hideGate();
    return true;
  }
  try {
    await bgMusic.play();
    hideGate();
    return true;
  } catch {
    if (showGateOnBlock) showGate();
    return false;
  }
}

if (enterGateBtn) {
  enterGateBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    hideGate();
    ensureMusicPlaying({ showGateOnBlock: false });
  });
}
if (enterGate) {
  enterGate.addEventListener('click', () => {
    hideGate();
    ensureMusicPlaying({ showGateOnBlock: false });
  });
}
['pointerdown', 'click', 'touchstart', 'keydown', 'wheel'].forEach((evt) => {
  window.addEventListener(evt, () => ensureMusicPlaying({ showGateOnBlock: false }), { passive: true });
});
const progressTrack = document.getElementById('progressTrack');
const progressFill = document.getElementById('progressFill');
const progressThumb = document.getElementById('progressThumb');
const timeCurrent = document.getElementById('timeCurrent');
const markers = document.querySelectorAll('.marker');

// --- Optional Full-Motion MP4 Video Hook ---
if (state.useVideo && VIDEO_SRC) {
  filmVideo.src = VIDEO_SRC;
  filmVideo.style.display = 'block';
}

// --- Preload Dual-Layer Frame Stack (blurred backdrop for portrait mobile + sharp main frame) ---
const bgEls = [];
const frameEls = SHOTS.map((shot, idx) => {
  const bg = document.createElement('img');
  bg.src = shot.src;
  bg.alt = '';
  bg.setAttribute('aria-hidden', 'true');
  bg.className = 'film-bg';
  bg.decoding = 'async';
  frameStack.appendChild(bg);
  bgEls.push(bg);

  const img = document.createElement('img');
  img.src = shot.src;
  img.alt = `Sumit and Simran engagement scene ${idx + 1}`;
  img.className = 'film-frame';
  img.style.objectPosition = shot.focus;
  img.decoding = 'async';
  frameStack.appendChild(img);
  return img;
});

function waitForImages() {
  return Promise.all(
    frameEls.map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise((resolve) => {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          })
    )
  );
}

// --- Live Atmosphere Particle System (Canvas2D — silky 60 fps everywhere!) ---
let vw = window.innerWidth;
let vh = window.innerHeight;
let dpr = 1;

function resizeFx() {
  vw = window.innerWidth;
  vh = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, state.liteMode ? 1.25 : 2);
  fxCanvas.width = Math.round(vw * dpr);
  fxCanvas.height = Math.round(vh * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resizeFx();

const dust = Array.from({ length: 48 }, (_, i) => ({
  x: ((i * 73.1) % 100) / 100,
  y: ((i * 41.7) % 100) / 100,
  r: 1.0 + (i % 5) * 0.65,
  speed: 0.008 + (i % 7) * 0.003,
  phase: i * 1.31,
}));

const petalColors = ['#c81e2c', '#e63b4e', '#f5a8b0', '#ff941c', '#ffc43d'];
const petals = Array.from({ length: 85 }, (_, i) => ({
  x: ((i * 37.3 + 11) % 100) / 100,
  yOffset: ((i * 59.1) % 100) / 100,
  w: 6 + (i % 5) * 2.2,
  h: 4 + (i % 4) * 1.8,
  speed: 0.075 + (i % 9) * 0.012,
  drift: 0.018 + (i % 5) * 0.006,
  phase: i * 1.97,
  spin: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 4) * 0.5),
  color: petalColors[i % petalColors.length],
}));

const sparklers = Array.from({ length: 120 }, (_, i) => ({
  side: i % 2 === 0 ? -1 : 1,
  vx: ((((i * 29) % 100) / 100) - 0.5) * 0.095,
  vy: 0.16 + (((i * 47) % 100) / 100) * 0.22,
  life: (((i * 61) % 100) / 100),
  size: 1.1 + (i % 4) * 0.65,
}));

function drawAtmosphere(p, elapsed) {
  ctx.clearRect(0, 0, vw, vh);
  const scaleFactor = state.liteMode ? 0.55 : 1.0;

  // 1. Floating warm golden chandelier dust motes (always softly present)
  const dustCount = Math.round(dust.length * scaleFactor);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < dustCount; i++) {
    const d = dust[i];
    const x = ((d.x + Math.sin(elapsed * 0.25 + d.phase) * 0.03) + 1) % 1;
    const y = ((d.y - elapsed * d.speed) % 1 + 1) % 1;
    const alpha = 0.22 + 0.18 * Math.sin(elapsed * 1.6 + d.phase);
    const gx = x * vw;
    const gy = y * vh;
    const rad = ctx.createRadialGradient(gx, gy, 0, gx, gy, d.r * 4.5);
    rad.addColorStop(0, `rgba(255, 234, 178, ${alpha})`);
    rad.addColorStop(1, 'rgba(255, 196, 98, 0)');
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.arc(gx, gy, d.r * 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Crisp delicate diamond glint star peaking right as ring seats (0.38 -> 0.44)
  const glintAmt = Math.exp(-Math.pow((p - 0.415) / 0.022, 2));
  if (glintAmt > 0.04) {
    const isPortrait = vw / Math.max(vh, 1) < 0.8;
    let gx = vw * 0.522;
    let gy = vh * 0.452;
    if (isPortrait) {
      // Align glint onto the contained 16:9 image centered vertically on portrait phones
      const dispH = vw * (9 / 16);
      const topY = (vh - dispH) * 0.5;
      gx = vw * 0.522;
      gy = topY + dispH * 0.452;
    }
    const r = Math.min(vw, vh) * (0.06 + glintAmt * 0.055);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.globalCompositeOperation = 'screen';
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    halo.addColorStop(0, `rgba(255, 252, 240, ${glintAmt * 0.92})`);
    halo.addColorStop(0.25, `rgba(255, 224, 152, ${glintAmt * 0.55})`);
    halo.addColorStop(1, 'rgba(255, 200, 110, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    // Sharp 4-point star flare
    ctx.fillStyle = `rgba(255, 255, 248, ${glintAmt * 0.85})`;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.15); ctx.lineTo(2.4, -2.4); ctx.lineTo(r * 1.15, 0); ctx.lineTo(2.4, 2.4);
    ctx.lineTo(0, r * 1.15); ctx.lineTo(-2.4, 2.4); ctx.lineTo(-r * 1.15, 0); ctx.lineTo(-2.4, -2.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 3. Live golden indoor cold-sparkler fountain streams during Scene III (45% -> 68%)
  const sparkAmt = smoothstep(0.445, 0.48, p) * (1 - smoothstep(0.65, 0.72, p));
  if (sparkAmt > 0.01) {
    const isPortrait = vw / Math.max(vh, 1) < 0.8;
    const dispH = isPortrait ? vw * (9 / 16) : vh;
    const topY = isPortrait ? (vh - dispH) * 0.5 : 0;
    const spCount = sparklers.length;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < spCount; i++) {
      const s = sparklers[i];
      const baseX = vw * (s.side < 0 ? 0.315 : 0.685);
      const baseY = topY + dispH * 0.64;
      const t = (elapsed * 1.15 + s.life) % 1.0;
      const px = baseX + s.vx * vw * t * 0.75;
      const py = baseY - s.vy * dispH * t + 0.17 * dispH * t * t;
      const a = (1 - t) * sparkAmt * 0.88;
      ctx.fillStyle = `rgba(255, 224, 148, ${a})`;
      ctx.beginPath();
      ctx.arc(px, py, s.size * (1 - t * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Delicate organic falling rose & marigold petals (44% -> 100%, soft natural depth blend)
  const petalAmt = smoothstep(0.44, 0.49, p);
  if (petalAmt > 0.01) {
    const pCount = Math.round(petals.length * scaleFactor * 0.65);
    for (let i = 0; i < pCount; i++) {
      const pt = petals[i];
      const t = ((elapsed * pt.speed) + pt.yOffset) % 1.15;
      const x = (pt.x + Math.sin(elapsed * 0.85 + pt.phase) * pt.drift) * vw;
      const y = (t - 0.08) * vh;
      const angle = elapsed * pt.spin + pt.phase;
      const rw = pt.w * 0.72;
      const rh = pt.h * 0.92;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(1, 0.52 + Math.abs(Math.sin(angle * 0.7)) * 0.48);
      ctx.globalAlpha = petalAmt * (0.42 + (i % 3) * 0.14);
      // Curved rose petal silhouette with soft sunlit gradient
      const pGrad = ctx.createRadialGradient(-rw * 0.25, -rh * 0.25, 0.5, 0, 0, Math.max(rw, rh));
      pGrad.addColorStop(0, '#ffd4c8');
      pGrad.addColorStop(0.28, pt.color);
      pGrad.addColorStop(1, 'rgba(92, 16, 22, 0.55)');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.moveTo(0, -rh);
      ctx.bezierCurveTo(rw * 1.15, -rh * 0.7, rw * 1.1, rh * 0.85, 0, rh);
      ctx.bezierCurveTo(-rw * 1.1, rh * 0.85, -rw * 1.15, -rh * 0.7, 0, -rh);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

// --- Frame Blending, Ken Burns, Date Reveal & HUD ---
function applyTimeline(p, elapsed) {
  const clamped = clamp(p, 0, 1);

  if (state.useVideo && filmVideo.duration > 0) {
    const targetTime = clamped * filmVideo.duration;
    if (Math.abs(filmVideo.currentTime - targetTime) > 0.04) {
      filmVideo.currentTime = targetTime;
    }
  } else {
    SHOTS.forEach((shot, i) => {
      const el = frameEls[i];
      const inA = shot.fadeIn > 0 ? smoothstep(shot.start, shot.start + shot.fadeIn, clamped) : 1;
      const outA = shot.fadeOut > 0 ? 1 - smoothstep(shot.end - shot.fadeOut, shot.end, clamped) : 1;
      const visible = clamped >= shot.start - 0.001 && clamped <= shot.end + 0.001;
      const opacity = visible ? inA * outA : 0;

      const localT = clamp((clamped - shot.start) / Math.max(0.001, shot.end - shot.start), 0, 1);
      const isPortrait = vw / Math.max(vh, 1) < 0.8;
      // On portrait phones keep full 16:9 frame uncropped (scale 1.0) so ALL family members stay visible!
      const scale = isPortrait ? 1.0 : lerp(shot.scaleFrom, shot.scaleTo, localT);
      const tx = isPortrait ? 0 : lerp(shot.panXFrom, shot.panXTo, localT);
      const ty = isPortrait ? 0 : lerp(shot.panYFrom, shot.panYTo, localT);

      bgEls[i].style.opacity = opacity.toFixed(3);
      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) scale(${scale.toFixed(4)})`;
    });
  }

  // Celebratory warm light flash right as ring completes (0.43 -> 0.49)
  const flash = Math.exp(-Math.pow((clamped - 0.45) / 0.018, 2));
  burstFlash.style.opacity = (flash * 0.58).toFixed(3);

  // Glowing Gold "SAVE THE DATE • 18th January • 2027" — shown ONCE at the grand finale (80%->100%)
  const finaleA = smoothstep(0.80, 0.88, clamped);
  const lift = lerp(18, 0, finaleA);
  const titleScale = lerp(0.95, 1.0, finaleA);

  dateOverlay.style.opacity = finaleA.toFixed(3);
  dateOverlay.style.transform = `translate(-50%, ${lift.toFixed(1)}px) scale(${titleScale.toFixed(3)})`;
  dateNames.style.opacity = finaleA.toFixed(2);

  if (closingNote) {
    const noteA = smoothstep(0.84, 0.92, clamped);
    closingNote.style.opacity = noteA.toFixed(3);
    closingNote.style.transform = `translateY(${lerp(8, 0, noteA).toFixed(1)}px)`;
  }

  // Live particles & sparkles
  drawAtmosphere(clamped, elapsed);

  // HUD Sync
  const pct = clamped * 100;
  progressFill.style.width = `${pct.toFixed(2)}%`;
  progressThumb.style.left = `${pct.toFixed(2)}%`;
  progressTrack.setAttribute('aria-valuenow', String(Math.round(pct)));
  const sec = Math.min(FILM_DURATION_SECONDS, Math.floor(clamped * FILM_DURATION_SECONDS));
  timeCurrent.textContent = `00:${String(sec).padStart(2, '0')}`;

  scrollCueEl.classList.toggle('is-hidden', clamped > 0.015 || state.playing);
}

// --- Scroll & Controls ---
function maxScroll() {
  return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
}

function setScrollFromProgress(p) {
  const targetY = Math.round(clamp(p, 0, 1) * maxScroll());
  state.lastSetScrollY = targetY;
  window.scrollTo({ top: targetY, behavior: 'instant' });
}

function setPlaying(next) {
  state.playing = next;
  playIcon.style.display = next ? 'none' : 'block';
  pauseIcon.style.display = next ? 'block' : 'none';
  playBtn.setAttribute('aria-label', next ? 'Pause film' : 'Play film');
  if (next && state.progress >= 0.999) {
    state.progress = 0;
    state.smoothProgress = 0;
    setScrollFromProgress(0);
  }
}

// Real user scroll gestures pause autoplay cleanly (never triggered by our own scrollTo!)
window.addEventListener('wheel', () => { if (state.playing) setPlaying(false); }, { passive: true });
window.addEventListener('touchmove', () => { if (state.playing) setPlaying(false); }, { passive: true });

window.addEventListener(
  'scroll',
  () => {
    const curY = Math.round(window.scrollY);
    if (state.playing) {
      // Ignore scroll echoes caused by autoplay's own setScrollFromProgress()
      if (Math.abs(curY - state.lastSetScrollY) <= 4) return;
      return;
    }
    if (Math.abs(curY - state.lastSetScrollY) <= 4) return;
    state.progress = clamp(window.scrollY / maxScroll(), 0, 1);
  },
  { passive: true }
);

playBtn.addEventListener('click', () => {
  ensureMusicPlaying();
  setPlaying(!state.playing);
});

restartBtn.addEventListener('click', () => {
  ensureMusicPlaying();
  state.progress = 0;
  state.smoothProgress = 0;
  setScrollFromProgress(0);
  setPlaying(true);
});

let scrubbing = false;
function scrubToClientX(clientX) {
  const rect = progressTrack.getBoundingClientRect();
  const p = clamp((clientX - rect.left) / rect.width, 0, 1);
  setPlaying(false);
  state.progress = p;
  setScrollFromProgress(p);
}

progressTrack.addEventListener('pointerdown', (e) => {
  if (e.target.classList.contains('marker')) return;
  scrubbing = true;
  progressTrack.setPointerCapture(e.pointerId);
  scrubToClientX(e.clientX);
});
progressTrack.addEventListener('pointermove', (e) => {
  if (scrubbing) scrubToClientX(e.clientX);
});
progressTrack.addEventListener('pointerup', () => { scrubbing = false; });

markers.forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const p = parseFloat(btn.dataset.p || '0');
    setPlaying(false);
    state.progress = p;
    setScrollFromProgress(p);
  });
});

window.addEventListener('resize', resizeFx);

// --- Debug Hook for Screenshot Verification ---
window.__WEDDING_DEBUG__ = {
  getState() {
    return { progress: state.progress, playing: state.playing };
  },
  setProgress(p) {
    state.playing = false;
    state.progress = clamp(p, 0, 1);
    state.smoothProgress = state.progress;
    applyTimeline(state.smoothProgress, 4.2);
  },
};

// --- Main Render Loop ---
let lastTime = performance.now();
let elapsed = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  elapsed += dt;

  if (state.playing) {
    state.progress += dt / FILM_DURATION_SECONDS;
    if (state.progress >= 1) {
      state.progress = 1;
      setPlaying(false);
    }
    setScrollFromProgress(state.progress);
  }

  state.smoothProgress += (state.progress - state.smoothProgress) * Math.min(1, dt * 8.5);
  applyTimeline(state.smoothProgress, elapsed);
}

waitForImages().then(() => {
  applyTimeline(0, 0);
  loaderEl.classList.add('is-hidden');
  ensureMusicPlaying({ showGateOnBlock: true });
  requestAnimationFrame(tick);
});
