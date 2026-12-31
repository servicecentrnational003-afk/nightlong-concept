// Nine photographs of one table, one night. Scrolling runs the night down the table, from the horizon to the plate.
import { initPage } from './page.js';
const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const film = $('#film'), stage = $('#stage'), canvas = $('#scene');
const page = initPage([0, .14, .29, .43, .65, .79, .925, 1], p => scrollTo({ top: film.offsetTop + p * (film.offsetHeight - innerHeight), behavior: calm ? 'auto' : 'smooth' }));
const progress = () => clamp((scrollY - film.offsetTop) / (film.offsetHeight - innerHeight));

// from, to: where the photo rests. vp: end of the table. hor: horizon. fx: what a phone crop centres on.
// zin, zout: how close the camera is on arriving and on leaving. flame, mist: how much of each is alive
const SHOTS = [
  { from: 0, to: .035, vp: [.70, .34], hor: .31, fx: .69, zin: 1, zout: 2.1, flame: 0, mist: 0 },
  { from: .115, to: .175, vp: [.72, .28], hor: .27, fx: .69, zin: .8, zout: 1.12, flame: 0, mist: 0 },
  { from: .255, to: .33, vp: [.70, .25], hor: .26, fx: .72, zin: 1.1, zout: 1.12, flame: 1, mist: 0 },
  { from: .40, to: .455, vp: [.69, .33], hor: .30, fx: .70, zin: 1.1, zout: 1, flame: 1, mist: 0 },
  { from: .515, to: .57, vp: [.62, .64], hor: .60, fx: .56, zin: 1.7, zout: 1.7, flame: .7, mist: 0 },
  { from: .625, to: .68, vp: [.72, .33], hor: .30, fx: .72, zin: .85, zout: 1.12, flame: 1, mist: 0 },
  { from: .765, to: .82, vp: [.70, .28], hor: .33, fx: .71, zin: 1.1, zout: 1.12, flame: 1, mist: 1 },
  { from: .905, to: .94, vp: [.76, .31], hor: .30, fx: .70, zin: 1.1, zout: 1, flame: 0, mist: .5 },
  { from: .99, to: 1, vp: [.69, .34], hor: .31, fx: .69, zin: 1.9, zout: 1, flame: 0, mist: .5 },
];
const wait = {}, uris = {};
window.PHOTO = (i, uri) => { uris[i] = uri; wait[i]?.(uri); document.querySelectorAll(`[data-photo="${i}"]`).forEach(e => { e.src = uri; }); };
const load = i => new Promise((ok, no) => { wait[i] = ok; const s = document.createElement('script'); s.src = `img/${i + 1}.js`; s.onerror = no; document.head.append(s); });

const VS = '#version 300 es\nin vec2 a;out vec2 s;void main(){s=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const FS = `#version 300 es
precision highp float;in vec2 s;out vec4 o;
uniform sampler2D A,B;uniform vec4 ia,ib,la,lb;uniform vec2 V,mo,res;uniform float t,time,tall,fx,starA,starB,seed;
const float AR=1.7917;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.07+9.3;a*=.5;}return v;}
// i: end of table, zoom, horizon. l: flame, mist, move
vec3 photo(sampler2D T,vec2 q,vec4 i,vec4 l,float star){
  float d=smoothstep(i.w-.03,1.05,q.y);
  vec2 u=i.xy+(q-V)/(i.z*(1.+l.z*d))-mo*(.002+.014*d);
  float left=smoothstep(.0,.16,i.x-(u.y-i.y)*.62-.17-u.x);
  float g=left*smoothstep(.02,.4,u.y-i.w);
  float gust=n(vec2(u.x*5.-time*.45,u.y*4.+time*.1));
  u.x+=g*(gust-.5)*.0042+g*sin(time*1.7+u.x*60.+u.y*25.)*.0004;
  vec3 c=texture(T,u).rgb;
  if(star>=0.){ // each arc of light grows as you scroll
    vec3 base=textureLod(T,u,5.).rgb;vec2 e=(u-vec2(.548,.12))*vec2(AR,1.);float r=length(e),ang=atan(e.y,e.x)/6.2832;
    float ring=r*120.,k=floor(ring),hh=h(vec2(k,3.)),m=2.+floor(hh*4.);
    float a=fract(ang*m+hh*7.);float vis=1.-smoothstep(star*1.12-.08,star*1.12,a);
    float head=exp(-pow((a-star*1.04)*26.,2.))*step(star,.97);
    vec3 dt=max(c-base*1.02,0.);float sky=1.-smoothstep(.46,.54,u.y);
    c=mix(c,min(c,base*1.05)+dt*(vis*1.35+head*2.6),sky);
  }
  // candle flames breathe, and the light round them with them
  vec3 b=textureLod(T,u,6.).rgb;float fl=2.2*(fbm(vec2(time*4.,u.x*7.))-.47);
  float hot=smoothstep(.72,1.,c.r)*smoothstep(.12,.4,c.r-c.b),warm=smoothstep(.04,.3,b.r-b.b)*smoothstep(.15,.6,b.r)*smoothstep(i.y-.05,i.y+.12,u.y);
  c*=1.+l.x*fl*(hot*.10+warm*.06);
  if(l.y>0.){float w=fbm(vec2(u.x*3.2-time*.035,u.y*10.+time*.01));float band=exp(-pow((u.y-i.w-.05)*7.,2.))*left;
    c=mix(c,max(textureLod(T,vec2(u.x,i.w-.04),6.).rgb,c),smoothstep(.35,.8,w)*band*l.y*.5);}
  return c;
}
void main(){
  float a=res.x/res.y;vec2 q;float shade=1.;
  if(tall>.5){q=vec2(fx+(s.x-.5)*a/(.70*AR),s.y/.70);shade=1.-smoothstep(.74,1.06,q.y);if(q.y>1.)q.y=2.-q.y;}
  else if(a>AR)q=vec2(s.x,.62+(s.y-.62)*AR/a);else q=vec2(.64+(s.x-.64)*a/AR,s.y);
  vec3 c;
  if(t<=0.)c=photo(A,q,ia,la,starA);
  else{ // the change starts at the horizon and comes towards you
    float ord=clamp(q.y*.74+fbm(q*vec2(5.,7.)+seed)*.34-.06,0.,1.);
    float k=smoothstep(0.,1.,(t*1.34-ord)/.34);
    vec3 x=k<1.?photo(A,q,ia,la,starA):vec3(0.),y=k>0.?photo(B,q,ib,lb,starB):vec3(0.);
    c=sqrt(mix(x*x,y*y,k));
  }
  c=mix(vec3(.035,.045,.10),c,shade);
  c+=(h(s*res*.37+fract(time))-.5)*.018;
  o=vec4(c,1.);
}`;

async function start() {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false }); if (!gl) throw new Error('no webgl');
  const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(pr, k) });
  const small = Math.min(screen.width, screen.height) < 700, tex = [], ani = gl.getExtension('EXT_texture_filter_anisotropic');
  const fetchTex = async i => {
    const im = new Image(); im.src = await load(i); await im.decode(); const w = small ? 1800 : im.naturalWidth, bm = await createImageBitmap(im, { resizeWidth: w, resizeHeight: Math.round(w * im.naturalHeight / im.naturalWidth), resizeQuality: 'high' });
    const T = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bm); gl.generateMipmap(gl.TEXTURE_2D); bm.close();
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (ani) gl.texParameteri(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, 4); tex[i] = T;
  };
  let W, H, dpr = Math.min(devicePixelRatio || 1, 2);
  const size = () => { W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr | 0; canvas.height = H * dpr | 0; gl.viewport(0, 0, canvas.width, canvas.height); };
  size(); addEventListener('resize', size);
  let p = progress(), prev = 0, mx = 0, my = 0, sx = 0, sy = 0, slow = 0, frames = 0, on = true, raf = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !calm) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } });
  const bind = (unit, name, i) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.uniform1i(U[name], unit); };
  const has = i => { while (i > 0 && !tex[i]) i--; return i; };
  const render = now => {
    const dt = Math.min(.1, (now - prev) / 1000); prev = now; const goal = progress(), time = calm ? 0 : now / 1000 % 1000;
    p = calm ? goal : p + (goal - p) * (1 - Math.exp(-dt * 5)); if (Math.abs(goal - p) < 1e-5) p = goal; page.at(p);
    let i = 0; while (i < 8 && p >= SHOTS[i + 1].from) i++;
    const a = SHOTS[i], b = SHOTS[Math.min(8, i + 1)], raw = i < 8 ? clamp((p - a.to) / (b.from - a.to)) : 0, t = ease(raw), rest = a.to > a.from ? clamp((p - a.from) / (a.to - a.from)) : 0;
    // a slow push while resting, a longer one while the hour changes
    const drift = q => 1 + .035 * q, za = drift(rest) * Math.exp(Math.log(a.zout) * t), zb = Math.exp(Math.log(b.zin) * (1 - t)), k = ease(t);
    const V = [mix(a.vp[0], b.vp[0], k), mix(a.vp[1], b.vp[1], k)];
    sx += (mx - sx) * Math.min(1, dt * 3); sy += (my - sy) * Math.min(1, dt * 3);
    bind(0, 'A', has(i)); bind(1, 'B', has(Math.min(8, i + 1)));
    gl.uniform4f(U.ia, ...a.vp, Math.max(za, 1), a.hor); gl.uniform4f(U.ib, ...b.vp, Math.max(zb, 1), b.hor);
    gl.uniform4f(U.la, calm ? 0 : a.flame, a.mist, .05 * t, 0); gl.uniform4f(U.lb, calm ? 0 : b.flame, b.mist, .05 * (1 - t), 0);
    gl.uniform2f(U.V, ...V); gl.uniform2f(U.mo, sx, sy); gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform1f(U.t, t); gl.uniform1f(U.time, time); gl.uniform1f(U.seed, i * 3.7);
    gl.uniform1f(U.tall, W / H < .9 ? 1 : 0); gl.uniform1f(U.fx, mix(a.fx, b.fx, k));
    const star = clamp((p - .49) / .085) * .93 + .07; gl.uniform1f(U.starA, i === 4 ? star : -1); gl.uniform1f(U.starB, i === 3 ? star : -1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (++frames > 30 && dt < .1) { slow = slow * .92 + dt * .08; if (slow > .026 && dpr > .9) { dpr = Math.max(.85, dpr * .85); slow = .016; frames = 0; size(); } }
  };
  const loop = t => { raf = 0; if (!on) return; render(t); raf = requestAnimationFrame(loop); };
  const first = SHOTS.findLastIndex(s => p >= s.from); await fetchTex(0); if (first) await fetchTex(first);
  render(performance.now()); document.documentElement.classList.add('ready');
  new IntersectionObserver(e => { on = e[0].isIntersecting; if (on && !raf) { prev = performance.now(); raf = requestAnimationFrame(loop); } }).observe(stage);
  window.__jump = (q, t = 3000) => { on = false; scrollTo(0, film.offsetTop + q * (film.offsetHeight - innerHeight)); p = progress(); prev = t; frames = 0; render(t); };
  for (let i = 1; i < 9; i++) if (!tex[i]) await fetchTex(i);
  document.documentElement.classList.add('loaded');
}
start().catch(e => { // no WebGL: the same photographs, one after another
  console.warn(e); document.documentElement.classList.add('ready', 'flat'); page.follow(film);
  SHOTS.forEach((_, i) => { if (!uris[i]) load(i).then(show); }); let cur = -1;
  function show() { const p = progress(), i = SHOTS.reduce((b, s, j) => Math.abs((s.from + s.to) / 2 - p) < Math.abs((SHOTS[b].from + SHOTS[b].to) / 2 - p) ? j : b, 0); if (i !== cur && uris[i]) { cur = i; stage.style.background = `url(${uris[i]}) ${SHOTS[i].fx * 100}% 50%/cover`; } }
  addEventListener('scroll', show, { passive: true });
});
