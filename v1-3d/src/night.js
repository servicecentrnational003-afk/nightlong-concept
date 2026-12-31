// The night as data: sky colours, light and solar times. p runs 0 (sunset) to 1 (sunrise).
import { Color } from 'three';

const hex = h => new Color(h);
// zenith, middle, horizon on the sun's side, horizon opposite, ground, exposure
const SKY = [
  [0.00, '#3d68a4', '#c08f92', '#ff9d3c', '#a585a4', '#4a4a2a', 1.0],
  [0.13, '#2a4988', '#bd6a74', '#ff6a26', '#74628f', '#33331f', 1.05],
  [0.21, '#1a2f66', '#7a4f86', '#ee5638', '#454480', '#1d1f22', 1.2],
  [0.29, '#121f52', '#54397c', '#c44a78', '#352f6c', '#12141f', 1.4],
  [0.37, '#080f2e', '#1b2152', '#43366f', '#1b2251', '#090c16', 1.6],
  [0.45, '#040819', '#0b1433', '#1b2850', '#142046', '#060810', 1.7],
  [0.53, '#040819', '#0a1431', '#172648', '#172648', '#060810', 1.7],
  [0.64, '#050b20', '#0e1d40', '#1c3260', '#1a2f5a', '#070a14', 1.65],
  [0.74, '#0a1b42', '#1b3a70', '#335c93', '#1c3868', '#0b1220', 1.5],
  [0.81, '#1a4382', '#4b7fb6', '#a3c3d8', '#4a75a8', '#1a2630', 1.2],
  [0.87, '#3568a6', '#94a1c4', '#ffac8c', '#8093bd', '#30382f', 1.05],
  [0.93, '#4a83c0', '#dcb2ac', '#ffbd5c', '#a4adcc', '#4b4f2f', 1.0],
  [1.00, '#5f9cd6', '#e6bfa6', '#ffc560', '#a9bbd8', '#5f6636', 0.86],
].map(k => [k[0], ...k.slice(1, 6).map(hex), k[6]]);

export const lerpKeys = (keys, p) => {
  if (p <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (p <= keys[i][0]) {
    const [a, x] = keys[i - 1], [b, y] = keys[i];
    return x + (y - x) * (p - a) / (b - a);
  }
  return keys[keys.length - 1][1];
};

export function skyAt(p, u) {
  let i = 1; while (i < SKY.length - 1 && p > SKY[i][0]) i++;
  const a = SKY[i - 1], b = SKY[i], f = Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0])));
  ['uZ', 'uM', 'uH', 'uA', 'uG'].forEach((n, j) => u[n].value.lerpColors(a[j + 1], b[j + 1], f));
  return a[6] + (b[6] - a[6]) * f;
}

const D = Math.PI / 180;
export const sunElev = p => p < .5
  ? lerpKeys([[0, 5.2], [.13, 2.6], [.21, -3], [.5, -30]], p) * D
  : lerpKeys([[.5, -30], [.86, -4], [.915, 2.4], [1, 6.5]], p) * D;
export const moonElev = p => lerpKeys([[.4, -4], [.54, 2.4], [.64, 6], [.82, 11]], p) * D;
export const moonOn = p => lerpKeys([[.42, 0], [.5, 1], [.76, 1], [.86, .12], [1, 0]], p);
export const starsOn = p => lerpKeys([[.24, 0], [.42, 1], [.7, 1], [.82, .12], [.86, 0]], p);
export const candlesOn = p => lerpKeys([[.17, 0], [.27, 1], [.86, 1], [.9, 0]], p);
export const mistOn = p => lerpKeys([[0, .12], [.2, .1], [.45, .1], [.66, .3], [.82, .95], [.93, .7], [1, .3]], p);
// key light: warm sun, nothing, cold moon, nothing, sun again
export function keyLight(p, color) {
  if (p < .25) { color.set('#ffa257').lerp(new Color('#ff5b2a'), Math.min(1, p / .2)); return lerpKeys([[0, 5], [.13, 4], [.21, .5], [.25, 0]], p); }
  if (p < .82) { color.set('#a9c4ff'); return lerpKeys([[.44, 0], [.56, 1.1], [.7, 1.1], [.8, 0]], p); }
  color.set('#ffae62').lerp(new Color('#ffd9a0'), (p - .86) / .14); return lerpKeys([[.865, 0], [.92, 3.6], [1, 5]], p);
}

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
export const hourAt = p => lerpKeys([[0, 0], [.135, .05], [.29, .16], [.44, .36], [.54, .5], [.64, .61], [.79, .86], [.925, 1], [1, 1.06]], p);
export const clock = m => { m = Math.round(m) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
