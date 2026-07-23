/* =========================================================================
   JAGUAR — ENERGY DRINK · main.js (Vanilla JS, sem dependências)
   ========================================================================= */
(() => {
  'use strict';

  const doc = document;
  const qs = (s, ctx) => (ctx || doc).querySelector(s);
  const qsa = (s, ctx) => Array.from((ctx || doc).querySelectorAll(s));
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  /* ---------------------------------------------------------------------
     0. CAN CUTOUT — remove fundo branco do embalagem.png via canvas
     --------------------------------------------------------------------- */
  const CanCutout = (() => {
    const cache = new Map();

    function process(imgEl) {
      const src = imgEl.getAttribute('src');
      if (!src || !src.includes('embalagem.png')) return;

      if (cache.has(src)) {
        applyResult(imgEl, cache.get(src));
        return;
      }

      const loader = new Image();
      loader.crossOrigin = 'anonymous';
      loader.onload = () => {
        try {
          const canvas = doc.createElement('canvas');
          canvas.width = loader.naturalWidth;
          canvas.height = loader.naturalHeight;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(loader, 0, 0);
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const px = data.data;
          const threshold = 236;
          const soft = 40;
          for (let i = 0; i < px.length; i += 4) {
            const r = px[i], g = px[i + 1], b = px[i + 2];
            const min = Math.min(r, g, b);
            if (min > threshold - soft) {
              const t = clamp((min - (threshold - soft)) / soft, 0, 1);
              px[i + 3] = Math.round(px[i + 3] * (1 - t));
            }
          }
          ctx.putImageData(data, 0, 0);
          const url = canvas.toDataURL('image/png');
          cache.set(src, url);
          applyResult(imgEl, url);
        } catch (err) {
          /* Canvas tainted (ex: aberto via file:// sem servidor) — mantém original */
        }
      };
      loader.src = src;
    }

    function applyResult(imgEl, url) {
      imgEl.dataset.cutout = 'true';
      imgEl.style.transition = 'opacity .3s ease';
      imgEl.style.opacity = '0';
      const swap = new Image();
      swap.onload = () => { imgEl.src = url; imgEl.style.opacity = '1'; };
      swap.src = url;
    }

    function init() {
      qsa('img[src*="embalagem.png"]').forEach(process);
    }

    return { init };
  })();

  /* ---------------------------------------------------------------------
     1. PRELOADER
     --------------------------------------------------------------------- */
  const Preloader = (() => {
    const el = qs('#preloader');
    const fill = qs('#preloaderFill');
    let progress = 0;
    let timer = null;

    function tick() {
      progress = clamp(progress + (1 - progress) * 0.12 + 0.01, 0, 0.92);
      if (fill) fill.style.width = (progress * 100).toFixed(1) + '%';
      timer = requestAnimationFrame(tick);
    }

    function finish() {
      cancelAnimationFrame(timer);
      if (fill) fill.style.width = '100%';
      setTimeout(() => {
        el && el.classList.add('is-done');
        doc.body.classList.remove('is-loading');
        doc.dispatchEvent(new CustomEvent('jaguar:ready'));
      }, 320);
    }

    function init() {
      doc.body.classList.add('is-loading');
      tick();
      const done = () => finish();
      if (doc.readyState === 'complete') {
        setTimeout(done, 500);
      } else {
        window.addEventListener('load', () => setTimeout(done, 400), { once: true });
        setTimeout(done, 3200); // fallback de segurança
      }
    }

    return { init };
  })();

  /* ---------------------------------------------------------------------
     2. CUSTOM CURSOR
     --------------------------------------------------------------------- */
  const Cursor = (() => {
    if (isTouch) return { init() {} };
    const cursor = qs('#cursor');
    const dot = qs('.cursor__dot', cursor);
    const ring = qs('.cursor__ring', cursor);
    let mx = -100, my = -100, rx = -100, ry = -100;

    function raf() {
      rx = lerp(rx, mx, 0.18);
      ry = lerp(ry, my, 0.18);
      if (dot) dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%,-50%)`;
      if (ring) ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
      requestAnimationFrame(raf);
    }

    function init() {
      if (!cursor) return;
      window.addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; cursor.classList.remove('is-hidden'); }, { passive: true });
      window.addEventListener('mouseleave', () => cursor.classList.add('is-hidden'));
      doc.addEventListener('mouseover', (e) => {
        if (e.target.closest('[data-cursor="link"], a, button')) cursor.classList.add('is-link');
      });
      doc.addEventListener('mouseout', (e) => {
        if (e.target.closest('[data-cursor="link"], a, button')) cursor.classList.remove('is-link');
      });
      raf();
    }
    return { init };
  })();

  /* ---------------------------------------------------------------------
     3. HEADER — scroll state, hide on scroll down, mobile nav
     --------------------------------------------------------------------- */
  const Header = (() => {
    const header = qs('#siteHeader');
    const nav = qs('#siteNav');
    const toggle = qs('#navToggle');
    let lastY = window.scrollY;

    function onScroll() {
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 60);
      if (y > lastY && y > 300 && !nav.classList.contains('is-open')) {
        header.classList.add('is-hidden');
      } else {
        header.classList.remove('is-hidden');
      }
      lastY = y;
    }

    function initNavToggle() {
      if (!toggle) return;
      toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(open));
        doc.body.classList.toggle('no-scroll', open);
      });
      qsa('a', nav).forEach((a) => a.addEventListener('click', () => {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        doc.body.classList.remove('no-scroll');
      }));
    }

    function init() {
      if (!header) return;
      let ticking = false;
      window.addEventListener('scroll', () => {
        if (!ticking) {
          requestAnimationFrame(() => { onScroll(); ticking = false; });
          ticking = true;
        }
      }, { passive: true });
      initNavToggle();
    }
    return { init };
  })();

  /* ---------------------------------------------------------------------
     4. SCROLL PROGRESS BAR
     --------------------------------------------------------------------- */
  const ScrollProgress = (() => {
    const bar = qs('#scrollProgress');
    function update() {
      const h = doc.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const p = max > 0 ? (h.scrollTop / max) * 100 : 0;
      if (bar) bar.style.width = p + '%';
    }
    function init() {
      let ticking = false;
      window.addEventListener('scroll', () => {
        if (!ticking) { requestAnimationFrame(() => { update(); ticking = false; }); ticking = true; }
      }, { passive: true });
      update();
    }
    return { init };
  })();

  /* ---------------------------------------------------------------------
     5. SCROLL REVEAL ENGINE
     --------------------------------------------------------------------- */
  const Reveal = (() => {
    function splitWords() {
      qsa('.split-words').forEach((el) => {
        const text = el.textContent.trim();
        const words = text.split(/\s+/);
        el.innerHTML = words.map((w, i) => `<span class="word" style="transition-delay:${i * 40}ms">${w}&nbsp;</span>`).join('');
      });
    }

    function init() {
      splitWords();
      const targets = qsa('[data-reveal]');
      targets.forEach((el) => {
        const delay = Number(el.dataset.delay || 0);
        el.style.setProperty('--i', delay);
      });

      if (reduceMotion) {
        targets.forEach((el) => el.classList.add('is-visible'));
        return;
      }

      // Conteúdo do hero já está visível no primeiro paint (above the fold) —
      // revela imediatamente em vez de depender do IntersectionObserver, que
      // pode nunca atingir o threshold se o elemento ficar perto da borda
      // inferior da viewport.
      const heroTargets = qsa('#hero [data-reveal]');
      heroTargets.forEach((el) => el.classList.add('is-visible'));

      const scrollTargets = targets.filter((el) => !heroTargets.includes(el));

      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.16, rootMargin: '0px 0px -8% 0px' });

      targets.forEach((el) => io.observe(el));
    }
    return { init };
  })();

  /* ---------------------------------------------------------------------
     6. MAGNETIC BUTTONS + RIPPLE
     --------------------------------------------------------------------- */
  const Magnetic = (() => {
    function attach(el) {
      if (isTouch) return;
      const strength = 0.35;
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * strength}px, ${y * strength}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = 'translate(0,0)'; });
    }

    function ripple(el, e) {
      const r = el.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 1.4;
      const span = doc.createElement('span');
      span.className = 'ripple';
      span.style.width = span.style.height = size + 'px';
      span.style.left = (e.clientX - r.left - size / 2) + 'px';
      span.style.top = (e.clientY - r.top - size / 2) + 'px';
      el.appendChild(span);
      span.addEventListener('animationend', () => span.remove());
    }

    function init() {
      qsa('.magnetic').forEach((el) => {
        attach(el);
        el.addEventListener('click', (e) => ripple(el, e));
      });
    }
    return { init };
  })();

  /* ---------------------------------------------------------------------
     7. HERO — vídeo, partículas, chuva, parallax, raios
     --------------------------------------------------------------------- */
  const Hero = (() => {
    const hero = qs('#hero');
    const video = qs('#heroVideo');
    const canvas = qs('#heroFx');
    const lightning = qs('#heroLightning');
    const content = qs('.hero__content', hero);
    let ctx, w, h, dpr;
    let particles = [];
    let raf;
    let visible = true;

    function resize() {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = hero.clientWidth; h = hero.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedParticles();
    }

    function seedParticles() {
      const count = window.innerWidth < 700 ? 34 : 70;
      particles = new Array(count).fill(0).map(() => spawnParticle());
    }

    function spawnParticle(atTop) {
      const kind = Math.random() < 0.22 ? 'firefly' : 'rain';
      if (kind === 'firefly') {
        return {
          kind, x: Math.random() * w, y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.15, vy: (Math.random() - 0.5) * 0.15,
          r: Math.random() * 1.6 + 0.6, a: Math.random() * 0.6 + 0.2,
          phase: Math.random() * Math.PI * 2, speed: Math.random() * 0.02 + 0.01
        };
      }
      return {
        kind, x: Math.random() * w, y: atTop ? -10 : Math.random() * h,
        vy: Math.random() * 3 + 4, len: Math.random() * 14 + 10, a: Math.random() * 0.25 + 0.08
      };
    }

    function draw(t) {
      if (!ctx || !visible) { raf = requestAnimationFrame(draw); return; }
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        if (p.kind === 'firefly') {
          p.x += p.vx; p.y += p.vy; p.phase += p.speed;
          if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
          if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
          const glow = (Math.sin(p.phase) + 1) / 2;
          ctx.beginPath();
          ctx.fillStyle = `rgba(255, 212, 0, ${(p.a * glow).toFixed(3)})`;
          ctx.shadowColor = 'rgba(255,212,0,.9)';
          ctx.shadowBlur = 8;
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          p.y += p.vy; p.x -= p.vy * 0.15;
          ctx.shadowBlur = 0;
          ctx.strokeStyle = `rgba(200, 220, 255, ${p.a})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.len * 0.15, p.y + p.len);
          ctx.stroke();
          if (p.y > h + 20) { Object.assign(p, spawnParticle(true)); }
        }
      });
      raf = requestAnimationFrame(draw);
    }

    function initParallax() {
      if (isTouch) return;
      let tx = 0, ty = 0, cx = 0, cy = 0;
      hero.addEventListener('mousemove', (e) => {
        const r = hero.getBoundingClientRect();
        tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      });
      function loop() {
        cx = lerp(cx, tx, 0.05); cy = lerp(cy, ty, 0.05);
        if (content) content.style.transform = `translate3d(${cx * 10}px, ${cy * 6}px, 0)`;
        if (canvas) canvas.style.transform = `translate3d(${cx * -14}px, ${cy * -10}px, 0)`;
        requestAnimationFrame(loop);
      }
      loop();
    }

    function initLightning() {
      if (!lightning || reduceMotion) return;
      function strike() {
        lightning.classList.remove('is-flashing');
        void lightning.offsetWidth;
        lightning.classList.add('is-flashing');
        setTimeout(strike, 7000 + Math.random() * 9000);
      }
      setTimeout(strike, 3500);
    }

    function initVideo() {
      if (!video) return;
      const playVideo = () => {
        video.load();
        video.play().then(() => video.classList.add('is-playing')).catch(() => {});
      };
      doc.addEventListener('jaguar:ready', playVideo, { once: true });

      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          visible = entry.isIntersecting;
          if (!video.classList.contains('is-playing')) return;
          if (entry.isIntersecting) video.play().catch(() => {});
          else video.pause();
        });
      }, { threshold: 0.05 });
      io.observe(hero);
    }

    function init() {
      if (!hero || !canvas) return;
      resize();
      window.addEventListener('resize', debounce(resize, 200));
      if (!reduceMotion) { raf = requestAnimationFrame(draw); initParallax(); }
      initLightning();
      initVideo();
    }
    return { init };
  })();

  /* ---------------------------------------------------------------------
     8. ORIGEM — rotação da lata ligada ao scroll
     --------------------------------------------------------------------- */
  const Origin = (() => {
    const stage = qs('#originCanStage');
    const tilt = qs('#originCanTilt');
    let tx = 0, ty = 0, rx = 0, ry = 0;

    // Tilt sutil (poucos graus, sempre volta ao centro) — a lata é uma foto
    // plana, então girá-la muito a faria parecer torta em vez de 3D.
    function loop() {
      rx = lerp(rx, tx, 0.08);
      ry = lerp(ry, ty, 0.08);
      tilt.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      requestAnimationFrame(loop);
    }

    function init() {
      if (!stage || !tilt) return;
      if (isTouch || reduceMotion) return;

      stage.addEventListener('mousemove', (e) => {
        const r = stage.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        ty = px * 16;
        tx = py * -12;
      });
      stage.addEventListener('mouseleave', () => { tx = 0; ty = 0; });
      requestAnimationFrame(loop);
    }
    return { init };
  })();

  /* ---------------------------------------------------------------------
     9. INGREDIENTES — glow que segue o mouse
     --------------------------------------------------------------------- */
  const IngredientCards = (() => {
    function init() {
      if (isTouch) return;
      qsa('.ing-card').forEach((card) => {
        card.addEventListener('mousemove', (e) => {
          const r = card.getBoundingClientRect();
          card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
          card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
        });
      });
    }
    return { init };
  })();

  /* ---------------------------------------------------------------------
     10. BENEFÍCIOS — linhas orbitais
     --------------------------------------------------------------------- */
  const Benefits = (() => {
    function init() {
      const orbit = qs('#benefitsOrbit');
      if (!orbit) return;
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { orbit.classList.add('is-visible'); io.unobserve(orbit); } });
      }, { threshold: 0.3 });
      io.observe(orbit);
    }
    return { init };
  })();

  /* ---------------------------------------------------------------------
     12. SABORES — scroll horizontal com drag, progresso e fx por card
     --------------------------------------------------------------------- */
  const Flavors = (() => {
    const track = qs('#flavorsTrack');
    const progressFill = qs('#flavorsProgressFill');
    const cards = qsa('.flavor-card');

    function initDrag() {
      let isDown = false, startX = 0, scrollStart = 0, moved = 0;
      track.addEventListener('pointerdown', (e) => {
        isDown = true; moved = 0;
        track.classList.add('is-dragging');
        startX = e.clientX; scrollStart = track.scrollLeft;
        track.setPointerCapture(e.pointerId);
      });
      track.addEventListener('pointermove', (e) => {
        if (!isDown) return;
        const dx = e.clientX - startX;
        moved = Math.abs(dx);
        track.scrollLeft = scrollStart - dx;
      });
      const end = () => { isDown = false; track.classList.remove('is-dragging'); };
      track.addEventListener('pointerup', end);
      track.addEventListener('pointerleave', end);
    }

    function updateProgress() {
      if (!progressFill) return;
      const max = track.scrollWidth - track.clientWidth;
      const p = max > 0 ? track.scrollLeft / max : 0;
      progressFill.style.width = Math.max(p * 100, 0.5) + '%';
    }

    function initActiveObserver() {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle('is-active', entry.intersectionRatio > 0.6);
        });
      }, { root: track, threshold: [0, 0.6, 1] });
      cards.forEach((c) => io.observe(c));
    }

    function initFx() {
      if (reduceMotion) return;
      cards.forEach((card) => {
        const canvas = qs('.flavor-card__fx', card);
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        let w, h, dpr, particles = [], raf, running = false;

        function resize() {
          dpr = Math.min(window.devicePixelRatio || 1, 2);
          w = card.clientWidth; h = card.clientHeight;
          canvas.width = w * dpr; canvas.height = h * dpr;
          canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          particles = new Array(16).fill(0).map(() => ({
            x: Math.random() * w, y: Math.random() * h,
            r: Math.random() * 1.6 + 0.5, vy: -(Math.random() * 0.3 + 0.1),
            a: Math.random() * 0.5 + 0.15, phase: Math.random() * Math.PI * 2
          }));
        }

        function draw() {
          if (!running) return;
          ctx.clearRect(0, 0, w, h);
          const color = getComputedStyle(card).getPropertyValue('--flavor-color').trim() || '#FFD400';
          particles.forEach((p) => {
            p.y += p.vy; p.phase += 0.02;
            if (p.y < -10) p.y = h + 10;
            ctx.beginPath();
            ctx.fillStyle = color;
            ctx.globalAlpha = p.a * ((Math.sin(p.phase) + 1) / 2 * 0.6 + 0.4);
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.globalAlpha = 1;
          raf = requestAnimationFrame(draw);
        }

        resize();
        const io = new IntersectionObserver((entries) => {
          entries.forEach((e) => {
            running = e.isIntersecting;
            if (running) { cancelAnimationFrame(raf); draw(); }
          });
        }, { threshold: 0.1 });
        io.observe(card);
        window.addEventListener('resize', debounce(resize, 250));
      });
    }

    function init() {
      if (!track) return;
      initDrag();
      initActiveObserver();
      initFx();
      track.addEventListener('scroll', () => requestAnimationFrame(updateProgress), { passive: true });
      updateProgress();
    }
    return { init };
  })();

  /* ---------------------------------------------------------------------
     13. COMPARATIVO — barras animadas
     --------------------------------------------------------------------- */
  const Compare = (() => {
    function init() {
      const cards = qsa('.compare__card');
      if (!cards.length) return;
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
      }, { threshold: 0.25 });
      cards.forEach((c) => io.observe(c));
    }
    return { init };
  })();

  /* ---------------------------------------------------------------------
     14. LOCALIZADOR — form fake-search
     --------------------------------------------------------------------- */
  const Locator = (() => {
    function init() {
      const form = qs('#locatorForm');
      const result = qs('#locatorResult');
      if (!form) return;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const cep = qs('#locatorCep').value.trim();
        const city = qs('#locatorCity').value.trim();
        if (!cep && !city) {
          result.textContent = 'Informe um CEP ou cidade para localizar o território mais próximo.';
          return;
        }
        result.textContent = 'Rastreando o território…';
        setTimeout(() => {
          const place = city || `CEP ${cep}`;
          result.textContent = `3 pontos de venda encontrados perto de ${place}. Em breve, mais parceiros na sua região.`;
        }, 900);
      });
    }
    return { init };
  })();

  /* ---------------------------------------------------------------------
     15. FAQ — accordion
     --------------------------------------------------------------------- */
  const Faq = (() => {
    function init() {
      const items = qsa('.accordion__item');
      items.forEach((item) => {
        const trigger = qs('.accordion__trigger', item);
        trigger.addEventListener('click', () => {
          const isOpen = item.classList.contains('is-open');
          items.forEach((i) => {
            i.classList.remove('is-open');
            qs('.accordion__trigger', i).setAttribute('aria-expanded', 'false');
          });
          if (!isOpen) {
            item.classList.add('is-open');
            trigger.setAttribute('aria-expanded', 'true');
          }
        });
      });
    }
    return { init };
  })();

  /* ---------------------------------------------------------------------
     16. NEWSLETTER
     --------------------------------------------------------------------- */
  const Newsletter = (() => {
    function init() {
      const form = qs('#newsletterForm');
      if (!form) return;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const btn = qs('button', form);
        const original = btn.innerHTML;
        btn.innerHTML = '✓';
        form.querySelector('input').value = '';
        setTimeout(() => { btn.innerHTML = original; }, 2200);
      });
    }
    return { init };
  })();

  /* ---------------------------------------------------------------------
     UTIL
     --------------------------------------------------------------------- */
  function debounce(fn, wait) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
  }

  /* ---------------------------------------------------------------------
     BOOT
     --------------------------------------------------------------------- */
  function boot() {
    CanCutout.init();
    Preloader.init();
    Cursor.init();
    Header.init();
    ScrollProgress.init();
    Reveal.init();
    Magnetic.init();
    Hero.init();
    Origin.init();
    IngredientCards.init();
    Benefits.init();
    Flavors.init();
    Compare.init();
    Locator.init();
    Faq.init();
    Newsletter.init();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
