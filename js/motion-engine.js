/* ==========================================================================
   FXWINNERS — Motion Graphics Engine
   1. Scroll Progress Laser + Scroll-Down / Scroll-Up Pop-Out Reveal Engine
   2. 3D Magnetic Tilt & Parallax on FXWINNERS Hero Logo & Discipline Frame
   3. Ambient Particle Canvas Loops (fire embers + ice shards / golden motes)
   STRICTLY never touches any live candle chart canvas.
   ========================================================================== */

(function () {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Scroll Progress Laser & Direction Tracking ---------- */
  const header = document.querySelector('.site-header');
  let lastY = window.scrollY || 0;

  function updateScroll() {
    const y = window.scrollY || 0;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = Math.min(1, Math.max(0, y / max));
    const dir = y >= lastY ? 1 : -1;
    document.documentElement.style.setProperty('--scroll-p', p.toFixed(4));
    document.documentElement.style.setProperty('--scroll-dir', String(dir));
    if (header) header.classList.toggle('scrolled', y > 18);

    // Subtle scroll-linked parallax on hero & discipline graphic stages
    if (!prefersReduced) {
      document.querySelectorAll('[data-parallax]').forEach((el) => {
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        if (rect.bottom < -200 || rect.top > vh + 200) return;
        const speed = parseFloat(el.dataset.parallax) || 0.08;
        const centerOffset = (rect.top + rect.height / 2 - vh / 2) * speed;
        const scalePop = 1 + Math.max(0, 1 - Math.abs(rect.top + rect.height / 2 - vh / 2) / (vh * 0.85)) * 0.035;
        el.style.transform = `translate3d(0, ${centerOffset.toFixed(1)}px, 0) scale(${scalePop.toFixed(4)})`;
      });
    }

    lastY = y;
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => {
        updateScroll();
        ticking = false;
      });
    }
  }, { passive: true });
  updateScroll();

  /* ---------- 2. Scroll-Down & Scroll-Up Pop-Out Reveal Observer ---------- */
  function initReveals() {
    const items = document.querySelectorAll('[data-reveal]');
    if (prefersReduced || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('in-view'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          if (entry.isIntersecting) {
            el.classList.add('in-view');
            el.classList.remove('is-above');
          } else {
            // Re-arm reveal smoothly whether scrolled above or below!
            el.classList.remove('in-view');
            if (entry.boundingClientRect.top < 0) {
              el.classList.add('is-above');
            } else {
              el.classList.remove('is-above');
            }
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    items.forEach((el) => observer.observe(el));
    window.__fxwRefreshReveals = () => {
      document.querySelectorAll('[data-reveal]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          el.classList.add('in-view');
          el.classList.remove('is-above');
        }
      });
    };
  }

  /* ---------- 3. Interactive 3D Tilt on Brand Motion Frames ---------- */
  function initTilt(selector) {
    if (prefersReduced) return;
    document.querySelectorAll(selector).forEach((stage) => {
      const frame = stage.querySelector('.fx-motion-frame') || stage;
      stage.addEventListener('pointermove', (e) => {
        const r = stage.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        const rx = (-ny * 10).toFixed(2);
        const ry = (nx * 12).toFixed(2);
        frame.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.02)`;
      });
      stage.addEventListener('pointerleave', () => {
        frame.style.transform = '';
      });
    });
  }

  /* ---------- 4. Living Particle Canvas Loops (ONLY on artwork frames!) ---------- */
  function initParticles(canvasId, mode) {
    const cv = document.getElementById(canvasId);
    if (!cv || prefersReduced) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let W = 0, H = 0;
    const resize = () => {
      const r = cv.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width;
      H = r.height;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count = mode === 'fire-ice' ? 46 : 36;
    const particles = Array.from({ length: count }, (_, idx) => createParticle(mode, idx, W || 420, H || 420));

    function createParticle(m, idx, w, h) {
      if (m === 'fire-ice') {
        const isFire = idx % 2 === 0;
        return {
          x: isFire ? Math.random() * w * 0.52 : w * 0.48 + Math.random() * w * 0.52,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.55 + (isFire ? 0.15 : -0.15),
          vy: -(0.45 + Math.random() * 1.15),
          r: 1.1 + Math.random() * 2.4,
          alpha: 0.25 + Math.random() * 0.65,
          life: Math.random() * 180,
          maxLife: 140 + Math.random() * 120,
          isFire,
        };
      }
      // Golden sunrise motes for Discipline summit
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -(0.2 + Math.random() * 0.55),
        r: 1 + Math.random() * 2.2,
        alpha: 0.2 + Math.random() * 0.6,
        life: Math.random() * 200,
        maxLife: 160 + Math.random() * 140,
        isFire: false,
      };
    }

    function step() {
      if (W > 0 && H > 0 && cv.offsetParent !== null) {
        ctx.clearRect(0, 0, W, H);
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx + Math.sin(p.life * 0.04) * 0.28;
          p.y += p.vy;
          p.life++;

          const progress = p.life / p.maxLife;
          const fade = Math.sin(progress * Math.PI);
          if (p.life >= p.maxLife || p.y < -10) {
            particles[i] = createParticle(mode, i, W, H);
            particles[i].y = H + 6;
            continue;
          }

          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha * fade);
          if (mode === 'fire-ice') {
            ctx.fillStyle = p.isFire ? '#ff7c3a' : '#5ce1ff';
            ctx.shadowColor = p.isFire ? '#ff4a26' : '#00c8ff';
          } else {
            ctx.fillStyle = '#ffe08a';
            ctx.shadowColor = '#f5b942';
          }
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- Init ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initReveals();
    initTilt('.fx-motion-stage');
    initParticles('hero-particles', 'fire-ice');
    initParticles('discipline-particles', 'gold');
    updateScroll();
  });
})();
