// Ambient warm floating particles
const container = document.getElementById('ambientParticles');
if (container) {
  for (let i = 0; i < 24; i++) {
    const dot = document.createElement('span');
    dot.className = 'dust-dot';
    const size = 4 + (i % 5) * 3;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.left = `${(i * 19.3) % 100}%`;
    dot.style.animationDuration = `${12 + (i % 7) * 2.5}s`;
    dot.style.animationDelay = `-${(i * 2.1) % 14}s`;
    container.appendChild(dot);
  }
}

// Scroll reveal observer
const reveals = document.querySelectorAll('.reveal');
const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1 }
);
reveals.forEach((el) => io.observe(el));

// Polaroid lightbox modal
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.getElementById('lightboxClose');

document.querySelectorAll('.polaroid').forEach((card) => {
  card.addEventListener('click', () => {
    const img = card.querySelector('img');
    if (!img) return;
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxCaption.textContent = card.dataset.caption || '';
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
  });
});

function closeLightbox() {
  lightbox.classList.remove('is-open');
  lightbox.setAttribute('aria-hidden', 'true');
}

lightboxClose.addEventListener('click', closeLightbox);
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox) closeLightbox();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeLightbox();
});

// Always-on background music: starts immediately on load; if browser blocks cold autoplay,
// shows a 1-tap welcome gate so music starts right from the very first moment of the chapter.
const bgMusic = document.getElementById('bgMusic');
const enterGate = document.getElementById('enterGate');
const enterGateBtn = document.getElementById('enterGateBtn');
bgMusic.volume = 0.7;
let anyVideoPlaying = false;

function hideGate() {
  if (!enterGate) return;
  enterGate.classList.add('is-hidden');
  enterGate.setAttribute('aria-hidden', 'true');
}

function showGate() {
  if (!enterGate) return;
  enterGate.classList.remove('is-hidden');
  enterGate.setAttribute('aria-hidden', 'false');
}

async function tryStartMusic({ showGateOnBlock = false } = {}) {
  if (anyVideoPlaying || !bgMusic.paused) {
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

tryStartMusic({ showGateOnBlock: true });

if (enterGateBtn) {
  enterGateBtn.addEventListener('click', () => {
    tryStartMusic({ showGateOnBlock: false });
  });
}
if (enterGate) {
  enterGate.addEventListener('click', () => {
    tryStartMusic({ showGateOnBlock: false });
  });
}

['pointerdown', 'click', 'touchstart', 'keydown', 'wheel'].forEach((evt) => {
  window.addEventListener(evt, () => tryStartMusic({ showGateOnBlock: false }), { passive: true });
});

document.querySelectorAll('video').forEach((vid) => {
  vid.addEventListener('play', () => {
    anyVideoPlaying = true;
    if (!bgMusic.paused) bgMusic.pause();
    document.querySelectorAll('video').forEach((other) => {
      if (other !== vid && !other.paused) other.pause();
    });
  });
  const onStop = () => {
    anyVideoPlaying = Array.from(document.querySelectorAll('video')).some((v) => !v.paused && !v.ended);
    if (!anyVideoPlaying) tryStartMusic({ showGateOnBlock: false });
  };
  vid.addEventListener('pause', onStop);
  vid.addEventListener('ended', onStop);
});
