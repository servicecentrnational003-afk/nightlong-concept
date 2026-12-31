// One real candle for every Saturday, cut to burn from sunset to sunrise.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function candles(canvas, nights, pick) {
  const c = canvas.getContext('2d'), S = {}, long = Math.max(...nights.map(n => n.length)), lit = nights.map(() => 0);
  let W, H, dpr, pan = 0, sel = 0, hover = -1, on = false, raf = 0, prev = 0, sprites = [];
  const HEAD = 240; // room above the row for the light
  const pad = () => Math.max(14, W * .035), step = () => Math.max(34, (W - 2 * pad()) / nights.length), wide = () => step() * nights.length + 2 * pad() > W + 1; // a phone shows part of the row
  const pans = () => wide() ? W / 2 - step() * (sel + .5) : pad(), px = i => pan + step() * (i + .5);
  const at = x => Math.max(0, Math.min(nights.length - 1, Math.floor((x - pan) / step())));
  const size = i => { const w = Math.min(24, step() * .5), hh = w * 3.5; return { w, hh, h: (H - HEAD - hh - w * 2.6) * nights[i].length / long }; };
  const base = () => H - 6;
  function build() { // each candle twice: cold in the dark, warm in its own light
    sprites = nights.map((_, i) => {
      const { w, hh, h } = size(i), mw = Math.ceil(w * 2.4), mh = Math.ceil(h + hh + w * .8);
      return [0, 1].map(warm => {
        const o = document.createElement('canvas'); o.width = mw * dpr; o.height = mh * dpr; const q = o.getContext('2d'); q.scale(dpr, dpr); q.imageSmoothingQuality = 'high';
        const x = mw / 2, y0 = w * .8, k = S.body.width, top = S.body.height * .56, bw = w * 1.16, th = bw * top / k, rim = y0 + h;
        const flip = i % 3 === 1 ? -1 : 1; q.save(); q.translate(x, 0); q.scale(flip, 1); q.filter = 'brightness(1.55) saturate(.55)';
        if (!warm) q.drawImage(S.wick, -bw / 2, y0 - bw * .30, bw, bw * S.wick.height / S.wick.width);
        q.drawImage(S.body, 0, 0, k, top, -bw / 2, y0, bw, th); q.drawImage(S.body, 0, top, k, S.body.height * .36, -bw / 2, y0 + th - .5, bw, h - th + w * .25);
        q.restore(); q.drawImage(S.holder, x - w * 1.02, rim, w * 2.04, hh);
        q.globalCompositeOperation = 'source-atop';
        if (warm) {
          q.fillStyle = '#2a120070'; q.fillRect(0, 0, mw, mh);
          let g = q.createLinearGradient(0, y0, 0, y0 + Math.min(h, w * 9)); g.addColorStop(0, '#fff3d6'); g.addColorStop(.1, '#ffd08af2'); g.addColorStop(.3, '#f58f3fb8'); g.addColorStop(.62, '#a84f1a55'); g.addColorStop(1, '#a84f1a00'); q.fillStyle = g; q.fillRect(0, 0, mw, rim);
        } else { q.globalCompositeOperation = 'multiply'; q.fillStyle = '#7f90bd'; q.fillRect(0, 0, mw, mh); q.globalCompositeOperation = 'destination-in'; q.drawImage(sprite0(o), 0, 0, mw, mh); }
        return o;
        function sprite0(src) { const m = document.createElement('canvas'); m.width = src.width; m.height = src.height; const z = m.getContext('2d'); z.scale(dpr, dpr); z.save(); z.translate(x, 0); z.scale(flip, 1); z.drawImage(S.wick, -bw / 2, y0 - bw * .30, bw, bw * S.wick.height / S.wick.width); z.drawImage(S.body, 0, 0, k, top, -bw / 2, y0, bw, th); z.drawImage(S.body, 0, top, k, S.body.height * .36, -bw / 2, y0 + th - .5, bw, h - th + w * .25); z.restore(); z.drawImage(S.holder, x - w * 1.02, rim, w * 2.04, hh); return m; }
      });
    });
  }
  function draw(now) {
    raf = 0; const dt = Math.min(.1, (now - prev) / 1000), t = calm ? 0 : now / 1000; prev = now; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const fl = i => 1 + (calm ? 0 : .05 * Math.sin(t * 9 + i) + .035 * Math.sin(t * 14.3 + i * 2));
    const goal = pans(); pan = calm || Math.abs(goal - pan) < .3 ? goal : pan + (goal - pan) * (1 - Math.exp(-dt * 11)); let moving = pan !== goal; lit.forEach((v, i) => { const to = i === sel ? 1 : i === hover ? .45 : 0, n = calm ? to : v + (to - v) * (1 - Math.exp(-dt * (to > v ? 9 : 5))); if (Math.abs(n - to) > .004) moving = true; lit[i] = Math.abs(n - to) < .004 ? to : n; });
    c.globalCompositeOperation = 'screen'; // light in the air behind the row
    nights.forEach((_, i) => { if (lit[i] < .01) return; const { w, hh, h } = size(i), x = px(i), y = base() - hh - h - w * 1.3, R = Math.max(220, Math.min(W, 1500) * .24) * fl(i), g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(255,170,80,${.5 * lit[i]})`); g.addColorStop(.12, `rgba(225,110,40,${.26 * lit[i]})`); g.addColorStop(.45, `rgba(120,50,20,${.12 * lit[i]})`); g.addColorStop(1, 'rgba(60,20,10,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); });
    c.globalCompositeOperation = 'source-over';
    nights.forEach((_, i) => { const { w } = size(i), x = px(i), y = base() - w * .22; c.save(); c.translate(x, y); c.scale(1, .24); const g = c.createRadialGradient(0, 0, 0, 0, 0, w * 1.9); g.addColorStop(0, '#05060ed0'); g.addColorStop(.5, '#05060e80'); g.addColorStop(1, '#05060e00'); c.fillStyle = g; c.fillRect(-w * 2, -w * 2, w * 4, w * 4); c.restore(); });
    nights.forEach((_, i) => {
      const { w, hh, h } = size(i), s = sprites[i], mw = s[0].width / dpr, mh = s[0].height / dpr, x = px(i) - mw / 2, y = base() - mh; let near = 0;
      lit.forEach((v, j) => { if (v > .01 && j !== i) near = Math.max(near, v * Math.exp(-Math.pow((px(i) - px(j)) / (step() * 2.7), 2)) * .62); });
      c.drawImage(s[0], x, y, mw, mh); const a = Math.min(1, lit[i] + near * fl(3)); if (a > .01) { c.globalAlpha = a; if (lit[i] < near) { c.globalAlpha = near; c.filter = 'none'; } c.drawImage(s[1], x, y, mw, mh); c.globalAlpha = 1; }
      if (lit[i] > .01) { const fw = w * .62, fhh = fw * S.flame.height / S.flame.width * (.25 + .75 * lit[i]) * fl(i), fy = y + w * .84, sway = calm ? 0 : Math.sin(t * 2.3 + i) * .035; c.save(); c.translate(px(i), fy); c.rotate(sway); c.globalAlpha = Math.min(1, lit[i] * 1.5); c.shadowColor = '#ff9a3c'; c.shadowBlur = 26 * dpr; c.drawImage(S.flame, -fw / 2, -fhh, fw, fhh); c.restore(); }
    });
    if (on && (!calm || moving)) raf = requestAnimationFrame(draw);
  }
  const kick = () => { if (!raf && sprites.length) { prev = performance.now(); raf = requestAnimationFrame(draw); } };
  const fit = () => { W = canvas.clientWidth; H = canvas.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = W * dpr; canvas.height = H * dpr; pan = pans(); if (S.body) { build(); kick(); } place(); onfit(); };
  let place = () => { }, onfit = () => { };
  Promise.all(['body', 'wick', 'holder', 'flame'].map(async n => { const i = new Image(); i.src = `img/${n}.webp`; await i.decode(); S[n] = i; })).then(fit);
  addEventListener('resize', fit); new IntersectionObserver(e => { on = e[0].isIntersecting; if (on) kick(); }).observe(canvas);
  let down = false, x0 = 0, s0 = 0, slid = false; const hit = e => at(e.clientX - canvas.getBoundingClientRect().left);
  return {
    listen(el) {
      el.addEventListener('pointerdown', e => { down = true; x0 = e.clientX; s0 = sel; slid = false; el.setPointerCapture(e.pointerId); if (!wide()) pick(hit(e)); e.preventDefault(); });
      el.addEventListener('pointermove', e => { const i = hit(e); if (down && wide()) { const d = e.clientX - x0; if (Math.abs(d) > 8) slid = true; if (slid) pick(Math.max(0, Math.min(nights.length - 1, s0 - Math.round(d / step())))); } else if (down) pick(i); else if (e.pointerType === 'mouse' && i !== hover) { hover = i; kick(); } });
      el.addEventListener('pointerup', e => { if (down && wide() && !slid) pick(hit(e)); down = false; }); el.addEventListener('pointercancel', () => { down = false; }); el.addEventListener('pointerleave', () => { hover = -1; kick(); });
    },
    select(i, label) { sel = i; place = () => { if (!W) return; const { w, hh, h } = size(i); const lw = label.offsetWidth / 2 + 12; label.style.transform = `translate(${Math.max(lw, Math.min(W - lw, pans() + step() * (i + .5)))}px,${base() - HEAD - hh - h - w * 3.2}px) translate(-50%,-100%)`; }; if (!W) fit(); place(); kick(); },
    x: i => (pans() + step() * (i + .5)) / W, onfit(f) { onfit = f; f(); },
  };
}
