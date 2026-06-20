// ===== Tahun footer =====
document.getElementById('year').textContent = new Date().getFullYear();

// ===== Navbar scroll state =====
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 20);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// ===== Mobile menu =====
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
const toggleMenu = (open) => {
  const isOpen = open ?? !navLinks.classList.contains('open');
  navLinks.classList.toggle('open', isOpen);
  navToggle.classList.toggle('open', isOpen);
  navToggle.setAttribute('aria-expanded', String(isOpen));
};
navToggle.addEventListener('click', () => toggleMenu());
navLinks.querySelectorAll('a').forEach(a =>
  a.addEventListener('click', () => toggleMenu(false))
);

// ===== Scroll reveal + stagger =====
const revealEls = document.querySelectorAll('.reveal');
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add('in');
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

revealEls.forEach((el) => io.observe(el));
// stagger within grids
document.querySelectorAll('.feature-grid, .testi-grid, .faq-list').forEach((grid) => {
  grid.querySelectorAll('.reveal').forEach((el, i) => {
    el.style.setProperty('--d', `${i * 0.08}s`);
  });
});

// ===== Speed counter (hero) =====
const speedEl = document.getElementById('speedCounter');
if (speedEl) {
  const target = 300;
  let started = false;
  const runCount = () => {
    if (started) return;
    started = true;
    const dur = 1400, t0 = performance.now();
    const step = (now) => {
      const p = Math.min((now - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      speedEl.textContent = Math.round(eased * target);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const heroIo = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) { runCount(); heroIo.disconnect(); }
  }, { threshold: 0.4 });
  heroIo.observe(speedEl);
}

// ===== Coverage form -> WhatsApp =====
const form = document.getElementById('coverageForm');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.name.value.trim();
    const area = form.area.value.trim();
    const text =
      `Halo HAI.net! Saya ${name}, ingin cek ketersediaan jaringan di area: ${area}. ` +
      `Mohon info paket dan proses pemasangannya. Terima kasih.`;
    const url = `https://wa.me/6282283023084?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener');
  });
}

// ===== Subtle parallax on hero visual =====
const heroVisual = document.querySelector('.hero-visual');
if (heroVisual && window.matchMedia('(pointer:fine)').matches) {
  const heroSection = document.querySelector('.hero');
  heroSection.addEventListener('mousemove', (e) => {
    const r = heroSection.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    heroVisual.style.transform = `translate3d(${x * 16}px, ${y * 16}px, 0)`;
  });
  heroSection.addEventListener('mouseleave', () => {
    heroVisual.style.transform = 'translate3d(0,0,0)';
  });
}

// ===== Electric cursor trail =====
// A full-screen, click-through canvas that draws crackling violet→cyan
// lightning following the pointer's direction, with sparks that fade out.
(function () {
  const fine = window.matchMedia && window.matchMedia('(pointer:fine)').matches;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (!fine || reduce) return;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%',
    pointerEvents: 'none', zIndex: '9999',
  });
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = 0, H = 0;
  const resize = () => {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  const segments = [];   // {x1,y1,x2,y2,life}
  const sparks = [];     // {x,y,vx,vy,life}
  let last = null;
  let running = false;
  let lastZap = 0;

  const jagged = (x1, y1, x2, y2, offset) => {
    const dx = x2 - x1, dy = y2 - y1;
    const dist = Math.hypot(dx, dy) || 1;
    const steps = Math.max(2, Math.min(10, Math.round(dist / 12)));
    const nx = -dy / dist, ny = dx / dist; // unit perpendicular
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const j = (i === 0 || i === steps) ? 0 : (Math.random() - 0.5) * offset;
      pts.push([x1 + dx * t + nx * j, y1 + dy * t + ny * j]);
    }
    return pts;
  };

  const stroke = (pts, color, width, blur) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.shadowColor = color; ctx.shadowBlur = blur;
    ctx.stroke();
  };

  const frame = () => {
    ctx.clearRect(0, 0, W, H);
    for (let i = segments.length - 1; i >= 0; i--) {
      const s = segments[i];
      s.life -= 0.05;
      if (s.life <= 0) { segments.splice(i, 1); continue; }
      const a = s.life;
      const dist = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
      const pts = jagged(s.x1, s.y1, s.x2, s.y2, Math.min(18, 6 + dist * 0.35));
      stroke(pts, 'rgba(167,139,250,' + (a * 0.9) + ')', 3 * a + 0.5, 14 * a); // violet glow
      stroke(pts, 'rgba(34,211,238,' + a + ')', 1.4 * a + 0.4, 8 * a);          // cyan core
      stroke(pts, 'rgba(255,255,255,' + (a * 0.85) + ')', 0.8, 4);              // white-hot center
    }
    ctx.shadowBlur = 0;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life -= 0.06; p.x += p.vx; p.y += p.vy; p.vy += 0.06;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = 'rgba(34,211,238,1)';
      ctx.shadowColor = 'rgba(34,211,238,1)'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.3, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;

    if (segments.length || sparks.length) requestAnimationFrame(frame);
    else running = false;
  };

  const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };

  window.addEventListener('pointermove', (e) => {
    const x = e.clientX, y = e.clientY;

    // Zap any button the lightning passes over (with a short cooldown)
    const btn = e.target && e.target.closest ? e.target.closest('.btn') : null;
    if (btn) {
      const now = e.timeStamp || performance.now();
      if (now - lastZap > 450) {
        lastZap = now;
        btn.classList.remove('zap');
        void btn.offsetWidth; // force reflow so the animation restarts
        btn.classList.add('zap');
        setTimeout(() => btn.classList.remove('zap'), 520);
      }
    }

    if (last) {
      const dx = x - last.x, dy = y - last.y;
      if (dx * dx + dy * dy > 9) { // ignore sub-pixel jitter
        segments.push({ x1: last.x, y1: last.y, x2: x, y2: y, life: 1 });
        if (segments.length > 26) segments.shift();
        if (Math.random() < 0.5) {
          sparks.push({ x, y, vx: (Math.random() - 0.5) * 1.6, vy: (Math.random() - 0.5) * 1.6 - 0.3, life: 1 });
        }
        last = { x, y };
        kick();
      }
    } else {
      last = { x, y };
    }
  }, { passive: true });

  window.addEventListener('mouseleave', () => { last = null; });
})();
