// Words, candle clock and booking. Works without the 3D scene.
import { candles } from './candles.js';
import { nightOf, clock, hourAt } from './time.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const RATE = 22;

export function initPage(stops, go) {
  const now = new Date(), y = now.getUTCMonth() > 9 ? now.getUTCFullYear() + 1 : now.getUTCFullYear();
  const nights = []; for (let d = new Date(Date.UTC(y, 3, 1)); d < Date.UTC(y, 10, 1); d = new Date(+d + 864e5)) if (d.getUTCDay() === 6) nights.push({ date: d, ...nightOf(d) });
  const range = $('#night'), seats = $('#seats'), marks = $$('#clock a'), scenes = $$('#stage article');
  let sel = nights.findIndex(n => n.date >= Date.UTC(y, 5, 18)), cur = nights[sel], lastP = 0;
  range.max = nights.length - 1; range.value = sel;
  const hm = m => `${Math.floor(m / 60)} h ${String(Math.round(m) % 60).padStart(2, '0')} min`;
  let ready = false; const row = candles($('#candles'), nights, i => { if (i !== sel) { range.value = i; choose(); } }); row.listen($('#row'));
  const months = () => { $('.months').innerHTML = nights.map((n, i) => !i || n.date.getUTCMonth() !== nights[i - 1].date.getUTCMonth() ? `<span style="left:${row.x(i) * 100}%">${n.date.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })}</span>` : '').join(''); };
  // p on the film to a real minute of the chosen night
  const at = p => cur.set + cur.length * hourAt(p);
  function choose() {
    sel = +range.value; cur = nights[sel]; const n = +seats.value;
    const each = Math.round(cur.length / 60 * RATE), day = cur.date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    range.setAttribute('aria-valuetext', `${day}, ${hm(cur.length)}`);
    $('#tag').textContent = hm(cur.length); row.select(sel, $('#tag')); if (ready) months(); $('#cloth').style.setProperty('--x', (row.x(sel) * 100 || 40).toFixed(1) + '%');
    $('#say2').textContent = `${day}.\nSit down at ${clock(cur.set)}, get up at ${clock(cur.rise)}.`;
    $('#each').textContent = `€${each} for each guest. That is €${RATE} for every hour of dark, drinks included.`; $('#total').textContent = '€' + each * n; $('#n').textContent = n === 1 ? '1 seat' : n + ' seats';
    $$('[data-p]').forEach(e => { e.textContent = clock(at(+e.dataset.p)); }); $('#sent').hidden = true; at2(lastP);
  }
  const at2 = p => { $('#now').textContent = clock(at(p)); };
  range.addEventListener('input', choose); seats.addEventListener('input', choose);
  $('#more').onclick = () => { seats.value = Math.min(8, +seats.value + 1); choose(); }; $('#less').onclick = () => { seats.value = Math.max(1, +seats.value - 1); choose(); };
  $('#book').addEventListener('submit', e => { e.preventDefault(); $('#sent').hidden = false; $('#sent').focus(); });
  marks.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); go(stops[i + 1]); }));
  $('#start').addEventListener('click', e => { e.preventDefault(); go(stops[1]); });
  ready = true;
  choose(); row.onfit(() => { months(); choose(); });
  const asks = $$('#know h3 button'), pics = $$('#know img');
  const open = k => { asks.forEach((b, i) => { b.setAttribute('aria-expanded', i === k); $('#' + b.getAttribute('aria-controls')).classList.toggle('on', i === k); pics[i].classList.toggle('on', i === k); }); };
  asks.forEach((b, i) => b.addEventListener('click', () => open(i))); open(0);
  const spans = [[-1, .05], [.1, .185], [.245, .34], [.395, .47], [.505, .575], [.615, .69], [.755, .83], [.895, .95], [.98, 2]];
  let shown = -1;
  function atP(p) {
    lastP = p; document.documentElement.style.setProperty('--p', p.toFixed(4)); at2(p);
    const k = spans.findIndex(([a, b]) => p >= a && p <= b);
    if (k !== shown) { scenes.forEach((s, i) => { const on = i === k; s.classList.toggle('on', on); s.inert = !on; }); shown = k; }
    const stop = stops.slice(1, 7).reduce((b, s, i) => Math.abs(s - p) < Math.abs(stops[b + 1] - p) ? i : b, 0);
    marks.forEach((m, i) => { m.classList.toggle('past', p > stops[i + 1] + .02); if (i === stop && Math.abs(stops[i + 1] - p) < .05) m.setAttribute('aria-current', 'step'); else m.removeAttribute('aria-current'); });
  }
  atP(0);
  return { at: atP, follow(film) { const f = () => atP(Math.min(1, Math.max(0, (scrollY - film.offsetTop) / (film.offsetHeight - innerHeight)))); addEventListener('scroll', f, { passive: true }); f(); } };
}
