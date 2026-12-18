(() => {
  const PHOTO_COUNT = 56;
  const PHOTOS = Array.from(
    { length: PHOTO_COUNT },
    (_, i) => `assets/photos-opt/${String(i + 1).padStart(2, '0')}.webp`
  );

  const loadingScreen = document.getElementById('loading-screen');
  const loadingBarFill = document.getElementById('loading-bar-fill');
  const loadingProgress = document.getElementById('loading-progress');
  const passwordScreen = document.getElementById('password-screen');
  const passwordForm = document.getElementById('password-form');
  const passwordInput = document.getElementById('password-input');
  const passwordError = document.getElementById('password-error');
  const togglePasswordBtn = document.getElementById('toggle-password-visibility');

  const envelopeBtn = document.getElementById('envelope-btn');
  const envelopeScene = document.querySelector('.envelope-scene');
  const envelopeStage = document.getElementById('envelope-stage');
  const memoriesStage = document.getElementById('memories-stage');
  const darkBackdrop = document.getElementById('dark-backdrop');
  const marqueeTracks = [
    document.getElementById('marquee-track-1'),
    document.getElementById('marquee-track-2'),
    document.getElementById('marquee-track-3'),
  ];
  const bgMusic = document.getElementById('bg-music');
  const musicToggle = document.getElementById('music-toggle');
  const musicBars = document.getElementById('music-bars');
  const musicLabel = document.getElementById('music-label');
  const replayBtn = document.getElementById('replay-btn');
  const canvas = document.getElementById('petals-canvas');
  const ctx = canvas.getContext('2d');

  const SECRET_PASSWORD = 'elmiraimut';
  let isOpened = false;
  let isUnlocked = false;
  let transitionTimer = null;
  let musicStarted = false;
  let fadeInterval = null;

  // =========================================
  // Preload All Photos Before Showing Site
  // =========================================
  function preloadAllPhotos() {
    const total = PHOTOS.length;
    let completed = 0;

    function markOneDone() {
      completed += 1;
      const pct = Math.round((completed / total) * 100);
      loadingBarFill.style.width = `${pct}%`;
      loadingProgress.textContent = `Memuat kenangan (${pct}%) • ${completed}/${total}`;

      if (completed >= total) {
        setTimeout(() => {
          loadingScreen.classList.add('is-hidden-screen');
          loadingScreen.setAttribute('aria-hidden', 'true');
          passwordScreen.classList.remove('is-hidden-screen');
          passwordScreen.setAttribute('aria-hidden', 'false');
          passwordInput.focus();
        }, 300);
      }
    }

    PHOTOS.forEach((photoSrc) => {
      const preImg = new Image();
      preImg.decoding = 'async';
      preImg.onload = markOneDone;
      preImg.onerror = markOneDone;
      preImg.src = photoSrc;
    });
  }

  // =========================================
  // Password Gate Logic
  // =========================================
  togglePasswordBtn.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePasswordBtn.textContent = isHidden ? '🙈' : '👁';
  });

  passwordForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const entered = passwordInput.value.trim().toLowerCase();

    if (entered === SECRET_PASSWORD) {
      isUnlocked = true;
      passwordError.textContent = '';
      passwordScreen.classList.add('is-hidden-screen');
      passwordScreen.setAttribute('aria-hidden', 'true');
      startMusic();
    } else {
      passwordError.textContent = 'Kata sandi belum tepat, coba lagi ya ♡';
      passwordForm.classList.remove('is-shaking');
      void passwordForm.offsetWidth;
      passwordForm.classList.add('is-shaking');
      passwordInput.focus();
      passwordInput.select();
    }
  });

  // =========================================
  // Build 3-Row 16:9 Photo Marquee (Seamless)
  // =========================================
  function buildPhotoMarquee() {
    const rows = [[], [], []];
    PHOTOS.forEach((filename, i) => {
      rows[i % 3].push(filename);
    });

    rows.forEach((rowPhotos, rowIdx) => {
      const track = marqueeTracks[rowIdx];
      if (!track) return;

      const fragment = document.createDocumentFragment();
      const loopList = [...rowPhotos, ...rowPhotos];

      loopList.forEach((photoSrc, index) => {
        const slide = document.createElement('div');
        slide.className = 'memory-slide';

        const img = document.createElement('img');
        img.src = photoSrc;
        img.width = 640;
        img.height = 360;
        img.alt = `Kenangan bersama Elmira baris ${rowIdx + 1} foto ${(index % rowPhotos.length) + 1}`;
        img.decoding = 'async';
        img.loading = 'eager';
        img.addEventListener('error', () => {
          slide.remove();
        });

        slide.appendChild(img);
        fragment.appendChild(slide);
      });

      track.appendChild(fragment);
    });
  }

  buildPhotoMarquee();
  preloadAllPhotos();

  // =========================================
  // Audio Helpers (smooth fade-in)
  // =========================================
  function updateMusicUI(playing) {
    if (playing) {
      musicBars.classList.add('is-playing');
      musicLabel.textContent = 'Jeda Musik';
    } else {
      musicBars.classList.remove('is-playing');
      musicLabel.textContent = 'Putar Musik';
    }
  }

  function fadeInAudio(targetVolume = 0.78, durationMs = 1500) {
    clearInterval(fadeInterval);
    bgMusic.volume = 0;
    const stepTime = 40;
    const steps = durationMs / stepTime;
    const increment = targetVolume / steps;

    fadeInterval = setInterval(() => {
      if (bgMusic.paused) {
        clearInterval(fadeInterval);
        return;
      }
      const next = Math.min(targetVolume, bgMusic.volume + increment);
      bgMusic.volume = next;
      if (next >= targetVolume) {
        clearInterval(fadeInterval);
      }
    }, stepTime);
  }

  async function startMusic() {
    if (!bgMusic.paused) {
      updateMusicUI(true);
      return true;
    }
    try {
      await bgMusic.play();
      musicStarted = true;
      fadeInAudio(0.78, 1500);
      updateMusicUI(true);
      return true;
    } catch {
      updateMusicUI(false);
      return false;
    }
  }

  function unlockAudioOnFirstGesture() {
    if (isUnlocked && !musicStarted) {
      startMusic();
    }
  }
  document.addEventListener('pointerdown', unlockAudioOnFirstGesture, { once: true });

  musicToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    if (bgMusic.paused) {
      startMusic();
    } else {
      clearInterval(fadeInterval);
      bgMusic.pause();
      updateMusicUI(false);
    }
  });

  // =========================================
  // Envelope Open -> Dark Fade -> 16:9 Scroll
  // =========================================
  function openEnvelope() {
    if (isOpened) return;
    isOpened = true;

    startMusic();
    envelopeScene.classList.add('is-opened');
    spawnBurst(window.innerWidth / 2, window.innerHeight / 2, 34);

    clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => {
      envelopeStage.classList.remove('stage--active');
      envelopeStage.classList.add('stage--leaving');
      envelopeStage.setAttribute('aria-hidden', 'true');

      darkBackdrop.classList.add('is-visible');

      memoriesStage.classList.add('is-visible');
      memoriesStage.setAttribute('aria-hidden', 'false');
      replayBtn.classList.remove('is-hidden');

      spawnBurst(window.innerWidth / 2, window.innerHeight * 0.45, 22);
    }, 3600);
  }

  function resetExperience() {
    clearTimeout(transitionTimer);
    isOpened = false;

    memoriesStage.classList.remove('is-visible');
    memoriesStage.setAttribute('aria-hidden', 'true');
    darkBackdrop.classList.remove('is-visible');
    replayBtn.classList.add('is-hidden');

    envelopeScene.classList.remove('is-opened');
    envelopeStage.classList.remove('stage--leaving');
    envelopeStage.classList.add('stage--active');
    envelopeStage.setAttribute('aria-hidden', 'false');
  }

  envelopeBtn.addEventListener('click', openEnvelope);
  replayBtn.addEventListener('click', resetExperience);

  // =========================================
  // Ambient Pink Petals & Hearts Canvas
  // =========================================
  const particles = [];
  const COLORS = ['#ff9ec4', '#ffc6de', '#f46da3', '#ffe4ef', '#ff7eb3'];

  let rafId = null;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createParticle(opts = {}) {
    const width = window.innerWidth;
    const height = window.innerHeight;
    return {
      x: opts.x ?? Math.random() * width,
      y: opts.y ?? -20 - Math.random() * height * 0.3,
      vx: opts.vx ?? (Math.random() - 0.5) * 0.7,
      vy: opts.vy ?? 0.65 + Math.random() * 1.15,
      size: opts.size ?? 6 + Math.random() * 8,
      rotation: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.03,
      alpha: opts.alpha ?? 0.45 + Math.random() * 0.4,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      type: Math.random() > 0.72 ? 'heart' : 'petal',
      burst: Boolean(opts.burst),
      life: opts.burst ? 1 : Infinity,
    };
  }

  function spawnBurst(cx, cy, count) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 1.8 + Math.random() * 4.2;
      particles.push(
        createParticle({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          size: 7 + Math.random() * 8,
          alpha: 0.9,
          burst: true,
        })
      );
    }
  }

  function drawPetal(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;

    if (p.type === 'heart') {
      const s = p.size * 0.55;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(s, -s * 0.5, s * 1.6, s * 0.5, 0, s * 1.45);
      ctx.bezierCurveTo(-s * 1.6, s * 0.5, -s, -s * 0.5, 0, s * 0.35);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.65, p.size * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function initAmbientParticles() {
    const isMobile = window.innerWidth <= 520;
    const count = isMobile ? 12 : Math.min(24, Math.max(14, Math.floor(window.innerWidth / 50)));
    for (let i = 0; i < count; i++) {
      const p = createParticle({ y: Math.random() * window.innerHeight });
      particles.push(p);
    }
  }

  function animateParticles() {
    if (document.hidden) {
      rafId = null;
      return;
    }

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx + (p.burst ? 0 : Math.sin(p.y * 0.015) * 0.35);
      p.y += p.vy;
      p.rotation += p.vr;

      if (p.burst) {
        p.vy += 0.06;
        p.vx *= 0.985;
        p.alpha -= 0.012;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
      } else if (p.y > window.innerHeight + 30) {
        p.y = -20;
        p.x = Math.random() * window.innerWidth;
      }

      drawPetal(p);
    }

    rafId = requestAnimationFrame(animateParticles);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !rafId) {
      rafId = requestAnimationFrame(animateParticles);
    }
  });

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  initAmbientParticles();
  rafId = requestAnimationFrame(animateParticles);
})();
