/* ============================================================
   LDRwithyou · Main Script
   ============================================================ */
'use strict';

/* ── State ── */
let currentPage = 0;
const totalPages = 8;
let isTransitioning = false;
let musicProgress = 0;
let musicTimer = null;

/* ── DOM refs ── */
const pages      = document.querySelectorAll('.story-page');
const navDots    = document.querySelectorAll('.nav-dot');
const progressFill = document.getElementById('progress-fill');
const cursorGlow   = document.getElementById('cursor-glow');
const loadingScreen= document.getElementById('loading-screen');
const liveTimeEl   = document.getElementById('live-time');
const audio        = document.getElementById('bg-music');
const playBtn      = document.getElementById('play-btn');
const playIcon     = document.getElementById('play-icon');
const pauseIcon    = document.getElementById('pause-icon');
const vinyl        = document.querySelector('.track-vinyl');
const visualizer   = document.getElementById('visualizer');
const musicProgressEl = document.getElementById('music-progress');

/* ════════════════════════════════════════════
   STARS CANVAS
════════════════════════════════════════════ */
(function initStars() {
  const canvas = document.getElementById('stars-canvas');
  const ctx = canvas.getContext('2d');
  let stars = [];

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function createStars(n) {
    stars = [];
    for (let i = 0; i < n; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 1.2 + 0.2,
        opacity: Math.random(),
        speed: Math.random() * 0.3 + 0.05,
        twinkleOffset: Math.random() * Math.PI * 2
      });
    }
  }

  function draw(t) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    stars.forEach(s => {
      const twinkle = 0.4 + 0.6 * Math.sin(t * s.speed + s.twinkleOffset);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200,190,255,${twinkle * s.opacity})`;
      ctx.fill();
    });
    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', () => { resize(); createStars(160); });
  resize();
  createStars(160);
  requestAnimationFrame(draw);
})();

/* ════════════════════════════════════════════
   CURSOR GLOW
════════════════════════════════════════════ */
document.addEventListener('mousemove', e => {
  cursorGlow.style.left = e.clientX + 'px';
  cursorGlow.style.top  = e.clientY  + 'px';
});

/* ════════════════════════════════════════════
   LIVE TIME
════════════════════════════════════════════ */
function updateTime() {
  if (!liveTimeEl) return;
  const now = new Date();
  const h = String(now.getHours()).padStart(2,'0');
  const m = String(now.getMinutes()).padStart(2,'0');
  const s = String(now.getSeconds()).padStart(2,'0');
  liveTimeEl.textContent = `${h}:${m}:${s}`;
}
setInterval(updateTime, 1000);
updateTime();

/* ════════════════════════════════════════════
   LOADING SCREEN
════════════════════════════════════════════ */
window.addEventListener('load', () => {
  setTimeout(() => {
    loadingScreen.style.opacity = '0';
    loadingScreen.style.pointerEvents = 'none';
    setTimeout(() => { loadingScreen.style.display = 'none'; }, 1200);
  }, 1800);
});

/* ════════════════════════════════════════════
   PAGE NAVIGATION
════════════════════════════════════════════ */
function goToPage(index) {
  if (isTransitioning || index === currentPage) return;
  if (index < 0 || index >= totalPages) return;

  isTransitioning = true;

  const prev = pages[currentPage];
  const next = pages[index];

  // Exit current
  prev.classList.add(index > currentPage ? 'exit-up' : 'enter-down');
  prev.classList.remove('active');

  // Enter next
  next.classList.remove('exit-up', 'enter-down');
  next.classList.add('active');

  currentPage = index;
  updateNav();

  // Unlock after transition
  setTimeout(() => {
    prev.classList.remove('exit-up', 'enter-down', 'active');
    isTransitioning = false;
  }, 1000);
}

function updateNav() {
  navDots.forEach((d, i) => d.classList.toggle('active', i === currentPage));
  const pct = (currentPage / (totalPages - 1)) * 100;
  progressFill.style.width = pct + '%';

  // Music page mood
  if (currentPage === 5) {
    document.body.classList.add('music-mood');
  } else {
    document.body.classList.remove('music-mood');
  }
}

/* Nav dots */
navDots.forEach((dot, i) => {
  dot.addEventListener('click', () => goToPage(i));
});

/* Next buttons */
document.querySelectorAll('.next-btn').forEach(btn => {
  btn.addEventListener('click', () => goToPage(currentPage + 1));
});

/* Start / see-you buttons */
document.getElementById('start-btn').addEventListener('click', () => goToPage(1));
document.getElementById('see-you-btn').addEventListener('click', () => goToPage(0));

/* Keyboard navigation */
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') goToPage(currentPage + 1);
  if (e.key === 'ArrowUp'   || e.key === 'ArrowLeft')  goToPage(currentPage - 1);
});

/* Wheel navigation */
let wheelCooldown = false;
window.addEventListener('wheel', e => {
  if (wheelCooldown) return;
  wheelCooldown = true;
  if (e.deltaY > 30)       goToPage(currentPage + 1);
  else if (e.deltaY < -30) goToPage(currentPage - 1);
  setTimeout(() => { wheelCooldown = false; }, 1200);
}, { passive: true });

/* Touch/swipe navigation */
let touchStartY = 0;
window.addEventListener('touchstart', e => { touchStartY = e.touches[0].clientY; }, { passive: true });
window.addEventListener('touchend', e => {
  const diff = touchStartY - e.changedTouches[0].clientY;
  if (Math.abs(diff) > 50) goToPage(currentPage + (diff > 0 ? 1 : -1));
}, { passive: true });

/* ════════════════════════════════════════════
   MUSIC PLAYER
════════════════════════════════════════════ */
let isPlaying = false;

/* ── YouTube Player Logic ── */
let ytPlayer;
function onYouTubeIframeAPIReady() {
  ytPlayer = new YT.Player('yt-player-container', {
    height: '0',
    width: '0',
    videoId: 'uV_5eEvamoQ', // Golden Hour - JVKE
    playerVars: {
      'autoplay': 0,
      'controls': 0,
      'showinfo': 0,
      'rel': 0,
      'loop': 1,
      'playlist': 'uV_5eEvamoQ'
    },
    events: {
      'onReady': () => console.log('YT Player Ready')
    }
  });
}

playBtn.addEventListener('click', toggleMusic);

function toggleMusic() {
  if (isPlaying) {
    if (ytPlayer && ytPlayer.pauseVideo) {
      ytPlayer.pauseVideo();
    } else {
      audio.pause();
    }
    vinyl.classList.remove('spinning');
    visualizer.classList.remove('playing');
    playIcon.style.display  = 'block';
    pauseIcon.style.display = 'none';
    clearInterval(musicTimer);
  } else {
    if (ytPlayer && ytPlayer.playVideo) {
      ytPlayer.playVideo();
    } else {
      audio.play().catch(() => {});
    }
    
    vinyl.classList.add('spinning');
    visualizer.classList.add('playing');
    playIcon.style.display  = 'none';
    pauseIcon.style.display = 'block';

    // Randomise bar heights for visual effect
    randomiseBars();
    musicTimer = setInterval(randomiseBars, 600);
  }
  isPlaying = !isPlaying;
}

function randomiseBars() {
  document.querySelectorAll('.bar').forEach(bar => {
    const h = Math.floor(Math.random() * 70 + 20);
    bar.style.setProperty('--h', h + '%');
  });
  // Fake progress
  musicProgress = Math.min(musicProgress + 0.8, 100);
  if (musicProgressEl) musicProgressEl.style.width = musicProgress + '%';
}

/* Assign bar index for varied speed */
document.querySelectorAll('.bar').forEach((bar, i) => {
  bar.style.setProperty('--i', i);
});

/* ════════════════════════════════════════════
   CHAT REVEAL (Memory 01)
════════════════════════════════════════════ */
const revealBtn = document.getElementById('reveal-chat-btn');
const revealPanel = document.getElementById('chat-reveal-panel');
if (revealBtn && revealPanel) {
  revealBtn.addEventListener('click', () => {
    const isOpen = revealPanel.classList.toggle('open');
    revealBtn.setAttribute('aria-expanded', String(isOpen));
  });
}

/* ════════════════════════════════════════════
   GIFT ENVELOPE (Page 6)
════════════════════════════════════════════ */
const giftEnvelope = document.getElementById('gift-envelope');
const giftHint    = document.getElementById('gift-hint');
if (giftEnvelope) {
  giftEnvelope.addEventListener('click', () => {
    giftEnvelope.classList.add('opened');
    if (giftHint) giftHint.classList.add('hidden');
  });
}

/* ════════════════════════════════════════════
   DISTANCE MAP ANIMATION (trigger on page 4)
════════════════════════════════════════════ */
let lmap = null;
let mapInitialized = false;

function initLeafletMap() {
  if (mapInitialized) return;
  mapInitialized = true;
  
  lmap = L.map('leaflet-bg', {
    center: [15.5868, 100.4176], 
    zoom: 6.5,
    zoomControl: false,
    dragging: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
    touchZoom: false,
    attributionControl: false
  });

  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 19
  }).addTo(lmap);

  lmap.on('moveend zoomend load', updateOverlay);
  updateOverlay();
}

function updateOverlay() {
  if (!lmap) return;
  const p1 = lmap.latLngToContainerPoint([16.8211, 100.2659]); // Phitsanulok (You)
  const p2 = lmap.latLngToContainerPoint([14.3525, 100.5694]); // Ayutthaya (Me)

  const dotYou = document.getElementById('dot-you');
  const dotMe = document.getElementById('dot-me');
  const arcPath = document.getElementById('arc-path');

  if (dotYou && dotMe && arcPath) {
    dotYou.style.left = p1.x + 'px';
    dotYou.style.top = p1.y + 'px';
    
    dotMe.style.left = p2.x + 'px';
    dotMe.style.top = p2.y + 'px';

    // Draw curved arc from p1 to p2
    const cx = (p1.x + p2.x) / 2 + 50; 
    const cy = (p1.y + p2.y) / 2;
    arcPath.setAttribute('d', `M ${p1.x},${p1.y} Q ${cx},${cy} ${p2.x},${p2.y}`);
  }
}

const observer = new MutationObserver(mutations => {
  mutations.forEach(mutation => {
    if (mutation.attributeName === 'class') {
      const page4 = document.getElementById('page-distance');
      if (page4.classList.contains('active')) {
        initLeafletMap();
        setTimeout(() => {
          if(lmap) lmap.invalidateSize();
          updateOverlay();
          document.getElementById('arc-path').style.animation = 'none';
          void document.getElementById('arc-path').offsetWidth;
          document.getElementById('arc-path').style.animation = 'draw-arc 2s 0.5s forwards ease-in-out';
        }, 100);
      }
    }
  });
});
const pageDistance = document.getElementById('page-distance');
if (pageDistance) {
  observer.observe(pageDistance, { attributes: true, attributeFilter: ['class'] });
}
