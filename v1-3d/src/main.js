import * as T from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { U, makeSky, makeStars, makeLand, makeGrass, makeMist, makeFireflies } from './field.js';
import { makeTable, DISH_Z, TOP, ANG as ang } from './table.js';
import * as N from './night.js';
import { initPage } from './page.js';

const $ = s => document.querySelector(s), clamp = T.MathUtils.clamp, D = Math.PI / 180;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer: coarse)').matches;
export const STOPS = [0, .135, .29, .44, .64, .79, .925, 1];
const film = $('#film'), page = initPage(STOPS, p => scrollTo({ top: film.offsetTop + p * (film.offsetHeight - innerHeight), behavior: calm ? 'auto' : 'smooth' }));

// ---- camera: a plate stop for each course, wide shots between ----
const shot = (i, tall) => { // low over the cloth, plate in the foreground, its sky behind
  const a = ang[i] * D, look = new T.Vector3(Math.sin(a), 0, -Math.cos(a)), d = tall ? 1.02 : .8, dish = new T.Vector3(0, TOP + .02, DISH_Z[i]);
  const pos = dish.clone().addScaledVector(look, -d); pos.y = TOP + (tall ? .43 : .35);
  return { pos, dir: look.clone().setY(-Math.tan((tall ? 13 : i === 3 ? 8.5 : 10) * D)).normalize(), fov: tall ? 50 : i === 3 ? 41 : 37, focus: pos.distanceTo(dish), ap: i === 3 ? .5 : .72, side: tall ? 0 : 1 };
};
const wide = (pos, dir, fov, side = 0) => ({ pos: new T.Vector3(...pos), dir: new T.Vector3(...dir).normalize(), fov, focus: 9, ap: .12, side });
function makeKeys(tall) {
  const d = ang.map((_, i) => shot(i, tall)), v = (x, y, z) => new T.Vector3(x, y, z);
  return [
    [0, .025, wide([0, 1.72, 24.2], [0, tall ? -.06 : -.085, -1], tall ? 58 : 42, tall ? 0 : 1), v(-.6, 2.1, 20)],
    [.115, .15, d[0], v(-2.6, 2.3, 13.5)],
    [.27, .31, d[1], v(-3.4, 1.9, 7)],
    [.42, .46, d[2], v(-2.4, 1.5, 1.5)],
    [.525, .56, wide([-2.7, 1.25, .2], [1, .47, .035], tall ? 78 : 64), v(-2.6, 1.7, -1.8)],
    [.62, .66, d[3], v(-3, 2.2, -6)],
    [.77, .81, d[4], v(-2.6, 2.4, -14)],
    [.905, .945, d[5], v(-.7, 2.2, -20)],
    [.992, 1, wide([0, 1.72, -24.2], [0, tall ? -.06 : -.085, 1], tall ? 58 : 42, tall ? 0 : 1)],
  ];
}
const q3 = (a, c, b, t, o) => o.set(0, 0, 0).addScaledVector(a, (1 - t) * (1 - t)).addScaledVector(c, 2 * t * (1 - t)).addScaledVector(b, t * t);
const cur = { pos: new T.Vector3(), dir: new T.Vector3(), fov: 40, focus: 1, ap: 0, side: 0 };
function pose(keys, p) {
  let i = 0; while (i < keys.length - 1 && p > keys[i + 1][0]) i++;
  const [, out, a, via] = keys[i], nx = keys[i + 1];
  if (!nx || p <= out) { cur.pos.copy(a.pos); cur.dir.copy(a.dir); Object.assign(cur, { fov: a.fov, focus: a.focus, ap: a.ap, side: a.side }); return; }
  const b = nx[2], t = clamp((p - out) / (nx[0] - out), 0, 1), e = t * t * t * (t * (t * 6 - 15) + 10);
  q3(a.pos, via, b.pos, e, cur.pos);
  const ya = Math.atan2(a.dir.x, -a.dir.z), yb = Math.atan2(b.dir.x, -b.dir.z), pa = Math.asin(a.dir.y), pb = Math.asin(b.dir.y);
  const y = ya + (yb - ya) * e, h = pa + (pb - pa) * e - .1 * Math.sin(Math.PI * e) * (b.dir.y > .3 || a.dir.y > .3 ? 0 : 1);
  cur.dir.set(Math.sin(y) * Math.cos(h), Math.sin(h), -Math.cos(y) * Math.cos(h));
  cur.fov = a.fov + (b.fov - a.fov) * e + 7 * Math.sin(Math.PI * e); cur.side = a.side + (b.side - a.side) * e;
  cur.focus = Math.exp(Math.log(a.focus) * (1 - e) + Math.log(b.focus) * e); cur.ap = a.ap + (b.ap - a.ap) * e; cur.ap *= 1 - .75 * Math.sin(Math.PI * e);
}

function start() {
  const canvas = $('#scene');
  const R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NoToneMapping; R.shadowMap.autoUpdate = false; let shP = -1;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, .06, 1200);
  const sky = makeSky(), skyScene = new T.Scene(); scene.add(sky);
  const sky2 = new T.Mesh(sky.geometry, sky.material); sky2.frustumCulled = false; skyScene.add(sky2);
  scene.add(makeStars(small ? 1500 : 2600), makeLand(), makeGrass(small ? 30000 : 84000), makeMist(), makeFireflies(small ? 90 : 220));
  const table = makeTable(); scene.add(table.group);
  const key = new T.DirectionalLight('#fff', 1); key.castShadow = true; key.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: .1, far: 16 }); key.shadow.bias = -.0004; key.shadow.normalBias = .004; key.shadow.radius = 3; scene.add(key, key.target);
  const pole = 92 * D; U.uPole.value.set(Math.sin(pole) * .74, .67, -Math.cos(pole) * .72).normalize();
  const pm = new T.PMREMGenerator(R); let env = null, envP = -1, envT = 0;

  // ---- lens: depth of field, bloom, tone ----
  const half = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
  const A = new T.WebGLRenderTarget(4, 4, { ...half, samples: 2, depthTexture: new T.DepthTexture(4, 4) }), B = new T.WebGLRenderTarget(4, 4, { ...half, depthBuffer: false });
  const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const dof = new FullScreenQuad(new T.ShaderMaterial({
    uniforms: { t: { value: A.texture }, d: { value: A.depthTexture }, px: { value: new T.Vector2() }, f: { value: 1 }, ap: { value: 1 }, nf: { value: new T.Vector2(.06, 1200) }, mx: { value: 14 } }, vertexShader: vs, depthTest: false,
    fragmentShader: `varying vec2 u;uniform sampler2D t,d;uniform vec2 px,nf;uniform float f,ap,mx;
    float Z(vec2 q){float z=texture2D(d,q).x*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
    float C(float z){return clamp((1.-f/z)*ap,-1.,1.)*mx;}
    void main(){float z0=Z(u),c0=C(z0);vec3 s=texture2D(t,u).rgb;float w=1.;
      if(mx*ap>.6){float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;for(int i=1;i<${small ? 24 : 36};i++){a+=2.39996;float r=sqrt(float(i)/${small ? 24 : 36}.)*mx;vec2 q=u+vec2(cos(a),sin(a))*r*px;
        float z=Z(q),c=C(z);float m=abs(c);if(z>z0)m=min(m,abs(c0)*1.6);float k=smoothstep(r-1.,r+1.,m);
        vec3 v=min(texture2D(t,q).rgb,vec3(4.));s+=v*k;w+=k;}}
      gl_FragColor=vec4(s/w,1.);}` }));
  const bloom = new UnrealBloomPass(new T.Vector2(4, 4), .5, .75, .85);
  const last = new FullScreenQuad(new T.ShaderMaterial({
    uniforms: { t: { value: B.texture }, ex: { value: 1 }, T: { value: 0 }, sh: { value: 0 } }, vertexShader: vs, depthTest: false,
    fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float ex,T,sh;
    vec3 aces(vec3 v){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=a*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);return clamp(b*v,0.,1.);}
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    void main(){vec3 c=texture2D(t,u).rgb*ex*1.35;vec2 q=u-.5;c*=1.-dot(q,q)*.55;c=aces(c);
      c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));
      c+=(h(u*917.+T)-.5)*.022;gl_FragColor=vec4(c,1.);}` }));

  let W, H, tall, keys, dpr = Math.min(devicePixelRatio || 1, 1.5);
  const size = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; tall = W / H < .9; keys = makeKeys(tall);
    R.setPixelRatio(dpr); R.setSize(W, H, false); const w = Math.max(4, W * dpr | 0), h = Math.max(4, H * dpr | 0);
    A.setSize(w, h); B.setSize(w, h); bloom.setSize(w, h); dof.material.uniforms.px.value.set(1 / w, 1 / h); U.uPx.value = dpr;
  };
  size(); addEventListener('resize', size);

  const target = () => clamp((scrollY - film.offsetTop) / (film.offsetHeight - innerHeight), 0, 1);
  let p = target(), vel = 0, prev = performance.now(), slow = 0, mx = 0, my = 0, sx = 0, sy = 0, frames = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } });
  const v1 = new T.Vector3(), foc = new T.Vector3(), kc = new T.Color();

  const render = now => {
    const dt = Math.min(.1, (now - prev) / 1000); prev = now; const time = calm ? 0 : now / 1000, goal = target();
    const old = p; p = calm ? goal : p + (goal - p) * (1 - Math.exp(-dt * 4.2)); if (Math.abs(goal - p) < 1e-5) p = goal;
    vel += ((dt ? Math.abs(p - old) / dt : 0) - vel) * Math.min(1, dt * 5);
    page.at(p);
    // sky and light
    const ex = N.skyAt(p, U), se = N.sunElev(p), side = p < .53 ? -1 : 1, me = N.moonElev(p) - (tall ? .06 : 0), ma = 101 * D;
    U.uSun.value.set(.03 * side, Math.sin(se), side * Math.cos(se)).normalize();
    U.uMoon.value.set(Math.sin(ma) * Math.cos(me), Math.sin(me), -Math.cos(ma) * Math.cos(me)); U.uMoonOn.value = N.moonOn(p);
    U.uStars.value = N.starsOn(p); U.uTime.value = time; U.uP.value = p; U.uCandle.value = N.candlesOn(p); U.uMist.value = N.mistOn(p);
    U.uTrail.value = calm ? 0 : .75 * Math.exp(-Math.pow((p - .542) / .04, 2)) + Math.min(.5, vel * 5);
    const ki = N.keyLight(p, kc), moon = p > .25 && p < .82;
    v1.copy(moon ? U.uMoon.value : U.uSun.value); v1.y = Math.max(v1.y, moon ? .5 : .2); v1.normalize();
    U.uKey.value.copy(v1); U.uKeyC.value.copy(kc).multiplyScalar(ki);
    key.color.copy(kc); key.intensity = ki;
    // camera
    pose(keys, p); sx += (mx - sx) * Math.min(1, dt * 3); sy += (my - sy) * Math.min(1, dt * 3);
    cam.position.copy(cur.pos); const near = cur.ap > .3 ? .07 : .3;
    cam.position.y -= sy * near * .5; cam.position.x += sx * near * Math.abs(cur.dir.z); cam.position.z += sx * near * cur.dir.x;
    cam.lookAt(v1.copy(cam.position).add(cur.dir)); cam.fov = cur.fov; cam.aspect = W / H;
    if (cur.side > .001) cam.setViewOffset(W, H, -W * .13 * cur.side, 0, W, H); else if (tall) cam.setViewOffset(W, H, 0, H * .1, W, H); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
    foc.copy(cam.position).addScaledVector(cur.dir, cur.focus); foc.x = clamp(foc.x, -.3, .3); foc.y = TOP; foc.z = clamp(foc.z, -20, 20);
    key.target.position.copy(foc); key.position.copy(foc).addScaledVector(U.uKey.value, 8);
    table.update(p, U.uCandle.value, foc, cam.position, time, p > .5);
    if (!env || (Math.abs(p - envP) > .004 && now - envT > 90)) { U.uDisc.value = 0; const e = pm.fromScene(skyScene, .01, 1, 1000, { size: 128 }); U.uDisc.value = 1; if (env) env.dispose(); env = e; scene.environment = e.texture; envP = p; envT = now; }
    scene.environmentIntensity = 1.05;
    if (Math.abs(p - shP) > 2e-4) { R.shadowMap.needsUpdate = true; shP = p; }
    // lens
    R.setRenderTarget(A); R.render(scene, cam);
    const du = dof.material.uniforms; du.f.value = cur.focus; du.ap.value = cur.ap * 1.05; du.mx.value = H * dpr * .0145;
    R.setRenderTarget(B); dof.render(R);
    const cn = U.uCandle.value; bloom.strength = .34 + .22 * cn; bloom.threshold = 1.0 - .35 * cn; bloom.render(R, null, B, dt, false);
    last.material.uniforms.ex.value = ex; last.material.uniforms.T.value = time % 1; R.setRenderTarget(null); last.render(R);
    // drop resolution if the machine cannot keep up
    if (++frames > 18 && !window.__still) { slow = slow * .9 + dt * .1; if (slow > .027 && dpr > .72) { dpr = Math.max(.7, dpr * .84); slow = .016; frames = 0; size(); } }
  };
  let on = true, raf = 0; const loop = t => { raf = 0; if (!on) return; render(t); raf = requestAnimationFrame(loop); };
  new IntersectionObserver(e => { on = e[0].isIntersecting; if (on && !raf) { prev = performance.now(); raf = requestAnimationFrame(loop); } }).observe($('#stage'));
  render(performance.now()); document.documentElement.classList.add('ready');
  // used only for stills: jump straight to a moment
  window.__jump = (q, t = 3000) => { on = false; window.__still = true; scrollTo(0, film.offsetTop + q * (film.offsetHeight - innerHeight)); p = target(); vel = 0; envP = -1; envT = -1e9; prev = t; render(t); };
}
try { start(); } catch (e) { console.error(e); document.documentElement.classList.add('ready', 'flat'); page.follow(film); }
