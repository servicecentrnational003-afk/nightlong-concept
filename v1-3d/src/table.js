// The table, everything laid on it, and the six plates.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { U, NOISE, rnd, rr } from './field.js';

export const ANG = [10, 42, 78, 104, 142, 170];
export const TOP = .76, DISH_Z = [16, 9.6, 3.2, -3.2, -9.6, -16];
const V = (x, y) => new T.Vector2(x, y);
const lathe = (pts, s = 48) => new T.LatheGeometry(pts.map(p => V(...p)), s);
const spline = (pts, n = 40) => new T.SplineCurve(pts.map(p => V(...p))).getPoints(n);
const phys = o => new T.MeshPhysicalMaterial(o), std = o => new T.MeshStandardMaterial(o);
const O = new T.Object3D();

function canvas(s, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = s; draw(c.getContext('2d'), s);
  const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
const inst = (geo, mat, list, shadow = true) => {
  const m = new T.InstancedMesh(geo, mat, list.length); m.userData.many = list.length;
  list.forEach((f, i) => { O.position.set(0, 0, 0); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); f(O); O.updateMatrix(); m.setMatrixAt(i, O.matrix); });
  m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; return m;
};

function linen() {
  const L = 41, W = 1.24, H = .34, nx = 60, nz = 820, pos = [], uv = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const z = (j / nz - .5) * L, s = (i / nx - .5) * (W + 2 * H), a = Math.abs(s), sg = Math.sign(s);
    let x, y; const e = a - W / 2;
    if (e < 0) { x = s; y = TOP + .0016 * Math.sin(z * 3.1 + x * 5) * Math.sin(x * 9 + z) + .0035 * Math.exp(-Math.pow((z % 1.6) * 14, 2)); }
    else { const d = e / H, f = Math.sin(z * 9 + sg) * .5 + Math.sin(z * 15.7 + 2 * sg) * .3 + Math.sin(z * 4.3) * .4; x = sg * (W / 2 + .012 + d * .035 + f * .045 * d); y = TOP - e - .006 * (1 - Math.exp(-d * 9)) + .012 * f * d; }
    pos.push(x, y, z); uv.push(s * 9, z * 9);
    if (i < nx && j < nz) { const q = j * (nx + 1) + i; idx.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const weave = canvas(256, (c, s) => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 2) { const a = 90 + rnd() * 100 | 0; c.fillStyle = `rgba(${a},${a},${a},.5)`; c.fillRect(i, 0, 1, s); const b = 90 + rnd() * 100 | 0; c.fillStyle = `rgba(${b},${b},${b},.5)`; c.fillRect(0, i, s, 1); }
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(225,225,225,.4)'; c.fillRect(rnd() * s, rnd() * s, 12 + rnd() * 40, 1.4); }
  }, false);
  weave.wrapS = weave.wrapT = T.RepeatWrapping;
  const m = phys({ color: '#e9e4da', roughness: .92, bumpMap: weave, bumpScale: 1.1, sheen: .35, sheenRoughness: .7, side: T.DoubleSide });
  // distant candles light the cloth without needing real lamps
  m.onBeforeCompile = s => {
    s.uniforms.uCandle = U.uCandle; s.uniforms.uP = U.uP;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wq;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwq=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wq;uniform float uCandle;')
      .replace('#include <emissivemap_fragment>', `float cz=(fract((wq.z)/1.6)-.5)*1.6;float cd=cz*cz+wq.x*wq.x;
      float far=smoothstep(3.2,6.5,distance(cameraPosition,wq));
      totalEmissiveRadiance+=vec3(1.,.4,.11)*uCandle*far*(.03/(cd+.07))*smoothstep(.3,.75,wq.y);`);
  };
  const me = new T.Mesh(g, m); me.receiveShadow = true; me.castShadow = true; return me;
}

function chair() {
  const p = [], box = (w, h, d, x, y, z, rx = 0) => { const b = new T.BoxGeometry(w, h, d); b.rotateX(rx); b.translate(x, y, z); p.push(b); };
  box(.4, .03, .38, 0, .45, 0);
  [[-.17, .16], [.17, .16]].forEach(([x, z]) => box(.03, .45, .03, x, .225, z));
  [-.18, .18].forEach(x => { box(.03, .47, .03, x, .225, -.17); box(.028, .4, .028, x, .64, -.2, -.14); });
  [.56, .67, .79].forEach((y, i) => box(.37, .055, .016, 0, y, -.193 - i * .014, -.14));
  box(.33, .025, .02, 0, .22, .16); box(.33, .025, .02, 0, .22, -.17);
  return mergeGeometries(p);
}

const glassGeo = lathe(spline([[.001, .002], [.034, .001], [.036, .004], [.012, .009], [.0045, .02], [.004, .075], [.008, .088], [.028, .105], [.04, .135], [.041, .165], [.034, .205], [.0325, .206]], 24), 22);
const wineGeo = lathe(spline([[.001, .0905], [.012, .092], [.027, .106], [.037, .13], [.0375, .137]], 14).concat([V(.0001, .137)]).map(v => [v.x, v.y]), 32);
const candleGeo = new T.CylinderGeometry(.0095, .0115, 1, 16); candleGeo.translate(0, .5, 0);
const holderGeo = lathe(spline([[.001, 0], [.042, .001], [.045, .005], [.036, .009], [.012, .014], [.0085, .03], [.013, .042], [.017, .05], [.017, .06], [.012, .061]], 22), 20);
const HOLD = .055, WAX = .24;

export function plateGeo(r, depth = .012, lip = .008, n = 70, s = 72) {
  return lathe(spline([[.0001, .004], [r * .6, .004], [r * .72, .006], [r * .9, depth], [r * .985, depth + lip], [r, depth + lip + .0015], [r * .995, depth + lip - .002], [r * .9, depth - .005], [r * .66, .0005], [r * .6, 0], [.0001, 0]], n), s);
}
export function bowlGeo(r, h) {
  return lathe(spline([[.0001, .007], [r * .4, .008], [r * .72, h * .28], [r * .93, h * .72], [r * .985, h], [r, h + .001], [r * 1.012, h - .003], [r * .95, h * .6], [r * .74, h * .14], [r * .45, 0], [.0001, 0]], 90), 96);
}
const glaze = (base, speck, n = 500) => canvas(512, (c, s) => {
  c.fillStyle = base; c.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { c.globalAlpha = rr(.15, .7); c.fillStyle = speck; c.beginPath(); c.arc(rnd() * s, rnd() * s, rr(.4, 2), 0, 7); c.fill(); }
});
const stone = (base, speck, rough = .42) => phys({ map: glaze(base, speck), roughness: rough, clearcoat: .55, clearcoatRoughness: .22 });

function mound(geo, mat, n, R, H, sc, y0) { // grains piled on a plate
  return inst(geo, mat, Array.from({ length: n }, () => o => {
    const r = Math.sqrt(rnd()) * R, a = rnd() * 6.283, h = H * Math.pow(1 - (r / R) ** 2, .7);
    o.position.set(Math.cos(a) * r, y0 + h * Math.pow(rnd(), .28), Math.sin(a) * r); o.rotation.set(rr(0, 6), rr(0, 6), rr(0, 6)); const s = rr(.75, 1.2) * sc; o.scale.setScalar(s);
  }));
}
function leaf(l, w, curl) {
  const g = new T.PlaneGeometry(1, 1, 10, 14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, t = p.getY(i) + .5, wd = Math.pow(Math.sin(Math.PI * Math.pow(t, .75)), .8) * w; p.setXYZ(i, u * wd, Math.sin(t * 2.6) * curl + u * u * w * .35 + .0012 * Math.sin(t * 34 + Math.abs(u) * 5), t * l); }
  g.computeVertexNormals(); return g;
}
const add = (g, geo, mat, x = 0, y = 0, z = 0, ry = 0, s = 1) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const salt = (g, n, R, y) => g.add(inst(new T.BoxGeometry(.0022, .0009, .0018), phys({ color: '#fff', roughness: .15, clearcoat: 1 }), Array.from({ length: n }, () => o => { const r = Math.sqrt(rnd()) * R, a = rnd() * 6.3; o.position.set(Math.cos(a) * r, typeof y === 'function' ? y(r) : y, Math.sin(a) * r); o.rotation.set(rr(-.6, .6), rr(0, 6), rr(-.6, .6)); o.scale.setScalar(rr(.6, 1.5)); }), false));

function tomatoGeo(r, lobes, depth, half) {
  const g = new T.SphereGeometry(1, 72, 48, 0, 6.2832, half ? Math.PI / 2 : 0, half ? Math.PI / 2 : Math.PI), p = g.attributes.position, ph = rnd() * 6;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x), q = Math.hypot(x, z);
    const k = 1 + depth * (Math.cos(a * lobes + ph) * .6 + Math.cos(a * (lobes - 2) + 1) * .4) * Math.pow(q, 1.2);
    y = y * .78 - (y > 0 ? .2 * Math.exp(-q * q * 9) : -.06 * Math.exp(-q * q * 9)); p.setXYZ(i, x * k * r, y * r, z * k * r);
  }
  g.computeVertexNormals(); return g;
}
const cutTex = (flesh, wall, seed) => canvas(512, (c, s) => {
  const o = s / 2; c.fillStyle = flesh; c.fillRect(0, 0, s, s);
  for (let i = 0; i < 6; i++) { c.save(); c.translate(o, o); c.rotate(i * 1.047 + .2); c.fillStyle = wall; c.beginPath(); c.ellipse(s * .27, 0, s * .135, s * .1, 0, 0, 7); c.fill(); for (let j = 0; j < 13; j++) { c.fillStyle = seed; c.beginPath(); c.ellipse(s * rr(.17, .37), s * rr(-.07, .07), 7, 4, rr(0, 3), 0, 7); c.fill(); } c.restore(); }
  c.globalAlpha = .25; c.strokeStyle = '#fff'; for (let i = 0; i < 70; i++) { const a = rnd() * 6.3; c.beginPath(); c.moveTo(o, o); c.lineTo(o + Math.cos(a) * o, o + Math.sin(a) * o); c.stroke(); }
});

const dishes = [
  function tomatoes(g) {
    add(g, plateGeo(.165, .014), stone('#d9d4cc', '#6b5c4d'));
    const skin = (c, e) => phys({ color: c, roughness: .2, clearcoat: 1, clearcoatRoughness: .06, emissive: e, emissiveIntensity: .1, sheen: .2 });
    const R = skin('#c21a0b', '#d01500'), Or = skin('#e8650a', '#ff5a00'), Y = skin('#eda515', '#ff9d00'), Dk = skin('#54140f', '#500800');
    [[.042, 7, .1, R, -.058, -.052], [.047, 9, .13, Or, .05, -.062], [.03, 5, .05, Y, -.002, -.106], [.026, 5, .03, Dk, -.098, .012], [.021, 5, .02, R, .108, -.004], [.019, 5, .02, Y, -.07, .062], [.017, 5, .02, Or, .083, .05]].forEach(([r, l, d, m, x, z], i) => {
      const t = add(g, tomatoGeo(r, l, d), m, x, .007 + r * .74, z, i); t.rotation.z = rr(-.16, .16); t.rotation.x = rr(-.1, .2);
      const cg = []; for (let k = 0; k < 5; k++) { const L = leaf(r * .72, r * .1, r * .13); L.rotateY(k * 1.2566); cg.push(L); } const st = new T.CylinderGeometry(r * .035, r * .05, r * .35, 6); st.translate(0, r * .16, 0); cg.push(st);
      const cx = new T.Mesh(mergeGeometries(cg), std({ color: '#3f5a1c', roughness: .7, side: T.DoubleSide })); cx.position.y = r * .61; t.add(cx); cx.castShadow = true;
    });
    const wet = map => phys({ map, roughness: .2, clearcoat: .8, clearcoatRoughness: .1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .16 });
    [[.038, R, cutTex('#d9301a', '#b01c08', '#f0c86a'), .012, .04, .5], [.033, Y, cutTex('#f2b42c', '#e08a10', '#fbe7a4'), -.028, .092, -.35], [.028, Or, cutTex('#ee7420', '#cf4a08', '#f7d07a'), .062, .1, .2]].forEach(([r, m, tex, x, z, t]) => {
      const h = new T.Group(); const b = new T.Mesh(tomatoGeo(r, 7, .05, true), m); const f = new T.Mesh(new T.CircleGeometry(r * .985, 48), wet(tex)); f.rotation.x = -Math.PI / 2; f.position.y = .0004; h.add(b, f); b.castShadow = true; h.position.set(x, .007 + r * .8, z); h.rotation.set(.34, 0, t * .5); g.add(h);
    });
    const bm = phys({ color: '#2f6a1a', roughness: .42, side: T.DoubleSide, clearcoat: .3 });
    [[.02, .062, -.006, .4], [.008, .05, .012, 2.2], [-.05, .035, .05, 3.7], [.075, .034, .02, 5.2], [-.02, .024, .115, 1.4]].forEach(([x, y, z, a], i) => { const l = add(g, leaf(.036 - i * .002, .012, .008), bm, x, y, z, a); l.rotation.x = .25; });
    const oil = phys({ color: '#d99a10', roughness: .03, transparent: true, opacity: .5, clearcoat: 1 }); for (let i = 0; i < 16; i++) { const a = rnd() * 6.3, r = rr(.02, .11), m = add(g, new T.SphereGeometry(1, 20, 12), oil, Math.cos(a) * r, .0065, Math.sin(a) * r); const k = rr(.003, .013); m.scale.set(k, .0016, k * rr(.7, 1)); m.castShadow = false; }
    salt(g, 90, .11, .0085);
  },
  function beetroot(g) {
    add(g, plateGeo(.165, .012), stone('#b9b4c4', '#4d4362'));
    const tex = (a, b, w) => canvas(512, (c, s) => { for (let i = 26; i > 0; i--) { c.fillStyle = i % 2 ? a : b; c.beginPath(); const r = s / 2 * i / 26 * 1.03; for (let k = 0; k <= 90; k++) { const t = k / 90 * 6.2832; c.lineTo(s / 2 + Math.cos(t) * r * (1 + w * Math.sin(t * 5 + i * .3)), s / 2 + Math.sin(t) * r * (1 + w * Math.cos(t * 4))); } c.fill(); } c.globalAlpha = .16; c.strokeStyle = '#fff'; for (let i = 0; i < 90; i++) { const t = rnd() * 6.3; c.beginPath(); c.moveTo(s / 2, s / 2); c.lineTo(s / 2 + Math.cos(t) * s, s / 2 + Math.sin(t) * s); c.stroke(); } });
    const mats = [tex('#9c1552', '#b82565', .012), tex('#e2558c', '#fbe3ea', .014), tex('#6d1460', '#8a2378', .012), tex('#d6397f', '#b42566', .012)].map(map => phys({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .2, roughness: .14, clearcoat: 1, clearcoatRoughness: .08, side: T.DoubleSide }));
    const slice = r => { const q = new T.CylinderGeometry(r, r * .985, .0022, 56, 1); return q; };
    // petals of a rose, leaning outwards
    [[13, .098, .036, .5], [10, .066, .034, .85], [7, .036, .03, 1.12], [4, .014, .023, 1.35]].forEach(([n, R, r, tilt], ring) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + ring * .4, h = new T.Group(); h.position.set(Math.cos(a) * R, .012 + Math.sin(tilt) * r * .92, Math.sin(a) * R); h.rotation.y = -a; const m = new T.Mesh(slice(r * rr(.92, 1.06)), mats[(i * 3 + ring) % 4]); m.rotation.z = tilt; m.rotation.y = 0; m.castShadow = m.receiveShadow = true; h.add(m); g.add(h); } });
    const cr = phys({ color: '#f7f0ee', emissive: '#ffe9ee', emissiveIntensity: .04, roughness: .6, clearcoat: .1, sheen: .3 }); [[-.112, .072, .8], [.12, .062, 2.3]].forEach(([x, z, a]) => { const q = add(g, new T.SphereGeometry(.02, 40, 24), cr, x, .014, z, a); q.scale.set(1.5, .62, .85); });
    const bl = phys({ color: '#1b0a24', roughness: .16, clearcoat: 1 }); for (let i = 0; i < 15; i++) { const a = rr(0, 6.3), R = rr(.118, .134); add(g, new T.SphereGeometry(rr(.0052, .0075), 24, 18), bl, Math.cos(a) * R, .017, Math.sin(a) * R); }
    const sh = phys({ color: '#5a2358', roughness: .4, side: T.DoubleSide }); for (let i = 0; i < 9; i++) { const a = rr(0, 6.3), R = rr(.03, .1); const l = add(g, leaf(.02, .006, .006), sh, Math.cos(a) * R, .042, Math.sin(a) * R, a); l.rotation.x = -.4; }
    salt(g, 50, .13, .0135);
  },
  function broth(g) {
    add(g, bowlGeo(.135, .062), stone('#17161a', '#6d6a78', .5));
    const y = .044, s = add(g, new T.CircleGeometry(.122, 96), phys({ color: '#0a0607', roughness: .035, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, reflectivity: .9, envMapIntensity: 1.6 }), 0, y); s.rotation.x = -Math.PI / 2; s.castShadow = false;
    const gold = phys({ color: '#f0a71a', roughness: .05, clearcoat: 1, emissive: '#ff9a10', emissiveIntensity: .42 }), green = phys({ color: '#7fae2b', roughness: .05, clearcoat: 1, emissive: '#6d9a10', emissiveIntensity: .25 });
    const pts = Array.from({ length: 105 }, () => { const a = rr(0, 6.3), t = rnd(); return [Math.cos(a) * Math.sqrt(t) * .113, Math.sin(a) * Math.sqrt(t) * .113 * (rnd() < .5 ? .35 : 1), .0011 + Math.pow(rnd(), 6) * .0075]; });
    const dg = new T.SphereGeometry(1, 24, 12); [[gold, 0], [green, 1]].forEach(([m, k]) => g.add(inst(dg, m, pts.filter((_, i) => (i % 5 === 0) == k).map(([x, z, r]) => o => { const c = Math.cos(.6), q = Math.sin(.6); o.position.set(x * c - z * q, y + .0002, x * q + z * c); o.scale.set(r, r * .22, r); }), false)));
    const mu = phys({ color: '#8a5a35', roughness: .35, clearcoat: .6 }); [[.03, -.03, .4, 1], [.052, -.006, 1.9, .8], [-.052, .034, 3.4, .75]].forEach(([x, z, a, k]) => { const cap = new T.Group(); const c = new T.Mesh(new T.SphereGeometry(.016, 36, 18, 0, 6.3, 0, 1.65), mu); c.scale.y = .72; const st = new T.Mesh(new T.CylinderGeometry(.005, .0065, .02, 14), phys({ color: '#cbb08c', roughness: .6 })); st.position.y = -.006; cap.add(c, st); c.castShadow = true; cap.position.set(x, y + .002, z); cap.rotation.set(.5, a, .55); cap.scale.setScalar(k); g.add(cap); });
    const th = phys({ color: '#33521c', roughness: .5, side: T.DoubleSide }); for (let i = 0; i < 7; i++) add(g, leaf(.012, .0036, .002), th, .012 + i * .0055 - .05, y + .0012, -.055 + Math.sin(i) * .006, i * 1.3);
    g.userData.steam = .06;
  },
  function scallop(g) {
    add(g, plateGeo(.165, .016), stone('#1b1d24', '#7b8297', .5));
    const rice = new T.CapsuleGeometry(.0021, .0062, 2, 6); g.add(mound(rice, phys({ color: '#08080b', roughness: .16, clearcoat: 1, clearcoatRoughness: .12 }), 2200, .1, .021, 1, .008));
    const top = canvas(512, (c, s) => {
      c.fillStyle = '#efe3cb'; c.fillRect(0, 0, s, s);
      for (let i = 0; i < 80; i++) { const x = rnd() * s, y = rnd() * s, r = rr(10, 74), gr = c.createRadialGradient(x, y, 0, x, y, r), a = rr(.05, .26); gr.addColorStop(0, `rgba(186,128,66,${a})`); gr.addColorStop(1, 'rgba(186,128,66,0)'); c.fillStyle = gr; c.fillRect(0, 0, s, s); }
      for (let i = 0; i < 26; i++) { c.globalAlpha = .3; c.strokeStyle = '#b98b54'; c.beginPath(); c.arc(rnd() * s, rnd() * s, rr(4, 26), 0, 7); c.stroke(); }
    });
    const r = .043, side = phys({ color: '#efe6d6', roughness: .32, clearcoat: .7, clearcoatRoughness: .2, emissive: '#ffeacb', emissiveIntensity: .1, sheen: .4 });
    const prof = spline([[r * .9, 0], [r * .99, .005], [r, .013], [r * .985, .021], [r * .93, .0265], [r * .8, .0285]], 26);
    const sc = new T.Group(); const b = new T.Mesh(new T.LatheGeometry(prof, 80), side); const tp = lathe([[0, .0295], [r * .4, .0294], [r * .8, .0285]], 80); { const p = tp.attributes.position, u = tp.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / r / 2 + .5, p.getZ(i) / r / 2 + .5); tp.computeVertexNormals(); }
    const tpm = new T.Mesh(tp, phys({ map: top, roughness: .3, clearcoat: .8, clearcoatRoughness: .3, emissive: '#ffffff', emissiveMap: top, emissiveIntensity: .24, side: T.DoubleSide })); b.castShadow = true; sc.add(b, tpm); sc.position.set(-.004, .029, .002); sc.rotation.set(.06, 0, .3); g.add(sc);
    salt(g, 60, .085, q => .0105 + .021 * Math.pow(Math.max(0, 1 - (q / .1) ** 2), .7) + .002);
    const f = phys({ color: '#dfe6f5', roughness: .5, side: T.DoubleSide }); [[.072, .018, .5], [-.074, .036, 2.6], [.03, .076, 4]].forEach(([x, z, a]) => { for (let k = 0; k < 5; k++) add(g, leaf(.0085, .0035, .002), f, x, .026, z, a + k * 1.2566); });
  },
  function milk(g) {
    add(g, bowlGeo(.13, .046), stone('#a9bccd', '#4d6a88', .35));
    const ice = phys({ color: '#eef5ff', roughness: .22, clearcoat: 1, clearcoatRoughness: .2, emissive: '#7fb0ff', emissiveIntensity: .06, flatShading: true });
    const m = inst(new T.IcosahedronGeometry(1, 0), ice, Array.from({ length: 3000 }, () => o => { const r = Math.sqrt(rnd()) * .105, a = rnd() * 6.3, h = .026 + .05 * Math.pow(Math.max(0, 1 - (r / .11) ** 2), 1.1) + .008 * Math.sin(a * 3 + r * 60); o.position.set(Math.cos(a) * r, h - rnd() * .012, Math.sin(a) * r); o.rotation.set(rr(0, 6), rr(0, 6), 0); const s = rr(.0022, .0068); o.scale.set(s * 1.4, s * .7, s); })); g.add(m);
    const core = add(g, new T.SphereGeometry(.1, 40, 20, 0, 6.3, 0, 1.57), std({ color: '#dfeaf8', roughness: .8 }), 0, .02); core.scale.y = .46;
    const bg = new T.SphereGeometry(1, 40, 28), p = bg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.hypot(x, z), a = Math.atan2(z, x); if (y > 0) p.setY(i, y * .88 - .34 * Math.exp(-q * q * 16) + .09 * Math.exp(-Math.pow((q - .36) * 9, 2)) * (1 + .7 * Math.cos(a * 5))); else p.setY(i, y * .88); } bg.computeVertexNormals();
    const bloom = canvas(256, (c, s) => { c.fillStyle = '#26356d'; c.fillRect(0, 0, s, s); for (let i = 0; i < 150; i++) { c.globalAlpha = rr(.04, .2); c.fillStyle = rnd() < .5 ? '#8aa3de' : '#0d1235'; c.beginPath(); c.arc(rnd() * s, rnd() * s, rr(5, 32), 0, 7); c.fill(); } });
    const bm = phys({ map: bloom, roughness: .5, sheen: 1, sheenColor: new T.Color('#7f9be0'), sheenRoughness: .4 });
    [[0, .02, .079, .0125], [.026, .004, .077, .0115], [-.024, .008, .077, .012], [.008, -.022, .078, .0118], [.05, .032, .062, .0125], [-.046, .044, .06, .0115], [.012, .05, .068, .012], [-.066, -.01, .058, .0105], [.07, -.018, .055, .011], [-.02, .072, .054, .0108], [.084, .036, .044, .0112], [-.084, .034, .043, .0115], [.036, .08, .046, .0112]].forEach(([x, z, y, r]) => { const b = add(g, bg, bm, x, y, z, rr(0, 6), r); b.rotation.x = rr(-.3, .9); b.rotation.z = rr(-.5, .5); });
    const mint = phys({ color: '#4c8a4a', roughness: .5, side: T.DoubleSide }); [[.014, .092, .012, .3], [.01, .092, .016, 2.3], [.02, .091, .016, 4.3]].forEach(([x, y, z, a]) => add(g, leaf(.022, .008, .006), mint, x, y, z, a));
    g.userData.steam = .035;
  },
  function egg(g) {
    add(g, plateGeo(.165, .013), stone('#dcdfe2', '#8a7a64'));
    const crumb = canvas(512, (c, s) => { c.fillStyle = '#e2b679'; c.fillRect(0, 0, s, s); for (let i = 0; i < 1500; i++) { c.globalAlpha = rr(.1, .5); c.fillStyle = rnd() < .55 ? '#a4662c' : '#f7dfae'; c.beginPath(); c.ellipse(rnd() * s, rnd() * s, rr(1, 8), rr(1, 4), rr(0, 3), 0, 7); c.fill(); } });
    const sh = new T.Shape(); for (let i = 0; i <= 80; i++) { const a = i / 80 * 6.2832, r = .092 * Math.pow(Math.pow(Math.abs(Math.cos(a)), 2.7) + Math.pow(Math.abs(Math.sin(a) * 1.24), 2.7), -1 / 2.7) * (1 + .012 * Math.sin(a * 7)); sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const bg = new T.ExtrudeGeometry(sh, { depth: .017, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, curveSegments: 20 }); bg.rotateX(-Math.PI / 2); { const u = bg.attributes.uv, q = bg.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, q.getX(i) * 5 + .5, q.getZ(i) * 5 + .5); }
    add(g, bg, [std({ map: crumb, roughness: .9, bumpMap: crumb, bumpScale: 3 }), std({ color: '#8a4c1c', roughness: .75 })], 0, .009, 0, .35);
    const w = new T.CircleGeometry(1, 128); { // egg white: soft uneven sheet
      const pos = [0, 0, 0], idx = [], N = 128, M = 22; for (let j = 1; j <= M; j++) for (let i = 0; i < N; i++) { const a = i / N * 6.2832, t = j / M, r = .066 * (1 + .1 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 5) + .03 * Math.sin(a * 11)); pos.push(Math.cos(a) * r * t, (.0062 * Math.sqrt(Math.max(0, 1 - Math.pow(t, 6))) + .0014 * Math.sin(a * 9 + t * 8) * t) + (t > .97 ? -.002 : 0), Math.sin(a) * r * t); }
      for (let i = 0; i < N; i++) idx.push(0, 1 + (i + 1) % N, 1 + i); for (let j = 0; j < M - 1; j++) for (let i = 0; i < N; i++) { const a = 1 + j * N + i, b = 1 + j * N + (i + 1) % N; idx.push(a, b, a + N, b, b + N, a + N); }
      w.dispose(); const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); add(g, q, phys({ color: '#fbf8f1', roughness: .5, clearcoat: .25, clearcoatRoughness: .3, side: T.DoubleSide }), 0, .0315, 0);
    }
    const y = add(g, new T.SphereGeometry(.032, 64, 40), phys({ color: '#ff9405', roughness: .1, clearcoat: 1, clearcoatRoughness: .04, emissive: '#ff7a00', emissiveIntensity: .38 }), .004, .038, .002); y.scale.y = .82;
    const pep = std({ color: '#1f1712', roughness: .8 }); g.add(inst(new T.IcosahedronGeometry(.0009, 0), pep, Array.from({ length: 60 }, () => o => { const r = rr(.03, .06), a = rnd() * 6.3; o.position.set(Math.cos(a) * r, .0385, Math.sin(a) * r); o.scale.setScalar(rr(.5, 1.4)); }), false));
    const ch = phys({ color: '#3f7a24', roughness: .45 }); g.add(inst(new T.CylinderGeometry(.0013, .0013, .004, 8), ch, Array.from({ length: 34 }, () => o => { const r = rr(.032, .12), a = rnd() * 6.3; o.position.set(Math.cos(a) * r, r < .062 ? .039 : r < .075 ? .031 : .0115, Math.sin(a) * r); o.rotation.set(rr(0, 3), rr(0, 3), 1.5); })));
    salt(g, 40, .055, .0392); g.userData.steam = .05;
  },
];

export function makeTable() {
  const g = new T.Group(); g.add(linen());
  const wood = std({ color: '#5a3b24', roughness: .7 });
  const near = (z, d) => DISH_Z.some(q => Math.abs(q - z) < d);
  const seats = []; for (let i = 0; i < 32; i++) for (const s of [-1, 1]) seats.push([s, -19.375 + i * 1.25]);
  g.add(inst(chair(), wood, seats.map(([s, z]) => o => { o.position.set(s * (.86 + rr(-.03, .05)), 0, z); o.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; o.rotation.y += rr(-.12, .12); })));
  const legs = []; for (let z = -19.6; z <= 19.7; z += 2.8) for (const x of [-.44, .44]) legs.push(o => { o.position.set(x, .36, z); }); g.add(inst(new T.BoxGeometry(.06, .72, .06), wood, legs));
  for (const s of [-1, 1]) { // cloth falling over the two ends
    const e = new T.PlaneGeometry(1.262, .36, 60, 12), p = e.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), d = .5 - p.getY(i) / .36; p.setXYZ(i, x * (1 + d * .03), TOP + .001 - d * .36 + .01 * d * Math.sin(x * 9), s * (20.5 + d * (.03 + .03 * Math.sin(x * 14) + .02 * Math.sin(x * 23)))); }
    e.computeVertexNormals(); g.add(new T.Mesh(e, g.children[0].material));
  }
  const laid = seats.filter(([, z]) => !near(z, .8)), pl = stone('#cfcac4', '#6b5c4d');
  g.add(inst(plateGeo(.12, .011, .008, 22, 36), pl, laid.map(([s, z]) => o => o.position.set(s * .43, TOP + .001, z))));
  const metal = std({ color: '#c9b48e', metalness: 1, roughness: .28 });
  const knife = mergeGeometries([new RoundedBoxGeometry(.105, .003, .013, 2, .0014).translate(.055, 0, 0), new RoundedBoxGeometry(.09, .005, .009, 2, .002).translate(-.04, 0, 0)]);
  const fork = mergeGeometries([new RoundedBoxGeometry(.115, .004, .007, 2, .0015).translate(-.03, 0, 0), new RoundedBoxGeometry(.022, .003, .02, 2, .0014).translate(.036, 0, 0), ...[-1, -.33, .33, 1].map(k => new RoundedBoxGeometry(.036, .002, .0026, 2, .0008).translate(.063, .001, k * .0085))]);
  const lay = (dz) => laid.map(([s, z]) => o => { o.position.set(s * .44, TOP + .005, z + s * dz); o.rotation.y = (s > 0 ? Math.PI : 0) + rr(-.04, .04); });
  g.add(inst(knife, metal, lay(.155)), inst(fork, metal, lay(-.155)));
  const nap = std({ color: '#8d8fa6', roughness: .95 }); g.add(inst(new RoundedBoxGeometry(.1, .011, .15, 3, .005), nap, laid.map(([s, z]) => o => { o.position.set(s * .43, TOP + .013, z); o.rotation.y = rr(-.2, .2); })));
  const gm = phys({ color: '#fff', roughness: .03, transparent: true, opacity: .2, clearcoat: 1, envMapIntensity: 1.8, side: T.DoubleSide, depthWrite: false });
  const gl = laid.map(([s, z]) => [s * .24, z + s * .15]); DISH_Z.forEach((z, i) => { gl.push([.3 - i * .1, z + (i < 3 ? -.3 : .3)]); });
  const gi = inst(glassGeo, gm, gl.map(([x, z]) => o => o.position.set(x, TOP, z)), false); gi.renderOrder = 8;
  const wn = inst(wineGeo, phys({ color: '#7d0f1e', roughness: .05, transparent: true, opacity: .86, clearcoat: 1, emissive: '#5a0410', emissiveIntensity: .25 }), gl.map(([x, z]) => o => o.position.set(x, TOP, z)), false); wn.renderOrder = 7; g.add(wn, gi);

  // candles
  const cz = []; for (let z = -20; z <= 20.01; z += 1.6) cz.push([.05 * Math.sin(z * 7), z]);
  // one more behind each plate, to the left of it as the camera sees it
  DISH_Z.forEach((z, i) => { const a = ANG[i] * Math.PI / 180, b = [.5, .44, .4, .42, .44, .5][i], l = [-.25, -.2, .22, -.2, -.22, -.25][i]; cz.push([Math.sin(a) * b + Math.cos(a) * l, z - Math.cos(a) * b + Math.sin(a) * l]); });
  g.add(inst(holderGeo, std({ color: '#b98d4a', metalness: 1, roughness: .32 }), cz.map(([x, z]) => o => o.position.set(x, TOP, z))));
  const wax = phys({ color: '#efe6d2', roughness: .5, emissive: '#ff8a30', emissiveIntensity: 0, clearcoat: .2 });
  const cm = inst(candleGeo, wax, cz.map(([x, z]) => o => { o.position.set(x, TOP + HOLD, z); o.scale.y = WAX; })); g.add(cm);
  const wick = inst(new T.CylinderGeometry(.0009, .0011, .012, 6), std({ color: '#15100c' }), cz.map(() => o => { }), false); g.add(wick);
  const fg = new T.InstancedBufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); fg.setIndex([0, 1, 2, 1, 3, 2]);
  const fo = new T.InstancedBufferAttribute(new Float32Array(cz.length * 4), 4); fg.setAttribute('o', fo); fg.instanceCount = cz.length;
  const flame = new T.Mesh(fg, new T.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: `attribute vec4 o;uniform float uTime;varying vec2 u;varying float a;void main(){u=vec2(position.x,position.y);a=o.w;
      vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));float f=sin(uTime*9.+o.z*7.)*.5+sin(uTime*13.7+o.z*3.)*.5;
      vec3 p=o.xyz+r*position.x*.03+vec3(0,(position.y*.092-.022)*(.94+.07*f),0)+r*position.y*position.y*.006*f;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 u;varying float a;void main(){
      float y=(u.y-.24)/.6;float w=y<0.||y>1.?0.:.30*pow(sin(3.1416*pow(y,.62)),.9)*(1.-.35*y);
      float d=abs(u.x)/max(w,.001);float core=smoothstep(1.,.25,d)*smoothstep(0.,.1,y)*smoothstep(1.,.8,y);
      vec3 c=mix(vec3(1.,.36,.06),vec3(1.,.78,.36),smoothstep(1.,.2,d))*core*5.;
      c=mix(c,vec3(.12,.2,.9)*core,smoothstep(.2,.0,y)*.8);
      float gl=exp(-dot(vec2(u.x*1.5,(u.y-.5)*1.9),vec2(u.x*1.5,(u.y-.5)*1.9))*5.)*smoothstep(1.,.6,abs(u.x))*smoothstep(.0,.2,u.y)*smoothstep(1.,.8,u.y);
      gl_FragColor=vec4((c+vec3(1.,.42,.1)*gl*.16)*a,1.);}` })); flame.frustumCulled = false; flame.renderOrder = 9; g.add(flame);

  // plates
  const steams = [], plates = [];
  DISH_Z.forEach((z, i) => {
    const d = new T.Group(); dishes[i](d); d.position.set(0, TOP + .001, z); g.add(d); plates.push(d);
    if (d.userData.steam) {
      const s = new T.Mesh(new T.PlaneGeometry(.2, .34), new T.ShaderMaterial({
        uniforms: { ...U, uK: { value: d.userData.steam } }, transparent: true, depthWrite: false,
        vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: NOISE + `varying vec2 u;uniform float uTime,uK;uniform vec3 uM,uKeyC,uH;void main(){vec2 q=vec2((u.x-.5)*3.+sin(u.y*5.+uTime*.6)*.25*u.y,u.y*2.6-uTime*.32);
          float n=fbm(q*1.6+fbm(q*2.+4.)*1.2);float a=smoothstep(.42,.85,n)*smoothstep(.5,.1,abs(u.x-.5))*smoothstep(0.,.2,u.y)*smoothstep(1.,.35,u.y);
          gl_FragColor=vec4(mix(uM,uH,.4)*1.2+uKeyC*.12+vec3(.1,.08,.07),a*uK*6.);}` }));
      s.position.set(0, TOP + .22, z); s.renderOrder = 10; g.add(s); steams.push(s);
    }
  });

  const lights = Array.from({ length: 4 }, () => { const l = new T.PointLight('#ff9a48', 0, 5, 2); g.add(l); return l; });
  const M = new T.Matrix4(), q0 = new T.Quaternion(), S = new T.Vector3(), Pn = new T.Vector3(); let lastH = -1;
  return {
    group: g,
    update(p, on, focus, cam, time, dawn) {
      const h = WAX * (1 - .8 * p);
      if (Math.abs(h - lastH) > .0004) {
        cz.forEach(([x, z], i) => { const hh = h * (1 + .07 * Math.sin(i * 5.3)); cm.setMatrixAt(i, M.compose(Pn.set(x, TOP + HOLD, z), q0, S.set(1, hh, 1))); wick.setMatrixAt(i, M.compose(Pn.set(x, TOP + HOLD + hh + .005, z), q0, S.set(1, 1, 1))); });
        cm.instanceMatrix.needsUpdate = wick.instanceMatrix.needsUpdate = true; lastH = h;
      }
      // lit one after another along the table, blown out the same way
      const lit = z => { const k = dawn ? (z + 20) / 40 : (20 - z) / 40; return T.MathUtils.smoothstep(on * 1.25 - (dawn ? 1 - k : k) * 1.0, 0, .2); };
      cz.forEach(([x, z], i) => fo.setXYZW(i, x, TOP + HOLD + h * (1 + .07 * Math.sin(i * 5.3)) + .006, z, lit(z))); fo.needsUpdate = true;
      wax.emissiveIntensity = .32 * on;
      const near = cz.map(c => [Math.abs(c[1] - focus.z), c]).sort((a, b) => a[0] - b[0]), edge = near[4][0];
      lights.forEach((l, i) => { const [d, [x, z]] = near[i]; l.position.set(x, TOP + HOLD + h + .07, z); l.intensity = .13 * lit(z) * T.MathUtils.clamp((edge - d) / .5, 0, 1) * (1 + .06 * Math.sin(time * 11 + z) + .05 * Math.sin(time * 17.3 + z * 2)); });
      plates.forEach(d => { d.visible = d.position.distanceTo(cam) < 7; });
      steams.forEach(s => { s.visible = s.position.distanceTo(cam) < 7; s.rotation.y = Math.atan2(cam.x - s.position.x, cam.z - s.position.z); });
    },
  };
}
