// Efeitos: partículas com erosão por ruído, raios, gelo, rochas, água, ventania, rastros e marcas no chão.
import * as THREE from '../lib/three.module.min.js';
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), { clamp } = THREE.MathUtils;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const ELEM = {
  fogo: { a: [1, .78, .34], b: [1, .26, .03], hex: 0xff6a1c }, gelo: { a: [.92, .98, 1], b: [.35, .75, 1], hex: 0x8fdcff }, raio: { a: [1, 1, .86], b: [1, .80, .16], hex: 0xffe04a },
  terra: { a: [.78, .62, .44], b: [.42, .31, .22], hex: 0xd89a58 }, sombra: { a: [.50, .20, .95], b: [.20, .03, .42], hex: 0xa040ff }, agua: { a: [.88, 1, 1], b: [.10, .62, .72], hex: 0x3fe0d8 },
  chi: { a: [1, .96, .78], b: [1, .68, .20], hex: 0xffcf66 }, vento: { a: [.94, 1, .95], b: [.55, .88, .70], hex: 0x9dffc4 },
};
// ---- ruído e atlas de texturas
const P = new Uint8Array(512); { let s = 9; const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1);[p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
function vn(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => P[(P[a & 255] + b) & 255] / 255; return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; }
const fbm = (x, y, o = 4) => { let s = 0, a = .5; for (let k = 0; k < o; k++) { s += a * vn(x, y); x *= 2.03; y *= 2.03; a *= .5; } return s; };
const S = { glow: 0, flame: 1, smoke: 2, streak: 3, shard: 4, drop: 5, ring: 6, flare: 7, wisp: 8, chip: 9, snow: 10, flame2: 11 };
function atlas() {
  const C = 128, N = 4, c = document.createElement('canvas'); c.width = c.height = C * N; const g = c.getContext('2d'), im = g.createImageData(C * N, C * N), d = im.data;
  const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  for (let k = 0; k < 12; k++) for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
    const u = (x + .5) / C * 2 - 1, v = (y + .5) / C * 2 - 1, r = Math.hypot(u, v), an = Math.atan2(v, u); let a = 0; const e = ss(1, .72, r);
    switch (k) {
      case 0: a = Math.pow(Math.max(0, 1 - r), 2.2); break;
      case 1: a = ss(.95, .1, r + (fbm(u * 2.6 + 5, v * 1.7 + 3) - .47) * 1.5) * e; break;
      case 11: a = ss(.95, .05, Math.hypot(u * 1.5, v) + (fbm(u * 3.4 + 15, v * 1.5 + 31) - .47) * 1.6) * e; break;
      case 2: a = ss(.98, .0, r + (fbm(u * 2.2 + 40, v * 2.2 + 11, 5) - .47) * 1.1) * e * .9; break;
      case 3: a = Math.pow(Math.max(0, 1 - Math.abs(v) * 9), 1.4) * Math.pow(Math.max(0, 1 - Math.abs(u)), 1.2); break;
      case 4: { const q = Math.abs(u) * 2.2 + Math.abs(v) * 1.02; a = q < .95 ? .55 + .45 * (u > 0 ? .3 : 1) : 0; break; }
      case 5: a = ss(.55, .25, Math.hypot(u, v * .7)) * (.45 + .55 * ss(.5, .1, Math.hypot(u + .15, v + .2))); break;
      case 6: a = Math.pow(Math.max(0, 1 - Math.abs(r - .78) * 7), 2) * (.7 + .3 * vn(an * 4 + 20, 1)); break;
      case 7: a = Math.pow(Math.max(0, 1 - r), 3) + Math.pow(Math.max(0, 1 - Math.abs(u) * 14), 2) * Math.max(0, 1 - Math.abs(v)) ** 2 + Math.pow(Math.max(0, 1 - Math.abs(v) * 14), 2) * Math.max(0, 1 - Math.abs(u)) ** 2; break;
      case 8: a = Math.exp(-(((r - .72) * 10) ** 2)) * Math.max(0, Math.cos(an)) ** 1.8 * (.35 + .65 * vn(r * 26, an * 2.2 + 9)); break;
      case 9: a = r < .55 + .25 * vn(an * 1.6 + 30, 2) ? .5 + .5 * ss(.5, -.6, u + v) : 0; break;
      case 10: a = ss(.7, .1, r); break;
    }
    const o = ((Math.floor(k / N) * C + y) * C * N + (k % N) * C + x) * 4; d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = clamp(a, 0, 1) * 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), C * N, C * N); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
class Particles {
  constructor(max, tex, additive) {
    this.max = max; this.list = []; this.add_ = additive; const g = this.geo = new THREE.BufferGeometry(); const A = (n, s) => { const a = new THREE.BufferAttribute(new Float32Array(max * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a.array; };
    this.p = A('position', 3); this.c = A('aCol', 4); this.d = A('aDat', 4);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.CustomBlending : THREE.NormalBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, uniforms: { t: { value: tex }, h: { value: 600 } },
      vertexShader: `attribute vec4 aCol; attribute vec4 aDat; uniform float h; varying vec4 vC; varying vec3 vD; void main(){ vC=aCol; vD=aDat.yzw; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(aDat.x*h*projectionMatrix[1][1]/-m.z,500.); }`,
      fragmentShader: `uniform sampler2D t; varying vec4 vC; varying vec3 vD; void main(){ vec2 p=gl_PointCoord-.5; float c=cos(vD.x),s=sin(vD.x); p=mat2(c,-s,s,c)*p; if(max(abs(p.x),abs(p.y))>.495) discard; vec2 cell=vec2(mod(vD.y,4.),floor(vD.y/4.)); float a=texture2D(t,(cell+.5+p)/4.).a; float e=vD.z; a=e>0.?smoothstep(e,min(1.,e+.38),a):a; a*=vC.a; if(a<.004) discard; gl_FragColor=vec4(vC.rgb,a);
 #include <colorspace_fragment>

      }` });
    this.obj = new THREE.Points(g, this.mat); this.obj.frustumCulled = false; this.obj.renderOrder = additive ? 6 : 5;
  }
  emit(o) { if (this.list.length >= this.max) this.list.shift(); this.list.push({ t: 0, life: .5, x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, s: .2, s1: null, r: rand(6.28), vr: 0, sp: 0, a: 1, er: 0, c: [1, 1, 1], c1: null, floor: false, ...o }); }
  update(dt) {
    let n = 0; const L = this.list, { p, c, d } = this;
    for (let i = 0; i < L.length; i++) {
      const q = L[i]; q.t += dt; if (q.t >= q.life) continue; L[n] = q; const k = q.t / q.life, dr = Math.exp(-q.drag * dt);
      q.vy -= q.g * dt; q.vx *= dr; q.vy *= dr; q.vz *= dr; if (q.orb) { const o = q.orb; o.a += o.w * dt; o.r += (o.vr || 0) * dt; q.y += q.vy * dt; const hh = o.cone ? .35 + q.y * o.cone : 1; q.x = o.o.x + Math.cos(o.a) * o.r * hh; q.z = o.o.z + Math.sin(o.a) * o.r * hh * .8; }
      else { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; }
      if (q.floor && q.y < .02) { q.y = .02; q.vy *= -.3; q.vx *= .5; q.vz *= .5; }
      const f = q.fi ? Math.min(1, k / q.fi) : 1, a = q.a * f * (q.er ? Math.min(1, (1 - k) * 3) : (1 - k) ** (q.fade || 1)), i3 = n * 3, i4 = n * 4, c1 = q.c1 || q.c;
      p[i3] = q.x; p[i3 + 1] = q.y; p[i3 + 2] = q.z; c[i4] = q.c[0] + (c1[0] - q.c[0]) * k; c[i4 + 1] = q.c[1] + (c1[1] - q.c[1]) * k; c[i4 + 2] = q.c[2] + (c1[2] - q.c[2]) * k; c[i4 + 3] = a;
      d[i4] = q.s1 === null ? q.s : q.s + (q.s1 - q.s) * Math.sqrt(k); d[i4 + 1] = q.r + q.vr * q.t; d[i4 + 2] = q.sp; d[i4 + 3] = q.er ? .02 + k * q.er : 0; n++;
    }
    L.length = n; this.geo.setDrawRange(0, n); for (const k of ['position', 'aCol', 'aDat']) { const a = this.geo.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
}
// ---- malhas
const jag = (g, k, seed = 1) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + (vn(x * 3 + seed * 9 + 50, y * 3 + z * 5 + 50) - .5) * k; p.setXYZ(i, x * n, y * n, z * n); } const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; };
const noiseGL = `float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){return ns(p)*.5+ns(p*2.1)*.27+ns(p*4.3)*.15+ns(p*8.7)*.08;}`;
function energyMat(e, o = {}) { // casca de energia com ruído rolando
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: o.dark ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { T: { value: 0 }, A: { value: 1 }, ca: { value: new THREE.Color(...e.a) }, cb: { value: new THREE.Color(...e.b) }, sc: { value: new THREE.Vector2(...(o.sc || [4, 2])) }, sp: { value: new THREE.Vector2(...(o.sp || [.3, -2])) }, pw: { value: o.pw || 1.3 }, th: { value: o.th || .35 } },
    vertexShader: `varying vec2 vU; varying vec3 vN,vV; void main(){ vU=uv; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float T,A,pw,th; uniform vec3 ca,cb; uniform vec2 sc,sp; varying vec2 vU; varying vec3 vN,vV; ${noiseGL} void main(){ float n=fb(vU*sc+sp*T); float f=abs(dot(normalize(vN),vV)); float edge=${o.rim ? 'pow(1.-f,pw)' : 'pow(f,pw)'}; float a=smoothstep(th,th+.35,n)*edge; ${o.beam ? `a*=${o.beam.toFixed(2)}*smoothstep(0.,.10,min(vU.y,1.-vU.y));` : ''} ${o.caps ? 'a*=smoothstep(0.,.12,vU.y)*smoothstep(1.,.72,vU.y);' : ''} gl_FragColor=vec4(mix(cb,ca,clamp(a*1.3-.2,0.,1.)),a*A);
 #include <colorspace_fragment>

    }` });
}
// Onda quebrando vista de lado: massa d'água com veios, espuma na crista e na base
const waveMat = (i, dir) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { T: { value: 0 }, A: { value: 0 }, sd: { value: i * 7.3 }, dr: { value: dir } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float T,A,sd,dr; varying vec2 u; ${noiseGL} void main(){
    vec2 p=vec2(dr>0.?u.x:1.-u.x,u.y); float g=.35+.65*A; float n=fb(vec2(p.x*7.-T*2.2+sd,p.y*5.+T*.7)), m=fb(vec2(p.x*16.+sd,p.y*11.-T*3.));
    float back=.80*g*pow(smoothstep(-.05,.70,p.x),1.25); float h=back+(n-.5)*.13; float front=.80+.13*pow(clamp(p.y/(.8*g),0.,1.),1.6)-.10*sin(clamp(p.y/(.8*g),0.,1.)*3.1)+(m-.5)*.05;
    float d=min(h-p.y,(front-p.x)*1.6); float body=smoothstep(0.,.035,d); float foam=smoothstep(.17,.0,d)*smoothstep(.25,.62,m+n*.35)+smoothstep(.16,.0,p.y)*smoothstep(.35,.7,m)+smoothstep(.55,.85,n*m*2.3)*.6;
    float vein=fb(vec2((p.x-p.y*.55)*22.+sd,p.y*3.5-T*3.4)); vec3 deep=vec3(.006,.075,.095), mid=vec3(.03,.30,.34), c=mix(deep,mid,smoothstep(.2,.85,p.y/max(h,.01)*.7+vein*.55)); c+=vec3(.10,.42,.44)*pow(vein,3.)*1.6; c=mix(c,vec3(.80,.92,.94),clamp(foam,0.,1.));
    gl_FragColor=vec4(c,body*A*mix(.86,1.,clamp(foam,0.,1.))*smoothstep(0.,.18,p.x)*smoothstep(.0,.07,p.y-.012+(m-.5)*.07));
 #include <colorspace_fragment>

  }` });
const waterMat = () => new THREE.MeshStandardMaterial({ color: 0x4fc4cc, roughness: .06, metalness: .15, transparent: true, opacity: .62, envMapIntensity: 1.6, side: THREE.DoubleSide, emissive: 0x0b6a70, emissiveIntensity: .35 });
const geo = {};
function build() {
  geo.rock = [1, 2, 3].map(i => jag(new THREE.IcosahedronGeometry(1, 2), .55, i)); geo.pillar = [1, 2, 3].map(i => { const g = new THREE.CylinderGeometry(.32, 1, 2, 7, 5); g.translate(0, 1, 0); return jag(g, .5, i); });
  geo.ice = [1, 2].map(i => { const g = new THREE.CylinderGeometry(.0, .5, 1, 6, 3); g.translate(0, .5, 0); return jag(g, .22, i); }); geo.shard = (() => { const g = new THREE.OctahedronGeometry(1, 0); g.scale(2.4, .55, .55); return jag(g, .2, 2); })();
  geo.sph = new THREE.SphereGeometry(1, 28, 20); geo.cone = (() => { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector2(.16 + .84 * t ** 1.5, t)); } return new THREE.LatheGeometry(pts, 36); })(); geo.tube = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 24, 8, true); return g; })();
  geo.claw = (() => { const g = new THREE.CylinderGeometry(.01, .11, 1.3, 7, 14); g.translate(0, .65, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 2.3) * .30 * y); p.setZ(i, p.getZ(i) + Math.sin(y * 5) * .06); } g.computeVertexNormals(); return g; })();
  geo.wave = (() => { const g = new THREE.PlaneGeometry(3.4, 3.2, 34, 26); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getX(i), v = (p.getY(i) + 1.6) / 3.2, a = v * 3.6; p.setXYZ(i, -.75 + Math.sin(a) * .8 * (1 - v * .25) + v * .55 + Math.sin(z * 3) * .06, 2.25 * Math.sin(Math.min(1.75, a * .62)) * (1 - .10 * z * z * .5) - (a > 2.6 ? (a - 2.6) * .45 : 0), z); } g.computeVertexNormals(); return g; })();
  geo.quad = new THREE.PlaneGeometry(1, 1);
}
let crackTex, scorchTex;
function decals() {
  const mk = f => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); f(g); return new THREE.CanvasTexture(c); };
  crackTex = mk(g => { g.translate(128, 128); for (let i = 0; i < 13; i++) { let a = i / 13 * 6.28 + rand(.3), x = 0, y = 0, w = 6; while (w > .5) { const nx = x + Math.cos(a) * 11, ny = y + Math.sin(a) * 11; g.strokeStyle = 'rgba(12,8,6,.92)'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += rand(-.5, .5); w *= .86; if (Math.random() < .25 && w > 2) { g.lineWidth = w * .5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a + .9) * 22, y + Math.sin(a + .9) * 22); g.stroke(); } } } });
  scorchTex = mk(g => { const r = g.createRadialGradient(128, 128, 10, 128, 128, 126); r.addColorStop(0, 'rgba(8,5,4,.85)'); r.addColorStop(.5, 'rgba(12,8,6,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
}
class Bolt { // fita de raio voltada para a câmera, redesenhada a cada poucos quadros
  constructor(scene, hex, w = .05) { this.n = 22; const g = new THREE.BufferGeometry(); this.pos = new Float32Array(this.n * 6 * 2); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); const id = []; for (let k = 0; k < 2; k++) for (let i = 0; i < this.n - 1; i++) { const a = (k * this.n + i) * 2; id.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(id); this.w = w; const G = g; this.core = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: 2, depthWrite: false, blending: THREE.AdditiveBlending })); this.core.frustumCulled = false; this.core.renderOrder = 7; scene.add(this.core); this.core.material.color.set(hex).lerp(new THREE.Color(1, 1, 1), .72); }
  set(a, b, amp, cam) { const d = b.clone().sub(a), L = d.length() || 1, up = V(-d.y, d.x, 0).normalize(); for (let k = 0; k < 2; k++) { let o1 = 0; const w0 = k ? this.w * .4 : this.w; for (let i = 0; i < this.n; i++) { const t = i / (this.n - 1), env = Math.sin(t * Math.PI) ** .5; o1 = o1 * .55 + rand(-1, 1) * amp; const x = a.x + d.x * t + up.x * o1 * env, y = a.y + d.y * t + up.y * o1 * env, z = a.z + d.z * t + rand(-.02, .02), w = w0 * (.6 + rand(.8)), j = (k * this.n + i) * 6; this.pos.set([x + up.x * w, y + up.y * w, z, x - up.x * w, y - up.y * w, z], j); } } this.core.geometry.attributes.position.needsUpdate = true; }
  dispose() { this.core.removeFromParent(); this.core.geometry.dispose(); this.core.material.dispose(); }
}

export class VFX {
  constructor(scene, quality = 1) {
    if (!geo.sph) { build(); decals(); }
    this.scene = scene; this.q = quality; const t = atlas(); this.add = new Particles(700, t, true); this.nor = new Particles(900, t, false); scene.add(this.add.obj, this.nor.obj);
    this.live = new Map(); this.temps = []; this.lights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffffff, 0, 6, 1.8); l.position.set(0, 1, .6); scene.add(l); return { l, k: 0, d: 6 }; });
    this.rockMat = new THREE.MeshStandardMaterial({ color: 0x77695b, roughness: 1 }); this.iceMat = new THREE.MeshStandardMaterial({ color: 0xbfe9ff, roughness: .08, metalness: .1, transparent: true, opacity: .82, emissive: 0x2a86c0, emissiveIntensity: .35, envMapIntensity: 1.8, flatShading: true }); this.clawMat = new THREE.MeshStandardMaterial({ color: 0x0b0512, roughness: .35, emissive: 0x4a10a0, emissiveIntensity: .14 }); this.T = 0; this.flash = 0;
  }
  n(k) { return Math.max(1, Math.round(k * this.q)); }
  light(x, y, hex, k, d = 7) { const L = this.lights.reduce((a, b) => b.k < a.k ? b : a); L.l.color.set(hex); L.l.position.set(x, y, .9); L.k = Math.min(7, k * .5); L.d = d; }
  // ---- emissores
  fire(x, y, n, s = .3, up = 1.6, sx = .15, vx = 0) { // chamas: corpo opaco alaranjado + brilho somado por cima
    for (let i = 0; i < this.n(n); i++) { const g = i % 3 === 2, o = { x: x + rand(-sx, sx), y: y + rand(-sx, sx), z: rand(-sx, sx) + .04, vx: vx + rand(-.35, .35), vy: up * rand(.5, 1.2), vz: rand(-.2, .2), drag: 1, life: rand(.22, .5), s: s * rand(.55, 1), s1: s * rand(1.0, 1.6), sp: Math.random() < .5 ? S.flame : S.flame2, vr: rand(-1.5, 1.5), r: rand(-.5, .5), er: .75 }; if (g) this.add.emit({ ...o, c: [1.1, .50, .12], c1: [.7, .08, .01], a: .42 }); else this.nor.emit({ ...o, c: [1.05, .60, .16], c1: [.72, .10, .012], a: .80 }); }
    if (Math.random() < .3 * n) this.add.emit({ x, y, z: 0, s: s * 2.6, life: .12, sp: S.glow, c: [1, .36, .07], a: .16 });
  }
  embers(x, y, n, sp = 2.4) { for (let i = 0; i < this.n(n); i++) this.add.emit({ x, y, z: rand(-.1, .2), vx: rand(-sp, sp), vy: rand(.4, sp * 1.3), vz: rand(-sp, sp) * .4, g: 2.5, drag: .8, life: rand(.5, 1.2), s: rand(.02, .05), sp: S.glow, c: [2.2, 1.0, .3], c1: [1.2, .2, .02] }); }
  smoke(x, y, n, o = {}) { const s = o.s || .4; for (let i = 0; i < this.n(n); i++) this.nor.emit({ x: x + rand(-.2, .2), y: y + rand(-.05, .15), z: rand(-.2, .2), vx: rand(-.6, .6) * (o.sp || 1), vy: rand(.2, .9) * (o.up === undefined ? 1 : o.up), vz: rand(-.25, .25), drag: 1.6, life: rand(.6, 1.3), s: s * rand(.6, 1), s1: s * rand(1.6, 2.6), sp: S.smoke, vr: rand(-.8, .8), c: o.c || [.16, .15, .14], a: o.a || .34, fi: .12 }); }
  dust(x, n = 8, c = [.42, .37, .31], k = 1) { for (let i = 0; i < this.n(n); i++) { const d = rand(-1, 1); this.nor.emit({ x: x + d * .2, y: .05, z: rand(-.15, .25), vx: d * 1.7 * k, vy: rand(.1, .55) * k, vz: rand(-.2, .4), drag: 3, life: rand(.5, 1), s: .16 * k, s1: rand(.45, .8) * k, sp: S.smoke, c, a: .26, fi: .08 }); } }
  sparks(x, y, n, c, sp = 5, g = 9) { for (let i = 0; i < this.n(n); i++) { const a = rand(6.28), v = rand(.3, 1) * sp, vx = Math.cos(a) * v, vy = Math.sin(a) * v; this.add.emit({ x, y, z: .15, vx, vy, vz: rand(-1, 1), g, drag: 2, life: rand(.15, .4), s: rand(.10, .26), sp: S.streak, r: -Math.atan2(-vy, vx), c, a: .95 }); } }
  sweat(x, y, dir, n) { for (let i = 0; i < this.n(n); i++) this.nor.emit({ x, y, z: rand(-.05, .15), vx: dir * rand(.4, 3.6), vy: rand(-.4, 2.6), vz: rand(-.8, .8), g: 9, life: rand(.3, .6), s: rand(.012, .032), sp: S.drop, c: [.86, .92, .96], a: .8, floor: true }); }
  chips(x, y, n, c = [.45, .36, .28], v = 3) { for (let i = 0; i < this.n(n); i++) this.nor.emit({ x: x + rand(-.2, .2), y, z: rand(-.2, .2), vx: rand(-v, v), vy: rand(1, v * 1.5), vz: rand(-1, 1.4), g: 11, life: rand(.6, 1.1), s: rand(.03, .11), sp: S.chip, vr: rand(-9, 9), c, a: 1, fade: .3, floor: true }); }
  shards(x, y, n, v = 3) { for (let i = 0; i < this.n(n); i++) this.nor.emit({ x: x + rand(-.2, .2), y: y + rand(-.3, .3), z: rand(-.1, .2), vx: rand(-v, v), vy: rand(.5, v * 1.2), vz: rand(-1, 1), g: 10, life: rand(.5, 1), s: rand(.04, .15), sp: S.shard, vr: rand(-8, 8), c: [.78, .94, 1], a: .9, fade: .4, floor: true }); }
  water(x, y, n, o = {}) { for (let i = 0; i < this.n(n); i++) { const v = o.v || 2; this.nor.emit({ x: x + rand(-.15, .15) * (o.w || 1), y: y + rand(-.12, .12), z: rand(-.12, .2), vx: (o.vx || 0) + rand(-v, v) * .5, vy: (o.vy || 0) + rand(.2, v), vz: rand(-.8, .8), g: 9, life: rand(.35, .8), s: rand(.03, .11), sp: S.drop, c: [.72, .95, .98], a: .75, floor: true }); if (i % 3 === 0) this.nor.emit({ x, y, z: 0, vx: (o.vx || 0) * .4 + rand(-.6, .6), vy: (o.vy || 0) * .5 + rand(.2, .8), drag: 1.5, g: 1.5, life: rand(.3, .7), s: .14, s1: .5, sp: S.smoke, c: [.80, .95, .97], a: .30 }); } }
  ring(x, y, c, s = 1.2, life = .28, a = .8) { this.add.emit({ x, y, z: .12, s: .15, s1: s, life, sp: S.ring, c, a }); }
  decal(x, kind, s, life) { const m = new THREE.Mesh(geo.quad, new THREE.MeshBasicMaterial({ map: kind === 'crack' ? crackTex : scorchTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.rotation.set(-Math.PI / 2, 0, rand(6)); m.position.set(x, .008, 0); m.scale.set(s, s * .8, 1); m.renderOrder = 2; this.scene.add(m); this.temps.push({ t: 0, life, up: (t, k) => { m.material.opacity = Math.min(1, (1 - k) * 3); }, end: () => { m.removeFromParent(); m.material.dispose(); } }); }

  impact(x, y, p, elem, dir, blocked) {
    if (!elem && !blocked) { // contato físico: suor, poeira do tecido e um clarão curto
      this.add.emit({ x, y, z: .2, s: .16 + p * .07, s1: .30 + p * .12, life: .08 + p * .02, sp: S.flare, c: [1, .92, .78], a: .55, r: rand(1.5) }); this.sweat(x, y, dir, 12 + p * 14); this.smoke(x, y, 2 + p * 2, { s: .10 + p * .05, a: .22, c: [.82, .80, .77], sp: 1.6 });
      this.nor.emit({ x, y, z: .1, s: .2, s1: .55 + p * .3, life: .16 + p * .03, sp: S.ring, c: [.95, .93, .9], a: .10 + p * .07 }); return;
    }
    const e = ELEM[elem], c = blocked ? [.7, .85, 1.1] : e ? e.a.map(v => v * 1.3) : [1.25, 1.12, .92];
    this.add.emit({ x, y, z: .2, s: .20 + p * .10, s1: .42 + p * .20, life: .10 + p * .03, sp: S.flare, c, a: .6, r: rand(1.5) }); this.add.emit({ x, y, z: .18, s: .4 + p * .2, life: .12, sp: S.glow, c, a: .25 });
    if (p > 0 || blocked) this.ring(x, y, c, .5 + p * .4, .18 + p * .04, blocked ? .4 : .16); this.sparks(x, y, blocked ? 7 : 3 + p * 5, c, 3.5 + p * 1.6);
    if (!blocked) { this.sweat(x, y, dir, 6 + p * 7); this.smoke(x, y, 1 + p, { s: .14 + p * .05, a: .12, c: [.7, .68, .65] }); } this.light(x, y, e ? e.hex : blocked ? 0xbfd8ff : 0xfff0d8, e ? 5 + p * 3 : 3); if (e) this.splash(elem, x, y, p);
  }
  splash(elem, x, y, p = 1) {
    const k = 6 + p * 6;
    switch (elem) {
      case 'fogo': this.fire(x, y, k, .34, 1.4, .16); this.embers(x, y, k, 3); this.smoke(x, y + .2, 2 + p, { s: .4 }); break; case 'gelo': this.shards(x, y, k + 4); this.smoke(x, y, 4, { s: .4, c: [.85, .95, 1], a: .28, up: .1 }); break;
      case 'raio': this.sparks(x, y, k * 1.6, [2, 1.8, .9], 7); for (let i = 0; i < 2; i++) this.arc(V(x, y, .1), V(x + rand(-.8, .8), y + rand(-.7, .7), .1), 0xffe680, .14, .08); break; case 'terra': this.chips(x, y, k + 6); this.smoke(x, y, 5, { s: .5, c: [.45, .38, .3] }); break;
      case 'sombra': this.shadow(x, y, k); break; case 'agua': this.water(x, y, k * 2, { v: 3.2 }); break; case 'chi': this.glowBurst(x, y, k, ELEM.chi); break; case 'vento': this.wind(x, y, k); break;
    }
  }
  shadow(x, y, n) { for (let i = 0; i < this.n(n); i++) { this.nor.emit({ x: x + rand(-.15, .15), y: y + rand(-.15, .15), z: .02, vx: rand(-.9, .9), vy: rand(-.2, 1.1), drag: 1.5, life: rand(.35, .8), s: .2, s1: rand(.5, .8), sp: S.smoke, c: [.05, .01, .09], a: .6, vr: rand(-2, 2) }); if (i % 2) this.add.emit({ x, y, z: .1, vx: rand(-1.6, 1.6), vy: rand(-1, 2), drag: 1, life: rand(.25, .6), s: rand(.10, .3), sp: S.flame, er: .7, c: [.28, .07, .62], c1: [.08, .01, .22], a: .55, vr: rand(-3, 3) }); } }
  glowBurst(x, y, n, e) { for (let i = 0; i < this.n(n); i++) { const a = rand(6.28), v = rand(.5, 3); this.add.emit({ x, y, z: .1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.5, life: rand(.3, .7), s: rand(.03, .10), sp: S.glow, c: e.a.map(q => q * 1.7), c1: e.b }); } if (n > 2) this.add.emit({ x, y, z: .1, s: .35, s1: .9, life: .24, sp: S.flare, c: e.b, a: .5 }); }
  wind(x, y, n) { for (let i = 0; i < this.n(n); i++) this.nor.emit({ x: x + rand(-.2, .2), y: y + rand(-.3, .3), z: rand(-.1, .2), vx: rand(-1.6, 1.6), vy: rand(-.3, 1.5), drag: 2, life: rand(.25, .55), s: .35, s1: rand(.8, 1.4), sp: S.wisp, vr: rand(9, 15), c: [.92, 1, .95], a: .38 }); if (Math.random() < .5) this.nor.emit({ x: x + rand(-.3, .3), y: y + rand(-.3, .3), z: 0, vx: rand(-1, 1), vy: rand(0, 1), life: .5, s: .2, s1: .7, sp: S.smoke, vr: 4, c: [.72, .72, .66], a: .13 }); }
  arc(a, b, hex, life, amp = .1, w = .018) { const B = new Bolt(this.scene, hex, w); B.set(a, b, amp); let last = 0; this.temps.push({ t: 0, life, up: (t, k) => { if (t - last > .035) { last = t; B.set(a, b, amp); } B.core.material.opacity = 1 - k * k; }, end: () => B.dispose() }); }

  // ---- entidades da simulação
  spawn(e) { if (this.live.has(e.id)) this.gone(this.live.get(e.id).e);
    const E = ELEM[e.elem], v = { e, m: null, acc: 0 }; const mesh = (g, m, s = 1) => { const q = new THREE.Mesh(g, m); q.scale.setScalar(s); q.castShadow = m === this.rockMat || m === this.iceMat; return q; };
    const G = v.m = new THREE.Group(); G.position.set(e.x, e.y, 0);
    if (e.k === 'proj') {
      const r = e.rad;
      switch (e.kind) {
        case 'fire': v.em = [energyMat(E, { sc: [3, 3], sp: [1, 2], th: .25 })]; G.add(mesh(geo.sph, v.em[0], r * .85), mesh(geo.sph, new THREE.MeshBasicMaterial({ color: 0xffd890 }), r * .42)); break;
        case 'ice': G.add(mesh(geo.shard, this.iceMat, r * .85)); break; case 'rock': G.add(mesh(geo.rock[0], this.rockMat, r)); v.spin = 6; break;
        case 'shadow': v.em = [energyMat(E, { rim: 1, pw: 1.4, sc: [5, 4], sp: [.6, .8], th: .1 })]; G.add(mesh(geo.sph, new THREE.MeshBasicMaterial({ color: 0x030005 }), r * .8), mesh(geo.sph, v.em[0], r * 1.08)); break;
        case 'water': { const w = waterMat(); w.opacity = .42; w.color.set(0x2a98a4); G.add(mesh(geo.sph, w, r * .82)); v.wob = 1; break; } case 'chi': v.em = [energyMat(E, { sc: [4, 4], sp: [1.5, .5], th: .15 })]; G.add(mesh(geo.sph, v.em[0], r), mesh(geo.sph, new THREE.MeshBasicMaterial({ color: 0xfff3cf }), r * .5)); break;
        case 'tornado': v.em = [energyMat(E, { sc: [5, 3], sp: [2.6, -1.4], th: .42, pw: .5, caps: 1, dark: 1 })]; { const c = mesh(geo.cone, v.em[0]); c.scale.set(.5, 1.9, .5); c.position.y = -e.y; G.add(c); } break;
      }
    } else if (e.k === 'beam') { v.em = [energyMat(E, { sc: [5, 2.2], sp: [.4, -5], th: .18, pw: 2.2, beam: e.kind === 'fire' ? .22 : .42 }), energyMat({ a: [1, 1, 1], b: E.a }, { sc: [3, 1.4], sp: [.2, -7], th: .05, pw: 2, beam: e.kind === 'fire' ? .35 : .6 })]; v.tubes = v.em.map((m, i) => { const t = mesh(geo.tube, m); t.rotation.z = Math.PI / 2; G.add(t); t.k = i ? .5 : 1; return t; }); }
    else if (e.k === 'wave') { v.em = [0, 1].map(i => waveMat(i, e.dir)); v.em.forEach((m, i) => { const q = mesh(geo.quad, m); q.scale.set(5.2, 3.3, 1); q.position.set(-e.dir * (1.15 + i * .25), 1.62, i ? .55 : -.45); q.renderOrder = i ? 5 : 1; G.add(q); }); }
    else if (e.k === 'hurricane') { v.em = [energyMat(E, { sc: [6, 3], sp: [3, -1.6], th: .40, pw: .4, caps: 1, dark: 1 }), energyMat(E, { sc: [4, 2], sp: [2, -1], th: .45, pw: .4, caps: 1, dark: 1 })]; v.em.forEach((m, i) => { const c = mesh(geo.cone, m); const s = i ? 1.0 : 1.45; c.scale.set(s, 3.6, s); G.add(c); }); }
    else if (e.k === 'fx') { v.em = [energyMat(E, { rim: 1, pw: 2.6, sc: [8, 6], sp: [.2, .4], th: .25, beam: .55 })]; const c = mesh(geo.sph, v.em[0]); c.scale.set(.3, .95, .8); c.position.set(e.dir * .55, 1.05, 0); G.add(c); G.position.y = 0; }
    this.scene.add(G); this.live.set(e.id, v);
    if (e.k === 'bolt') v.b = [new Bolt(this.scene, 0xffe680, .045), new Bolt(this.scene, 0xffc830, .02)];
    if (e.k === 'quake') this.decal(e.x, 'crack', 1.6, 2.4);
  }
  erupt(e) {
    const E = ELEM[e.elem], x = e.x, n = e.w, grow = (make, cnt, life) => { const G = new THREE.Group(); G.position.set(x, 0, 0); const L = []; for (let i = 0; i < cnt; i++) { const m = make(i); m.d = rand(.05); G.add(m); L.push(m); m.s0 = m.scale.clone(); m.castShadow = true; } this.scene.add(G); this.temps.push({ t: 0, life, up: (t, k) => { for (const m of L) { const a = clamp((t - m.d) / .09, .001, 1), b = k > .72 ? 1 - (k - .72) / .28 : 1; m.scale.set(m.s0.x * Math.sqrt(a), m.s0.y * a * (b * .95 + .05), m.s0.z * Math.sqrt(a)); m.position.y = -(1 - b) * .3; } }, end: () => G.removeFromParent() }); };
    switch (e.kind) {
      case 'firepillar': this.light(x, 1, 0xff7a20, 26, 3); this.decal(x, 'scorch', 1.7, 3); this.decal(x, 'crack', 1.1, 2); this.temps.push({ t: 0, life: .5, up: () => { this.fire(x, .1, 5, .55, 5.6, n * .45); this.fire(x, .8, 3, .5, 4, n * .3); this.embers(x, .3, 2, 3); }, end: () => this.smoke(x, .8, 7, { s: .7 }) }); break;
      case 'icespikes': { const b = e.big ? 1.7 : 1; this.light(x, .8, 0x80d0ff, 14, 3); grow(i => { const m = new THREE.Mesh(geo.ice[i % 2], this.iceMat), c = i === 0, h = c ? 1.25 * b : rand(.45, .95) * b; m.scale.set(.34 * (c ? 1.2 : rand(.6, 1)) * b, h, .34 * b * (c ? 1.1 : .8)); m.position.set(c ? 0 : rand(-n, n) * .9, 0, c ? 0 : rand(-.35, .35)); m.rotation.set(rand(-.3, .3), rand(6), c ? 0 : -m.position.x * 1.1); return m; }, e.big ? 13 : 8, e.big ? .95 : .7); this.shards(x, .5, 14 * b, 3.4); this.smoke(x, .3, 6, { s: .6, c: [.85, .95, 1], a: .3, up: .4 }); break; }
      case 'rockpillar': this.light(x, .6, 0xffd9b0, 3, 3); this.decal(x, 'crack', 1.9, 3); grow(i => { const m = new THREE.Mesh(geo.pillar[i % 3], this.rockMat); const c = i === 0; m.scale.set(c ? .36 : rand(.15, .26), c ? .92 : rand(.3, .6), c ? .36 : rand(.15, .26)); m.position.set(c ? 0 : rand(-n, n) * .8, 0, c ? 0 : rand(-.4, .35)); m.rotation.set(rand(-.2, .2), rand(6), -m.position.x * .9 + rand(-.1, .1)); return m; }, 7, .85); this.chips(x, .4, 16, undefined, 4); this.smoke(x, .3, 8, { s: .7, c: [.42, .36, .29] }); break;
      case 'geyser': this.light(x, 1, 0x40e8e0, 9, 3); this.temps.push({ t: 0, life: .45, up: () => { this.water(x, .1, 9, { vy: 6.4, v: 1.8 }); this.water(x, 1.2, 4, { vy: 3, v: 2.4 }); }, end() { } }); break;
      case 'shock': case 'updraft': break;
      case 'claws': this.light(x, .6, 0x9030ff, 12, 2.5); { const G = new THREE.Group(); G.position.set(x, 0, 0); const L = []; for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(geo.claw, this.clawMat); m.rotation.y = i / 7 * 6.28; m.position.set(Math.cos(i / 7 * 6.28) * -.42, 0, Math.sin(i / 7 * 6.28) * .34); m.castShadow = true; G.add(m); L.push(m); } this.scene.add(G); this.temps.push({ t: 0, life: 1, up: (t, k) => { L.forEach((m, i) => { const a = Math.min(1, t / .13) * (k > .75 ? (1 - k) * 4 : 1); m.scale.set(1.1, Math.max(.01, a * (1 + .12 * Math.sin(t * 9 + i))), 1.1); }); if (Math.random() < .5) this.shadow(x + rand(-.4, .4), rand(1), 1); }, end: () => G.removeFromParent() }); } break;
    }
    if (e.kind === 'shock') { this.light(x, 1, 0xffe060, 20, 3); this.ring(x, 1, [2, 1.7, .7], 3, .35); this.sparks(x, 1, 26, [2, 1.7, .7], 8, 4); }
    if (e.kind === 'updraft') { this.wind(x, .6, 12); this.dust(x, 10); }
    if (e.kind === 'strike') { this.light(x, 1.4, 0xfff0a0, 34, 5); this.decal(x, 'scorch', 1.1, 2); for (let i = 0; i < 3; i++) this.arc(V(x + rand(-.5, .5), 5.4, -.3), V(x + rand(-.1, .1), .02, 0), 0xffe680, .24, .24, i ? .02 : .06); this.sparks(x, .1, 14, [2, 1.8, .9], 6); this.flash = .5; }
  }
  burst(e) { const E = ELEM[e.elem], y = Math.max(.12, e.y); this.light(e.x, y, E.hex, 12, 5); this.splash(e.elem, e.x, y, e.kind === 'rock' ? 2 : 1); if (e.kind === 'rock' && y < .4) this.decal(e.x, 'crack', 1, 2); }
  gone(e) { const v = this.live.get(e.id); if (!v) return; this.live.delete(e.id); v.m.removeFromParent(); v.m.traverse(o => { if (o.material && ![this.rockMat, this.iceMat, this.clawMat].includes(o.material)) o.material.dispose(); }); if (v.b) v.b.forEach(b => b.dispose()); }
  clear() { for (const v of [...this.live.values()]) this.gone(v.e); for (const t of this.temps) t.end(); this.temps.length = 0; this.add.list.length = this.nor.list.length = 0; this.lights.forEach(l => { l.k = 0; }); }

  update(dt, hands, h) { // hands(i): ponto entre as mãos do lutador
    this.T += dt; this.add.mat.uniforms.h.value = this.nor.mat.uniforms.h.value = h / 2; this.flash = Math.max(0, this.flash - dt * 4);
    if (dt > 0) for (const v of this.live.values()) {
      const e = v.e, G = v.m, x = e.x, y = e.y; G.position.x = x; v.acc += dt; const tick = v.acc > .022; if (tick) v.acc = 0; if (v.em) v.em.forEach(m => { m.uniforms.T.value = this.T; });
      if (e.k === 'proj') {
        G.position.y = y; if (v.spin) { G.rotation.z -= e.dir * v.spin * dt; G.rotation.x += 2 * dt; } else if (e.kind === 'ice') { G.rotation.x += 9 * dt; G.rotation.z = Math.atan2(e.vy, e.vx); } if (v.wob) { const s = 1 + .13 * Math.sin(this.T * 26); G.scale.set(1.35 * s, 1 / s, 1); }
        if (tick) switch (e.kind) { case 'fire': this.fire(x, y, 4, .42, .5, .09, -e.vx * .16); this.embers(x, y, 1, 1.4); break; case 'ice': this.nor.emit({ x, y, z: 0, vx: rand(-.3, .3), vy: rand(-.2, .3), life: .5, s: .14, s1: .4, sp: S.smoke, c: [.85, .95, 1], a: .3 }); this.add.emit({ x, y, z: .05, life: .3, s: rand(.03, .07), vx: rand(-.6, .6), vy: rand(-.6, .6), sp: S.snow, c: [.8, 1.2, 1.5] }); break; case 'rock': this.chips(x, y, 1, undefined, .8); this.smoke(x, y, 1, { s: .25, c: [.42, .36, .3], a: .2 }); break; case 'shadow': this.shadow(x - e.dir * .1, y, 2); break; case 'water': this.water(x - e.dir * .1, y, 7, { v: 1.3, vx: e.dir * 3 }); this.nor.emit({ x: x - e.dir * .15, y, z: 0, vx: e.dir * 2, life: .3, s: .4, s1: .7, sp: S.smoke, vr: 5, c: [.62, .88, .92], a: .4 }); break; case 'chi': this.add.emit({ x: x + rand(-.1, .1), y: y + rand(-.15, .15), z: 0, vx: -e.dir, life: .35, s: .5, s1: .1, sp: S.glow, c: [1.2, .85, .3], a: .5 }); this.add.emit({ x, y, z: .02, life: .08, s: .95, sp: S.flare, c: [1, .62, .2], a: .5 }); break; case 'tornado': { const o = V(x, 0, 0); this.nor.emit({ x, y: .02, vy: rand(1.2, 2.6), life: .7, s: .14, s1: .42, sp: S.smoke, c: [.72, .74, .66], a: .3, orb: { o: G.position, a: rand(6.28), w: 11, r: .35, cone: .55 } }); this.wind(x, rand(.4, 1.6), 1); if (Math.random() < .4) this.dust(x, 1); break; } }
        const L = this.lights[e.own]; if (e.kind !== 'rock' && e.kind !== 'tornado') { L.l.color.set(ELEM[e.elem].hex); L.l.position.set(x, y, .7); L.k = Math.max(L.k, e.kind === 'shadow' ? 2 : 3.5); L.d = 9; }
      } else if (e.k === 'beam') {
        const p = hands(e.own), len = Math.min(9, .4 + e.t * .5), f = Math.min(1, e.t / 5) * Math.min(1, (e.life - e.t) / 6), r = .30 * f * (1 + .1 * Math.sin(this.T * 50)); G.position.set(p.x + e.dir * len / 2, p.y, p.z); v.tubes.forEach(t => { t.scale.set(r * t.k, len, r * t.k); t.rotation.z = -e.dir * Math.PI / 2; });
        if (tick) { const ex = p.x + e.dir * rand(len); if (e.kind === 'fire') { for (let i = 0; i < 13; i++) { const u = rand(.08, len * .8); this.fire(p.x + e.dir * u, p.y + u * .02, 1, .26 + Math.min(.42, u * .11), .5, .05 + u * .035, e.dir * 8); }; this.embers(ex, p.y, 2, 2); } else { this.glowBurst(ex, p.y + rand(-.2, .2), 2, ELEM.chi); } this.add.emit({ x: p.x + e.dir * .1, y: p.y, z: .1, s: .8 * f, life: .06, sp: S.flare, c: ELEM[e.elem].a, a: .8 }); this.light(p.x + e.dir * 1.5, p.y, ELEM[e.elem].hex, 20, 6); }
      } else if (e.k === 'bolt') { const p = hands(e.own), L = e.end || e.len, q = V(p.x + e.dir * Math.max(.4, L - .5), 1.2 + rand(-.05, .05), 0), k = 1 - e.t / e.life; if (tick) { v.b.forEach((b, i) => b.set(p, i ? q.clone().add(V(rand(-.1, .1), rand(-.3, .3), 0)) : q, .13 + i * .07)); this.sparks(q.x, q.y, 3, [2, 1.8, .9], 5); this.light(q.x, q.y, 0xffe680, 16 * k, 8); } v.b.forEach(b => { b.core.material.opacity = k; }); G.position.y = 0; }
      else if (e.k === 'quake') { G.position.y = 0; if (tick) { this.chips(x, .05, 3, undefined, 2.4); this.dust(x, 3, undefined, 1.4); if (e.t % 8 < 2) this.decal(x, 'crack', rand(.7, 1.1), 1.8); } }
      else if (e.k === 'wave') { G.position.y = 0; v.em.forEach(m => { m.uniforms.A.value = Math.min(1, e.t / 14) * Math.min(1, (e.life - e.t) / 14); }); if (tick) { for (let i = 0; i < 3; i++) this.water(x + e.dir * rand(.2, 1), rand(1.4, 2.4), 4, { vx: e.dir * 5, v: 2 }); this.water(x, .15, 6, { vx: e.dir * 3, v: 2.4, w: 3 }); this.light(x, 1.4, 0x40d8e0, 8, 5); } }
      else if (e.k === 'blizzard') { if (tick) for (let i = 0; i < this.n(9); i++) this.nor.emit({ x: rand(-6, 6), y: rand(.2, 3.6), z: rand(-1, 1.4), vx: e.dir * rand(5, 9), vy: rand(-1.4, .2), life: rand(.4, .9), s: rand(.03, .09), sp: S.snow, c: [.95, .99, 1], a: .85, fade: .3 }); if (tick) { this.nor.emit({ x: rand(-5, 5), y: rand(.2, 2), z: rand(-.8, .4), vx: e.dir * 5, life: .8, s: 1.2, s1: 2, sp: S.smoke, c: [.86, .94, 1], a: .16, fi: .3 }); } }
      else if (e.k === 'hurricane') { G.position.y = 0; const f = Math.min(1, e.t / 10) * Math.min(1, (e.life - e.t) / 10); v.em.forEach(m => { m.uniforms.A.value = f * .42; }); if (tick) { for (let i = 0; i < 7; i++) this.nor.emit({ y: rand(.05, .6), vy: rand(1.5, 4.5), life: rand(.6, 1), s: i > 3 ? .07 : .45, s1: i > 3 ? .07 : 1.1, sp: i > 3 ? S.chip : S.smoke, vr: 6, c: i > 3 ? [.4, .34, .26] : [.60, .58, .52], a: i > 3 ? .9 : .30, orb: { o: G.position, a: rand(6.28), w: rand(9, 14), r: rand(.7, 1.2), cone: .42 } }); this.wind(x + rand(-.8, .8), rand(.3, 2.6), 2); } }
      else if (e.k === 'zone') { if (e.t < e.delay && tick) { if (e.kind === 'claws') this.shadow(x + rand(-.4, .4), .08, 2); if (e.kind === 'strike') this.sparks(x, .1, 3, [2, 1.7, .7], 2); } if (e.kind === 'shock' && e.t < 22 && tick) { for (let i = 0; i < 3; i++) { const a = rand(6.28), b = a + rand(.5, 1.4), r = 1.15; this.arc(V(x + Math.cos(a) * r, 1.05 + Math.sin(a) * r * .95, rand(-.2, .4)), V(x + Math.cos(b) * r, 1.05 + Math.sin(b) * r * .95, rand(-.2, .4)), 0xffe680, .09, .1, .022); } this.light(x, 1, 0xffe060, 14, 9); } if (e.kind === 'updraft' && tick) { for (let i = 0; i < 3; i++) this.nor.emit({ y: .05, vy: rand(3, 6), life: rand(.35, .6), s: .3, s1: .7, sp: S.wisp, vr: 9, c: [.85, 1, .92], a: .42, orb: { o: G.position, a: rand(6.28), w: 12, r: rand(.4, .8), cone: .3 } }); this.dust(x, 1); } }
      else if (e.k === 'fx' && tick) this.add.emit({ x: x + e.dir * .7, y: rand(.4, 1.7), z: rand(-.4, .4), vy: .4, life: .4, s: .06, sp: S.glow, c: [1.6, 1.2, .5] });
    }
    for (let i = this.temps.length - 1; i >= 0; i--) { const t = this.temps[i]; t.t += dt; if (t.t >= t.life) { t.end(); this.temps.splice(i, 1); } else if (dt > 0) t.up(t.t, t.t / t.life); }
    for (const L of this.lights) { L.k *= Math.exp(-L.d * dt); if (L.k < .02) L.k = 0; L.l.intensity = L.k; }
    this.add.update(dt); this.nor.update(dt);
  }
}

// Rastro do punho/pé durante o golpe
export class Trail {
  constructor(scene, hex) { this.n = 14; this.pts = []; const g = new THREE.BufferGeometry(); this.pos = new Float32Array(this.n * 6); this.al = new Float32Array(this.n * 2); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('al', new THREE.BufferAttribute(this.al, 1)); g.setAttribute('sd', new THREE.BufferAttribute(new Float32Array(this.n * 2).map((_, i) => i % 2 ? 1 : -1), 1)); const id = []; for (let i = 0; i < this.n - 1; i++) { const a = i * 2; id.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(id); this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(hex) }, A: { value: 0 } }, vertexShader: 'attribute float al,sd; varying float v,e; void main(){v=al;e=sd;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c; uniform float A; varying float v,e; void main(){gl_FragColor=vec4(c,v*v*A*(1.-e*e));}' }); this.m = new THREE.Mesh(g, this.mat); this.m.frustumCulled = false; this.m.renderOrder = 6; scene.add(this.m); }
  push(p, on, w, a, hex) { this.mat.uniforms.c.value.set(hex); if (on && !this.was) this.pts.length = 0; this.was = on; if (on) { this.pts.unshift(p.clone()); this.a = a; } else { this.pts.pop(); this.a = (this.a || 0) * .8; } if (this.pts.length > this.n) this.pts.length = this.n; const P = this.pts; this.m.visible = P.length > 2 && this.a > .01; if (!this.m.visible) return; this.mat.uniforms.A.value = this.a; for (let i = 0; i < this.n; i++) { const k = Math.min(i, P.length - 1), q = P[k], r = P[Math.min(k + 1, P.length - 1)], s = P[Math.max(0, k - 1)], dx = s.x - r.x, dy = s.y - r.y, l = Math.hypot(dx, dy) || 1, t = 1 - i / (this.n - 1), ww = w * t; this.pos.set([q.x - dy / l * ww, q.y + dx / l * ww, q.z, q.x + dy / l * ww, q.y - dx / l * ww, q.z], i * 6); this.al[i * 2] = this.al[i * 2 + 1] = i >= P.length ? 0 : t * Math.min(1, i / 2); } const g = this.m.geometry; g.attributes.position.needsUpdate = g.attributes.al.needsUpdate = true; }
  clear() { this.pts.length = 0; this.m.visible = false; }
}
