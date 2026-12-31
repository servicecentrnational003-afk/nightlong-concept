// Sky, stars, hills, trees, grass, mist, fireflies.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const rr = (a, b) => a + (b - a) * rnd();

export const U = {
  uZ: { value: new T.Color() }, uM: { value: new T.Color() }, uH: { value: new T.Color() }, uA: { value: new T.Color() }, uG: { value: new T.Color() },
  uSun: { value: new T.Vector3(0, .1, -1) }, uMoon: { value: new T.Vector3(1, .1, .2) }, uMoonOn: { value: 0 }, uStars: { value: 0 },
  uKey: { value: new T.Vector3() }, uKeyC: { value: new T.Color() }, uTime: { value: 0 }, uCandle: { value: 0 }, uMist: { value: 0 },
  uP: { value: 0 }, uTrail: { value: 0 }, uDisc: { value: 1 }, uPole: { value: new T.Vector3(1, 0, 0) }, uPx: { value: 1 },
};

export const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;
export const SKY = `
uniform vec3 uZ,uM,uH,uA,uG,uSun,uMoon,uKey,uKeyC;uniform float uMoonOn,uStars,uTime,uCandle,uMist,uP,uDisc;
vec3 skyBase(vec3 d){
  float s=dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5;
  vec3 hor=mix(uA,uH,s*s*s);
  float h=max(d.y,0.);
  vec3 c=mix(hor,uM,smoothstep(0.,.26,h+.06*(1.-s)));
  return mix(c,uZ,smoothstep(.08,.75,h));
}`;

export function makeSky() {
  const m = new T.ShaderMaterial({
    uniforms: U, side: T.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader: NOISE + SKY + `varying vec3 d;
    void main(){
      vec3 v=normalize(d);vec3 c=skyBase(v);
      float day=1.-uStars;
      float sd=dot(v,uSun);
      float above=smoothstep(-.09,.02,uSun.y);
      c+=uH*(pow(max(sd,0.),12.)*.55+pow(max(sd,0.),90.)*.9)*above*(1.-.6*smoothstep(.9,1.,uP));
      // long evening clouds, lit from below by the sun
      if(v.y>0.){
        vec2 q=v.xz/(v.y+.16);
        float n=fbm(q*vec2(.55,1.7)+vec2(uP*2.6,uP*.7));
        float n2=fbm(q*vec2(1.4,4.2)+n*1.3+vec2(uP*4.,0.));
        float k=smoothstep(.46,.86,n*.72+n2*.4)*smoothstep(.015,.14,v.y)*smoothstep(1.,.45,v.y);
        float lit=.35+.9*pow(max(sd*.5+.5,0.),3.);
        vec3 cc=mix(uA*.8,uH*1.25,clamp(lit*(.45+.75*n2),0.,1.));
        c=mix(c,cc,k*.72*(.22+.78*day));
      }
      // milky way
      vec3 ax=normalize(vec3(.35,.55,-.62));
      float band=dot(v,ax);
      if(uStars>.01){
        vec2 q=vec2(atan(v.x,v.z)*2.,band*5.)+vec2(uP*.8,0.);
        float cl=fbm(q*2.2),du=fbm(q*4.5+9.);
        float b=exp(-band*band*22.)*(.35+cl*1.2)*smoothstep(.75,.3,du*exp(-band*band*90.)*1.5);
        c+=uStars*b*mix(vec3(.05,.065,.13),vec3(.17,.12,.13),cl)*smoothstep(0.,.35,v.y);
      }
      float md=acos(clamp(dot(v,uMoon),-1.,1.));
      vec3 mr=normalize(cross(vec3(0,1,0),uMoon)),mu=cross(uMoon,mr);
      vec2 mp=vec2(dot(v,mr),dot(v,mu))/.036;
      float disc=smoothstep(1.,.965,length(mp))*step(0.,dot(v,uMoon));
      float cr=fbm(mp*1.7+3.)*.65+fbm(mp*5.)*.35;
      vec3 mc=mix(vec3(.62,.66,.72),vec3(1.,.96,.87),smoothstep(.34,.62,cr))*(1.-.25*dot(mp,mp));
      c+=uMoonOn*uDisc*(vec3(.55,.66,1.)*(.16*exp(-md*9.)+.3*exp(-md*34.)));
      c=mix(c,mc*2.3,disc*uMoonOn*uDisc);
      c+=uDisc*vec3(1.,.72,.38)*14.*smoothstep(.99935,.9996,sd)*above;
      float fog=exp(-max(v.y,0.)*22.)*uMist*.5;
      c=mix(c,mix(uA,uH,pow(sd*.5+.5,2.))*1.02,fog);
      if(v.y<0.)c=mix(c,uG*.5,smoothstep(0.,-.06,v.y));
      gl_FragColor=vec4(c,1.);
    }` });
  const s = new T.Mesh(new T.SphereGeometry(400, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}

export function makeStars(n) {
  const S = 14, pos = [], k = [], mag = [], pts = [], pm = [];
  for (let i = 0; i < n; i++) {
    const y = rr(-1, 1), a = rr(0, 6.2832), r = Math.sqrt(1 - y * y), v = [r * Math.cos(a), y, r * Math.sin(a)], m = Math.pow(rnd(), 5) * .9 + .12, tint = rnd();
    pts.push(...v); pm.push(m, tint);
    for (let j = 0; j < S; j++) { pos.push(...v, ...v); k.push(j / S, (j + 1) / S); mag.push(m, tint, m, tint); }
  }
  const vs = point => `attribute vec2 mag;${point ? '' : 'attribute float k;'}uniform float uP,uTrail,uPx;uniform vec3 uPole;varying vec3 c;varying float a;
  void main(){float g=uP*2.6${point ? '' : '-k*uTrail'};vec3 v=position;
    v=v*cos(g)+cross(uPole,v)*sin(g)+uPole*dot(uPole,v)*(1.-cos(g));
    c=mix(vec3(.65,.78,1.),vec3(1.,.8,.58),mag.y*mag.y);
    a=mag.x*smoothstep(.0,.16,v.y)${point ? '' : '*(1.-k)*smoothstep(.002,.08,uTrail)*.75'};
    vec4 q=projectionMatrix*mat4(mat3(viewMatrix))*vec4(v*300.,1.);gl_Position=q.xyww;${point ? 'gl_PointSize=(1.3+mag.x*3.4)*uPx;' : ''}}`;
  const mk = point => new T.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: vs(point),
    fragmentShader: `varying vec3 c;varying float a;uniform float uStars;void main(){float s=1.;${point ? 'float r=length(gl_PointCoord-.5)*2.;s=smoothstep(1.,.1,r);' : ''}gl_FragColor=vec4(c*2.2,a*s*uStars);}` });
  const L = new T.BufferGeometry(); L.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); L.setAttribute('k', new T.Float32BufferAttribute(k, 1)); L.setAttribute('mag', new T.Float32BufferAttribute(mag, 2));
  const P = new T.BufferGeometry(); P.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); P.setAttribute('mag', new T.Float32BufferAttribute(pm, 2));
  const g = new T.Group(); const a = new T.LineSegments(L, mk(false)), b = new T.Points(P, mk(true));
  a.frustumCulled = b.frustumCulled = false; a.renderOrder = b.renderOrder = -9; g.add(a, b); return g;
}

const LAND = NOISE + SKY + `
vec3 haze(vec3 c,vec3 w,float k){vec3 v=w-cameraPosition;float d=length(v);vec3 dir=v/d;dir.y=.012;
  return mix(c,skyBase(normalize(dir)),1.-exp(-d*k*(1.+uMist*2.2)));}
vec3 amb(){return uZ*.45+uM*.4+mix(uA,uH,.35)*.3;}`;

export function makeLand() {
  const g = new T.Group();
  const mat = new T.ShaderMaterial({
    uniforms: U, vertexShader: `varying vec3 w,n;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: LAND + `varying vec3 w,n;void main(){
      float t=fbm(w.xz*.09);float r=length(w.xz);
      float tr=smoothstep(.45,.62,fbm(w.xz*.035+4.)) *smoothstep(60.,120.,r);
      vec3 g=mix(vec3(.10,.13,.045),vec3(.26,.24,.09),t);
      g=mix(g,vec3(.035,.06,.03),tr);
      float l=max(dot(normalize(n),uKey),0.);
      vec3 c=g*(amb()*1.5+uKeyC*(.16+l*.5));
      float cg=exp(-abs(w.x)*.62)*smoothstep(23.,19.,abs(w.z));
      c+=g*vec3(1.,.42,.12)*cg*uCandle*1.5;
      gl_FragColor=vec4(haze(c,w,.0052),1.);}` });
  const geo = new T.PlaneGeometry(1000, 1000, 180, 180); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const h = (x, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x), e = Math.min(1, Math.max(0, (r - 70) / 260));
    return e * e * (3 - 2 * e) * (15 + 11 * Math.sin(a * 3 + 1.2) + 8 * Math.sin(a * 7 + r * .012) + 5 * Math.sin(a * 13 + 2 + r * .03) + 9 * Math.sin(r * .022 + a * 2)) * .8 * (1 + r / 560) * (1 - .72 * Math.exp(-Math.pow((a - .19) / .4, 2)));
  };
  // squeeze vertices towards the centre so the near ground is smooth
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const s = Math.hypot(x, z) / 500; x *= .25 + .75 * s; z *= .25 + .75 * s; p.setXYZ(i, x, h(x, z), z); }
  geo.computeVertexNormals(); g.add(new T.Mesh(geo, mat));

  // trees
  const blobs = [];
  for (let i = 0; i < 9; i++) {
    const b = new T.IcosahedronGeometry(rr(1.1, 2), 3), q = b.attributes.position, ox = rr(-1.7, 1.7), oy = rr(3, 6.2), oz = rr(-1.7, 1.7);
    for (let j = 0; j < q.count; j++) { const x = q.getX(j), y = q.getY(j), z = q.getZ(j), n = 1 + .14 * Math.sin(x * 5.1 + i) * Math.sin(y * 4.3) + .1 * Math.sin(z * 9 + y * 7); q.setXYZ(j, x * n + ox, y * n * .9 + oy, z * n + oz); }
    b.computeVertexNormals(); blobs.push(b);
  }
  const tk = new T.CylinderGeometry(.16, .3, 4, 7); tk.translate(0, 2, 0); blobs.push(tk.toNonIndexed());
  const tg = mergeGeometries(blobs.map(b => { b.deleteAttribute('uv'); return b; }));
  const tm = new T.ShaderMaterial({
    uniforms: U, vertexShader: `varying vec3 w,n;void main(){vec4 q=modelMatrix*instanceMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: LAND + `varying vec3 w,n;void main(){float s=fbm(w.xy*2.+w.z);vec3 N=normalize(n);vec3 g=mix(vec3(.03,.05,.02),vec3(.11,.13,.045),s);
      vec3 c=g*(amb()*(1.1+.6*N.y)+uKeyC*max(dot(N,uKey)*.6+.25,0.)*.5);gl_FragColor=vec4(haze(c,w,.0052),1.);}` });
  const N = 110, im = new T.InstancedMesh(tg, tm, N), o = new T.Object3D();
  for (let i = 0; i < N; i++) {
    let a, r; do { a = rr(0, 6.283); r = 48 + Math.pow(rnd(), .7) * 130; } while (Math.abs(Math.cos(a)) * r < 13 || a < .36 || a > 6.25);
    const x = Math.cos(a) * r, z = Math.sin(a) * r, s = rr(.7, 1.5);
    o.position.set(x, h(x, z) - .3, z); o.rotation.y = rr(0, 6); o.scale.set(s * rr(.8, 1.2), s, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
  }
  im.frustumCulled = false; g.add(im);
  return g;
}

export function makeGrass(n) { // slices along the table, so what is off screen costs nothing
  const g = new T.Group(), K = 10; for (let k = 0; k < K; k++) g.add(slice(n / K | 0, k / K, 1 / K)); return g;
}
let grassMat;
function slice(n, from, part) {
  const g = new T.InstancedBufferGeometry(), S = 4, v = [], idx = [];
  for (let i = 0; i <= S; i++) { const t = i / S, w = (1 - t * t) * .5 + .02; v.push(-w, t, 0, w, t, 0); if (i < S) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx);
  const o = new Float32Array(n * 4), q = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const near = i < n * .62; let x = near ? Math.pow(rnd(), 1.35) * 13 + .5 : Math.pow(rnd(), 1.1) * 46 + 1; if (rnd() < .5) x = -x;
    const z = (from + rnd() * part - .5) * (near ? 64 : 110), ax = Math.abs(x);
    let h = rr(.24, .56) * (near ? 1 : 1.2); if (Math.abs(z) < 21.5) h *= T.MathUtils.lerp(.22, 1, T.MathUtils.smoothstep(ax, 1.05, 2.8));
    else if (ax < 1.6) h *= .55;
    o.set([x, z, h, rr(0, 6.283)], i * 4); q.set([rnd(), near ? rr(.008, .016) : rr(.02, .04)], i * 2);
  }
  g.setAttribute('o', new T.InstancedBufferAttribute(o, 4)); g.setAttribute('q', new T.InstancedBufferAttribute(q, 2)); g.instanceCount = n;
  const m = grassMat ||= new T.ShaderMaterial({
    uniforms: U, side: T.DoubleSide,
    vertexShader: NOISE + `attribute vec4 o;attribute vec2 q;uniform float uTime;varying vec3 w;varying float t,r;varying vec2 f;
    void main(){t=position.y;r=q.x;float c=cos(o.w),s=sin(o.w);
      float gust=vn(o.xy*.16+vec2(uTime*.55,uTime*.2));
      float b=(.18+r*.35+gust*.75)*o.z*t*t;
      float head=step(.86,r)*smoothstep(.72,.8,t)*3.;
      vec3 p=vec3(position.x*q.y*(1.+head)*c,t*o.z*(1.-b*.35),position.x*q.y*(1.+head)*s);
      p.x+=b*(.75+.4*c);p.z+=b*(.35+.5*s)+sin(uTime*2.1+o.x*3.+o.y)*.012*t;
      p.x+=o.x;p.z+=o.y;w=p;f=vec2(s,-c);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: LAND + `varying vec3 w;varying float t,r;varying vec2 f;
    void main(){
      vec3 a=mix(vec3(.05,.075,.02),vec3(.09,.12,.03),r),b=mix(vec3(.20,.26,.07),vec3(.46,.38,.17),smoothstep(.35,1.,r));
      vec3 g=mix(a,b,t*t*.85+.1);
      vec3 V=normalize(w-cameraPosition);
      float back=pow(max(dot(V,uKey),0.),5.);
      vec3 c=g*(amb()*(.45+1.5*t)+uKeyC*(.10+.32*t+back*2.1*t));
      float z=fract((w.z)/1.6)-.5;
      float cg=smoothstep(23.,19.,abs(w.z))*exp(-max(abs(w.x)-.6,0.)*.85);
      c+=g*vec3(1.,.42,.12)*cg*uCandle*(1.1+1.4*t);
      gl_FragColor=vec4(haze(c,w,.0052),1.);}` });
  const c = (from + part / 2 - .5) * 110; g.boundingBox = new T.Box3(new T.Vector3(-48, 0, Math.min(c - 5.5, c * .58 - 3.2)), new T.Vector3(48, 1, Math.max(c + 5.5, c * .58 + 3.2))); g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
  return new T.Mesh(g, m);
}

export function makeMist() {
  const g = new T.Group();
  [[26, 3.2, .5], [44, 6, .75], [72, 11, 1], [115, 20, 1]].forEach(([r, h, k], i) => {
    const m = new T.ShaderMaterial({
      uniforms: { ...U, uK: { value: k }, uS: { value: i * 7.3 } }, side: T.DoubleSide, transparent: true, depthWrite: false,
      vertexShader: `varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: LAND + `varying vec2 u;varying vec3 w;uniform float uK,uS;void main(){
        float ang=u.x*6.2832;vec2 q=vec2(cos(ang),sin(ang))*5.+uS;
        float n=fbm(q+vec2(uTime*.03+uP*5.,u.y*1.8));
        float a=smoothstep(.28,.75,n+.25*(1.-u.y))*smoothstep(1.,.1,u.y)*smoothstep(0.,.12,u.y)*uK*uMist*.62;
        vec3 v=normalize(w-cameraPosition);v.y=.03;gl_FragColor=vec4(skyBase(normalize(v))*1.04,a);}` });
    const c = new T.Mesh(new T.CylinderGeometry(r, r, h, 64, 1, true), m); c.position.y = h / 2 - .2; c.renderOrder = 5 - i; g.add(c);
  });
  return g;
}

export function makeFireflies(n) {
  const g = new T.BufferGeometry(), p = [], s = [];
  for (let i = 0; i < n; i++) { const x = (rnd() < .5 ? -1 : 1) * (1.4 + Math.pow(rnd(), 1.5) * 13); p.push(x, rr(.3, 1.7), rr(-25, 25)); s.push(rnd() * 100); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('s', new T.Float32BufferAttribute(s, 1));
  const m = new T.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute float s;uniform float uTime,uPx;varying float a;void main(){vec3 p=position;p.x+=sin(uTime*.31+s)*.7;p.z+=cos(uTime*.23+s*1.7)*.8;p.y+=sin(uTime*.5+s*2.)*.2;
      a=pow(max(sin(uTime*1.1+s*5.),0.),6.);vec4 q=viewMatrix*vec4(p,1.);gl_PointSize=clamp(46./-q.z,2.,16.)*uPx;gl_Position=projectionMatrix*q;}`,
    fragmentShader: `varying float a;uniform float uStars;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.5,1.7,.45)*2.,a*uStars*pow(max(1.-r,0.),2.));}` });
  const q = new T.Points(g, m); q.frustumCulled = false; return q;
}
