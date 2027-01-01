// ÉVEIL : animation plein écran. Le Slime de base se charge, explose, puis le Slime éveillé apparaît.
// playEveilFx(data, onDone) : toucher l'écran (après une seconde) passe l'animation.
// À la fin, tout est retiré puis onDone() est appelé.
(function () {
  const T_BURST = 1.15;   // explosion (s)
  const T_END = 3.6;      // fin automatique (s)
  const SKIP_DELAY = 0.8; // toucher ne passe l'animation qu'après ce délai (s)

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[(Math.random() * arr.length) | 0];

  function rgba(hex, a) {
    const s = String(hex);
    if (!/^#[0-9a-f]{6}$/i.test(s)) return `rgba(232,121,249,${a})`;
    const n = parseInt(s.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  // Petit sprite « étincelle » (dégradé radial), réutilisé pour toutes les particules
  function sprite(couleur) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, '#ffffff');
    d.addColorStop(0.3, couleur);
    d.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = d;
    g.fillRect(0, 0, 64, 64);
    return c;
  }

  let actif = null; // une seule animation à la fois

  window.playEveilFx = function (data, onDone) {
    if (actif) actif.stop();
    document.getElementById('eveil-fx')?.remove();

    const col = (typeof ELEMENTS !== 'undefined' && ELEMENTS[data.elem] && ELEMENTS[data.elem].color) || '#e879f9';
    const fx = document.createElement('div');
    fx.id = 'eveil-fx';
    fx.style.setProperty('--ef-col', col);
    fx.innerHTML = `
      <div class="ef-box">
        <canvas class="ef-canvas"></canvas>
        <div class="ef-stage">
          <div class="ef-halo"></div>
          <div class="ef-gem ef-base">${renderGemVisual(data, false)}</div>
          <div class="ef-gem ef-awk">${renderGemVisual(data, true)}</div>
        </div>
        <div class="ef-text">
          <div class="ef-title">ÉVEIL !</div>
          <div class="ef-name">${data.name}</div>
        </div>
      </div>
      <div class="ef-skip">Touche l'écran pour passer</div>`;
    document.body.appendChild(fx);

    const box = fx.querySelector('.ef-box');
    const cv = fx.querySelector('.ef-canvas');
    const ctx = cv.getContext('2d');
    const DPR = Math.min(2, window.devicePixelRatio || 1);
    const W = (cv.width = Math.round(window.innerWidth * DPR));
    const H = (cv.height = Math.round(window.innerHeight * DPR));
    const st = fx.querySelector('.ef-stage').getBoundingClientRect();
    const cx = (st.left + st.width / 2) * DPR;
    const cy = (st.top + st.height / 2) * DPR;
    const R = Math.hypot(W, H) / 2;
    const sprites = ['#fde047', '#f0abfc', '#a855f7', '#67e8f9', '#ffffff', col].map(sprite);

    const parts = [];
    const rings = [];
    let burst = false, nextRing = 0, finished = false, raf = 0;
    let t0 = null, last = 0, elapsed = 0;

    function star(x, y, r, rot) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = rot + (i * Math.PI) / 4, rr = i % 2 ? r * 0.38 : r;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Charge : des étincelles convergent vers le Slime
    function spawnCharge(dt, charge) {
      const n = dt * (70 + 230 * charge);
      let k = Math.floor(n) + (Math.random() < n - Math.floor(n) ? 1 : 0);
      for (; k > 0; k--) {
        const a = Math.random() * Math.PI * 2;
        const d = R * rnd(0.5, 0.75);
        const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
        const life = rnd(0.45, 0.85), tang = rnd(-0.6, 0.6);
        parts.push({
          kind: 'dot', x, y,
          vx: ((cx - x) + (y - cy) * tang) / life,
          vy: ((cy - y) - (x - cx) * tang) / life,
          g: 0, drag: 0, life, max: life, size: rnd(14, 30) * DPR, spr: pick(sprites),
        });
      }
    }

    // Explosion : étincelles, étoiles et anneaux de choc
    function explode() {
      for (let i = 0; i < 170; i++) {
        const a = Math.random() * Math.PI * 2, v = rnd(380, 1250) * DPR;
        parts.push({
          kind: 'dot', x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          g: 240 * DPR, drag: rnd(1.6, 2.6), life: rnd(0.9, 1.9), max: 1.9,
          size: rnd(16, 40) * DPR, spr: pick(sprites),
        });
      }
      for (let i = 0; i < 64; i++) {
        const a = Math.random() * Math.PI * 2, v = rnd(300, 950) * DPR;
        parts.push({
          kind: 'star', x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          g: 110 * DPR, drag: rnd(1.2, 2.0), life: rnd(1.0, 2.1), max: 2.1,
          size: rnd(14, 28) * DPR, rot: rnd(0, 6.28), spin: rnd(-9, 9),
          col: pick(['#fde047', '#ffffff', '#f0abfc', col]),
        });
      }
      [0, 0.07, 0.16, 0.28].forEach((d, i) =>
        rings.push({ t: T_BURST + d, dur: rnd(0.8, 1.1), w: (16 - i * 2) * DPR, hue: i * 70 }));
    }

    function step(t, dt) {
      const charge = clamp(t / T_BURST, 0, 1);
      const cs = charge * charge * (3 - 2 * charge); // adoucissement
      const k = t - T_BURST;                          // temps écoulé depuis l'explosion

      if (!burst && t >= T_BURST) { burst = true; explode(); nextRing = T_BURST + 0.34; }
      if (!burst) spawnCharge(dt, cs);
      else if (t > nextRing && t < T_END - 0.9) {
        rings.push({ t, dur: 1.0, w: 10 * DPR, hue: rnd(0, 360) });
        nextRing = t + 0.24;
      }

      // Secousse : légère pendant la charge, violente à l'explosion, puis elle retombe (en px CSS)
      const amp = burst ? 26 * Math.exp(-k * 4.2) : 1.5 + 9 * cs * cs;
      box.style.transform = amp > 0.4
        ? `translate(${rnd(-amp, amp).toFixed(1)}px, ${rnd(-amp, amp).toFixed(1)}px)`
        : '';

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';

      // Rayons qui tournent, teinte changeante
      const rayA = clamp(0.05 + 0.16 * cs + (burst ? 0.32 * Math.exp(-k * 3.2) : 0), 0, 0.85);
      const N = 18, rot = t * 0.45, L = R * 1.5;
      for (let i = 0; i < N; i++) {
        const a1 = rot + (i / N) * Math.PI * 2, a2 = a1 + (Math.PI / N) * 0.6;
        ctx.fillStyle = `hsla(${(t * 70 + i * 20) % 360}, 100%, 62%, ${rayA})`;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a1) * L, cy + Math.sin(a1) * L);
        ctx.lineTo(cx + Math.cos(a2) * L, cy + Math.sin(a2) * L);
        ctx.closePath();
        ctx.fill();
      }

      // Cœur lumineux
      const gI = clamp(0.2 + 0.8 * cs + (burst ? 0.9 * Math.exp(-k * 4) : 0), 0, 1.2);
      const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.55);
      grd.addColorStop(0, `rgba(255,255,255,${clamp(gI * 0.75, 0, 1)})`);
      grd.addColorStop(0.35, rgba(col, clamp(gI * 0.6, 0, 1)));
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, W, H);

      // Anneaux de choc (teinte qui tourne)
      for (let i = rings.length - 1; i >= 0; i--) {
        const rg = rings[i];
        const p = (t - rg.t) / rg.dur;
        if (p >= 1) { rings.splice(i, 1); continue; }
        if (p <= 0) continue;
        const rad = (0.12 + (1 - Math.pow(1 - p, 3)) * 1.3) * R;
        ctx.globalAlpha = 1 - p;
        ctx.strokeStyle = `hsl(${(rg.hue + t * 220) % 360}, 100%, 68%)`;
        ctx.lineWidth = rg.w * (1 - p) + 1;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Étincelles et étoiles
      for (const p of parts) {
        const dec = Math.exp(-p.drag * dt);
        p.vx *= dec;
        p.vy = p.vy * dec + p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) continue;
        const a = clamp(p.life / p.max, 0, 1);
        ctx.globalAlpha = a;
        if (p.kind === 'dot') {
          const s = p.size * (0.35 + 0.65 * a);
          ctx.drawImage(p.spr, p.x - s / 2, p.y - s / 2, s, s);
        } else {
          p.rot += p.spin * dt;
          ctx.fillStyle = p.col;
          star(p.x, p.y, p.size * (0.45 + 0.55 * a), p.rot);
        }
      }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
      ctx.globalAlpha = 1;

      // Flash blanc à l'explosion
      if (burst) {
        const fl = 0.9 * Math.exp(-k * 7);
        if (fl > 0.01) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = `rgba(255,255,255,${fl})`;
          ctx.fillRect(0, 0, W, H);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    function finish() {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      if (actif === moi) actif = null;
      fx.classList.add('ef-out');
      setTimeout(() => {
        fx.remove();
        if (typeof onDone === 'function') onDone();
      }, 430);
    }

    function frame(now) {
      if (finished) return;
      if (t0 === null) { t0 = now; last = now; }
      elapsed = (now - t0) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(elapsed, dt);
      if (elapsed >= T_END) { finish(); return; }
      raf = requestAnimationFrame(frame);
    }

    const moi = {
      stop() {
        finished = true;
        cancelAnimationFrame(raf);
        fx.remove();
        if (actif === moi) actif = null;
      },
    };
    actif = moi;
    fx.addEventListener('click', () => { if (elapsed >= SKIP_DELAY) finish(); });
    playSound('summon5');
    raf = requestAnimationFrame(frame);
  };
})();
