// Words, candle clock and booking. Works without the 3D scene.
import { nightOf, clock, hourAt } from './night.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const RATE = 22;

export function initPage(stops, go) {
  const now = new Date(), y = now.getUTCMonth() > 9 ? now.getUTCFullYear() + 1 : now.getUTCFullYear();
  const nights = []; for (let d = new Date(Date.UTC(y, 3, 1)); d < Date.UTC(y, 10, 1); d = new Date(+d + 864e5)) if (d.getUTCDay() === 6) nights.push({ date: d, ...nightOf(d) });
  const range = $('#night'), seats = $('#seats'), marks = $$('#clock a'), scenes = $$('#stage article');
  let sel = nights.findIndex(n => n.date >= Date.UTC(y, 5, 18)), cur = nights[sel], lastP = 0;
  range.max = nights.length - 1; range.value = sel;
  const long = Math.max(...nights.map(n => n.length));
  $('#season').innerHTML = nights.map(n => `<i style="height:${(n.length / long * 100).toFixed(1)}%"></i>`).join('');
  const bars = $$('#season i'), hm = m => `${Math.floor(m / 60)} h ${String(Math.round(m) % 60).padStart(2, '0')} min`;
  // p on the film to a real minute of the chosen night
  const at = p => cur.set + cur.length * hourAt(p);
  function choose() {
    sel = +range.value; cur = nights[sel]; const n = +seats.value;
    const each = Math.round(cur.length / 60 * RATE), day = cur.date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    bars.forEach((b, i) => b.classList.toggle('on', i === sel));
    range.setAttribute('aria-valuetext', `${day}, ${hm(cur.length)}`);
    $('#day').textContent = day; $('#sit').textContent = clock(cur.set); $('#leave').textContent = clock(cur.rise); $('#dark').textContent = hm(cur.length);
    $('#each').textContent = '€' + each; $('#total').textContent = '€' + each * n; $('#n').textContent = n === 1 ? '1 seat' : n + ' seats';
    $$('[data-p]').forEach(e => { e.textContent = clock(at(+e.dataset.p)); }); $('#sent').hidden = true; at2(lastP);
  }
  const at2 = p => { $('#now').textContent = clock(at(p)); };
  range.addEventListener('input', choose); seats.addEventListener('input', choose);
  $('#more').onclick = () => { seats.value = Math.min(8, +seats.value + 1); choose(); }; $('#less').onclick = () => { seats.value = Math.max(1, +seats.value - 1); choose(); };
  $('#book').addEventListener('submit', e => { e.preventDefault(); $('#sent').hidden = false; $('#sent').focus(); });
  marks.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); go(stops[i + 1]); }));
  $('#start').addEventListener('click', e => { e.preventDefault(); go(stops[1]); });
  choose();
  const spans = [[-1, .045], [.1, .175], [.255, .33], [.405, .475], [.515, .575], [.605, .68], [.755, .83], [.89, .955], [.98, 2]];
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
