const D = Math.PI / 180;
export const lerpKeys = (keys, p) => {
  if (p <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (p <= keys[i][0]) { const [a, x] = keys[i - 1], [b, y] = keys[i]; return x + (y - x) * (p - a) / (b - a); }
  return keys[keys.length - 1][1];
};
// Real sunset and sunrise for the field: 44° N, 12° E, summer time.
export function nightOf(date) {
  const lat = 44 * D, lon = 12;
  const ev = (d, sign) => {
    const start = Date.UTC(d.getUTCFullYear(), 0, 0);
    const n = (d - start) / 864e5, g = 2 * Math.PI / 365 * (n - 1 + .5);
    const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
    const dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g);
    const ha = Math.acos(Math.cos(90.833 * D) / (Math.cos(lat) * Math.cos(dec)) - Math.tan(lat) * Math.tan(dec)) / D;
    return 720 - 4 * (lon - sign * ha) - eq + 120;
  };
  const set = ev(date, 1), rise = ev(new Date(+date + 864e5), -1) + 1440;
  return { set, rise, length: rise - set };
}
// how far into the night each moment of the film is: evening and dawn run slower than the small hours
export const hourAt = p => lerpKeys([[0, 0], [.14, .05], [.29, .16], [.43, .36], [.54, .5], [.65, .61], [.79, .86], [.925, 1], [1, 1.06]], p);
export const clock = m => { m = Math.round(m) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
