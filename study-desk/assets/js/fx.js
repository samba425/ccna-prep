/* Visual effects layer: 3D network globe, card tilt and glare, page transitions, count-ups and answer feedback.
   It only decorates what the app renders, so the study logic in the other scripts is unchanged. */
(function () {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isDark = () => root.getAttribute('data-theme') !== 'light';
  let lastInput = 0;

  /* ---------- 3D network globe ---------- */
  function globe() {
    const cv = document.getElementById('net3d');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, cx = 0, cy = 0, R = 0;
    let pts = [], edges = [], adj = [], stars = [], packets = [];
    let ay = 0, ax = -0.38, mx = 0, my = 0, emx = 0, emy = 0;
    const small = () => innerWidth < 760;

    function newPacket(from) {
      const a = from != null ? from : (Math.random() * pts.length) | 0;
      const nb = adj[a];
      return { a, b: nb[(Math.random() * nb.length) | 0], t: 0, s: 0.005 + Math.random() * 0.009 };
    }

    function build() {
      const n = small() ? 72 : 132;
      const golden = Math.PI * (3 - Math.sqrt(5));
      pts = [];
      for (let i = 0; i < n; i++) {
        const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i;
        pts.push({ x: Math.cos(th) * r, y, z: Math.sin(th) * r, hub: i % 11 === 0 });
      }
      edges = []; adj = pts.map(() => []);
      const seen = new Set();
      pts.forEach((p, i) => {
        pts.map((q, j) => [j, (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2])
          .filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, 3)
          .forEach(([j]) => {
            const k = i < j ? i + '-' + j : j + '-' + i;
            if (!seen.has(k)) { seen.add(k); edges.push([i, j]); adj[i].push(j); adj[j].push(i); }
          });
      });
      packets = Array.from({ length: small() ? 4 : 7 }, () => newPacket());
      stars = Array.from({ length: small() ? 30 : 70 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.1 + 0.2, d: Math.random() * 0.8 + 0.2 }));
    }

    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 1.6);
      w = innerWidth; h = innerHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(w, h) * (small() ? 0.44 : 0.34);
      cx = small() ? w * 0.5 : w * 0.72;
      cy = small() ? h * 0.4 : h * 0.5;
    }

    function draw() {
      const dark = isDark();
      const base = dark ? '150,160,180' : '71,85,105';
      const hot = dark ? '91,155,255' : '37,99,235';
      emx += (mx - emx) * 0.05; emy += (my - emy) * 0.05;
      const rotY = ay + emx * 0.5, rotX = ax + emy * 0.3;
      const cY = Math.cos(rotY), sY = Math.sin(rotY), cX = Math.cos(rotX), sX = Math.sin(rotX);
      const proj = (x, y, z) => {
        const x1 = x * cY - z * sY, z1 = x * sY + z * cY;
        const y1 = y * cX - z1 * sX, z2 = y * sX + z1 * cX;
        const f = 2.8 / (2.8 + z2);
        return { x: cx + x1 * R * f, y: cy + y1 * R * f, z: z2, d: (1 - z2) / 2 };
      };

      ctx.clearRect(0, 0, w, h);

      if (dark) {
        ctx.fillStyle = '#cfd5df';
        for (const s of stars) {
          ctx.globalAlpha = 0.05 + s.d * 0.2;
          ctx.beginPath(); ctx.arc(s.x * w - emx * 18 * s.d, s.y * h - emy * 18 * s.d, s.r, 0, 6.283); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      const halo = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.35);
      halo.addColorStop(0, `rgba(${hot},${dark ? 0.05 : 0.035})`);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 1.35, 0, 6.283); ctx.fill();

      [[0.35, 1.32, base]].forEach(([tilt, scale, col]) => {
        const ct = Math.cos(tilt), st = Math.sin(tilt);
        ctx.beginPath();
        for (let k = 0; k <= 72; k++) {
          const u = (k / 72) * 6.283;
          const x = Math.cos(u) * scale, z = Math.sin(u) * scale;
          const p = proj(x * ct, x * st, z);
          k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y);
        }
        ctx.strokeStyle = `rgba(${col},${dark ? 0.09 : 0.08})`; ctx.lineWidth = 1; ctx.stroke();
      });

      const P = pts.map((p) => proj(p.x, p.y, p.z));

      ctx.lineWidth = 1;
      for (const [a, b] of edges) {
        const p = P[a], q = P[b], d = (p.d + q.d) / 2;
        ctx.strokeStyle = `rgba(${base},${0.02 + d * (dark ? 0.16 : 0.13)})`;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      }

      for (let i = 0; i < P.length; i++) {
        const p = P[i], hub = pts[i].hub;
        const r = (0.6 + p.d * 1.4) * (hub ? 1.6 : 1);
        ctx.fillStyle = `rgba(${hub ? hot : base},${0.12 + p.d * (hub ? 0.6 : 0.4)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill();
      }

      for (let i = 0; i < packets.length; i++) {
        const k = packets[i], p = P[k.a], q = P[k.b];
        const x = p.x + (q.x - p.x) * k.t, y = p.y + (q.y - p.y) * k.t, d = p.d + (q.d - p.d) * k.t;
        ctx.fillStyle = `rgba(${hot},${0.08 + d * 0.12})`;
        ctx.beginPath(); ctx.arc(x, y, 4 + d * 3, 0, 6.283); ctx.fill();
        ctx.fillStyle = `rgba(${hot},${0.4 + d * 0.5})`;
        ctx.beginPath(); ctx.arc(x, y, 1.2 + d * 1.1, 0, 6.283); ctx.fill();
        if (!reduce) { k.t += k.s; if (k.t >= 1) packets[i] = newPacket(k.b); }
      }
    }

    let running = true;
    function loop() {
      if (running) { ay += 0.0018; draw(); }
      requestAnimationFrame(loop);
    }

    build(); resize();
    let rt;
    addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { const wasSmall = R && (w < 760); resize(); if (wasSmall !== small()) build(); if (reduce) draw(); }, 120);
    });
    if (finePointer) {
      addEventListener('pointermove', (e) => { mx = (e.clientX / w - 0.5) * 2; my = (e.clientY / h - 0.5) * 2; }, { passive: true });
    }
    document.addEventListener('visibilitychange', () => { running = !document.hidden; });
    new MutationObserver(() => draw()).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    if (reduce) draw(); else loop();
  }

  /* ---------- tilt + glare ---------- */
  const TILT = '.stat, .topic-card, .panel, .qcard, .hop-card, .empty, .page-head.hero';
  let current = null;
  function resetTilt(el) {
    el.classList.remove('tilting');
    el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
  }
  function onTilt(e) {
    const el = e.target.closest ? e.target.closest(TILT) : null;
    if (el !== current) { if (current) resetTilt(current); current = el; if (el) el.classList.add('tilting'); }
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
    el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    const max = el.matches('.qcard, .hop-card') ? 0 : r.width > 640 ? 0.8 : r.width > 380 ? 2.5 : 5;
    el.style.setProperty('--rx', ((0.5 - py) * max).toFixed(2) + 'deg');
    el.style.setProperty('--ry', ((px - 0.5) * max).toFixed(2) + 'deg');
  }

  /* ---------- ripple ---------- */
  function onPress(e) {
    lastInput = performance.now();
    if (reduce) return;
    const b = e.target.closest('.btn, .opt, .seg button, .nav a, .copt, .icon-btn');
    if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2;
    const s = document.createElement('span');
    s.className = 'fx-ripple';
    s.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
    b.append(s);
    setTimeout(() => s.remove(), 700);
  }

  /* ---------- decorating rendered views ---------- */
  function countUp(el) {
    el.dataset.fx = '1';
    const node = el.firstChild;
    const m = node && node.nodeType === 3 ? node.nodeValue.trim().match(/^(\d+)(%?)$/) : null;
    if (!m || reduce) return;
    const end = +m[1];
    if (!end) return;
    const t0 = performance.now(), dur = 900 + Math.min(end, 2000) * 0.25;
    (function tick(t) {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      node.nodeValue = Math.round(end * e) + m[2];
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }

  function wavePorts(el) {
    el.dataset.fx = '1';
    if (reduce) return;
    Array.prototype.forEach.call(el.children, (p, i) => p.style.setProperty('--i', i));
    el.classList.add('fx-wave');
  }

  function banner(el) {
    el.dataset.fx = '1';
    if (performance.now() - lastInput > 1500) return;
    if (el.classList.contains('ok')) el.classList.add('fx-success');
    else if (el.classList.contains('bad')) {
      const c = el.closest('.qcard');
      if (c) { c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }
    }
  }

  const HERO = '<div class="hero-3d" aria-hidden="true"><div class="core">' +
    '<div class="cube">' + [1, 2, 3, 4, 5, 6].map((i) => `<span class="f f${i}"></span>`).join('') + '</div>' +
    '<div class="cube inner">' + [1, 2, 3, 4, 5, 6].map((i) => `<span class="f f${i}"></span>`).join('') + '</div>' +
    '<i class="ring r1"></i><i class="ring r2"></i><i class="ring r3"></i></div></div>';
  function hero(v) {
    const path = location.hash.replace(/^#\/?/, '');
    if (path && !path.startsWith('dashboard')) return;
    const ph = v.querySelector('.page-head');
    if (!ph || ph.classList.contains('hero')) return;
    ph.classList.add('hero');
    ph.insertAdjacentHTML('beforeend', HERO);
  }

  const REVEAL = '.hop, .topic-card, .check, .viz, .oa, .remember li';
  const io = !reduce && 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('sr-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -6% 0px' })
    : null;

  function decorate(v) {
    let i = 0;
    Array.prototype.forEach.call(v.children, (el) => {
      if (el.dataset.fx) return;
      el.dataset.fx = '1';
      if (reduce) return;
      el.style.setProperty('--i', Math.min(i++, 8));
      el.classList.add('fx-in');
    });
    v.querySelectorAll('.stat .v:not([data-fx])').forEach(countUp);
    v.querySelectorAll('.ports:not([data-fx])').forEach(wavePorts);
    v.querySelectorAll('.result-banner:not([data-fx])').forEach(banner);
    v.querySelectorAll(REVEAL).forEach((el) => {
      if (el.dataset.sr) return;
      el.dataset.sr = '1';
      if (!io || el.closest('.fx-in') && el.getBoundingClientRect().top < innerHeight) return;
      el.classList.add('sr'); io.observe(el);
    });
    hero(v);
  }

  function watchView() {
    const v = document.getElementById('view');
    if (!v) return;
    let pending = false;
    new MutationObserver(() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; decorate(v); });
    }).observe(v, { childList: true, subtree: true });
    decorate(v);
  }

  /* ---------- init ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    globe();
    watchView();
    document.addEventListener('pointerdown', onPress, { passive: true });
    document.addEventListener('keydown', () => { lastInput = performance.now(); });
    if (finePointer && !reduce) {
      document.addEventListener('pointermove', onTilt, { passive: true });
      const spot = document.querySelector('.spotlight');
      if (spot) document.addEventListener('pointermove', (e) => {
        spot.style.setProperty('--sx', e.clientX + 'px'); spot.style.setProperty('--sy', e.clientY + 'px');
      }, { passive: true });
    }
    const tb = document.getElementById('theme-btn');
    if (tb) tb.addEventListener('click', () => {
      root.classList.add('theme-anim');
      setTimeout(() => root.classList.remove('theme-anim'), 650);
      const meta = document.querySelector('meta[name="theme-color"]');
      setTimeout(() => { if (meta) meta.content = isDark() ? '#0a0c10' : '#f4f5f7'; }, 0);
    });
  });
})();
