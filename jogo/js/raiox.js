// Esqueleto usado no raio-X: ossos modelados por código e presos aos mesmos ossos da animação.
import * as THREE from '../lib/three.module.min.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function osso(a, b, r, n1 = 1.9, n2 = 1.9) { // osso longo: haste com as pontas alargadas
  const L = a.distanceTo(b), P = [[0, 0], [.55 * n1, .012], [n1, .045], [n1 * .8, .10], [1.05, .20], [.86, .5], [1.05, .80], [n2 * .8, .90], [n2, .955], [.55 * n2, .988], [0, 1]].map(([x, y]) => new THREE.Vector2(x * r, y * L)); const g = new THREE.LatheGeometry(P, 10);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())); g.translate(a.x, a.y, a.z); return g;
}
const bola = (c, x, y, z) => { const g = new THREE.SphereGeometry(1, 14, 10); g.scale(x, y, z); g.translate(c.x, c.y, c.z); return g; };
export class RaioX {
  constructor(model) {
    const B = model.byName, R = n => B[n].rest, k = R('upperleg01.L').y / 1.0; this.mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 }, q: { value: 0 }, c: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 n,v; varying vec3 w; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); w=(modelMatrix*vec4(position,1.)).xyz; n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
      fragmentShader: 'uniform float a,q; uniform vec3 c; varying vec3 n,v,w; void main(){ float f=1.-abs(dot(normalize(n),v)); float d=exp(-pow(length(w-c)*4.6,2.)); vec3 k=mix(vec3(.55,.85,1.15),vec3(2.6,.35,.12),clamp(d*q*1.5,0.,1.)); gl_FragColor=vec4(k*(.07+.95*pow(f,1.6)),a); }' });
    this.m = []; const prende = (n, g) => { const m = new THREE.Mesh(g, this.mat), r = R(n); g.translate(-r.x, -r.y, -r.z); m.renderOrder = 20; m.frustumCulled = false; m.visible = false; B[n].add(m); this.m.push(m); };
    for (const s of ['L', 'R']) {
      const j = n => R(n + '.' + s), sg = s === 'L' ? 1 : -1, el = j('lowerarm01'), pu = j('wrist'), of = V(0, .012 * k, .012 * k);
      prende('upperarm01.' + s, osso(j('upperarm01'), j('upperarm02'), .017 * k, 2.1, 1)); prende('upperarm02.' + s, osso(j('upperarm02'), el, .017 * k, 1, 1.8)); prende('lowerarm01.' + s, osso(el, j('lowerarm02'), .012 * k, 1.7, 1)); prende('lowerarm02.' + s, osso(j('lowerarm02'), pu, .012 * k, 1, 1.6)); prende('lowerarm01.' + s, osso(el.clone().add(of), j('lowerarm02').clone().add(of), .009 * k, 1.8, 1));
      prende('upperleg01.' + s, osso(j('upperleg01'), j('upperleg02'), .023 * k, 1.9, 1)); prende('upperleg02.' + s, osso(j('upperleg02'), j('lowerleg01'), .023 * k, 1, 1.9)); prende('lowerleg01.' + s, osso(j('lowerleg01'), j('foot'), .019 * k, 2, 1.5)); { const o = V(sg * .035 * k, -.02 * k, -.02 * k); prende('lowerleg01.' + s, osso(j('lowerleg01').clone().add(o), j('foot').clone().add(o), .009 * k)); }
      prende('foot.' + s, osso(j('foot'), j('toe'), .017 * k)); prende('clavicle.' + s, osso(j('clavicle'), j('upperarm01'), .010 * k));
      for (let f = 1; f < 6; f++) { const a = j(`finger${f}-1`), b = j(`finger${f}-2`), c = j(`finger${f}-3`); prende('wrist.' + s, osso(pu, a, .006 * k)); prende(`finger${f}-1.${s}`, osso(a, b, .006 * k)); prende(`finger${f}-2.${s}`, osso(b, c, .005 * k)); }
      prende('root', bola(V(sg * .075 * k, R('root').y + .035 * k, -.02 * k), .066 * k, .075 * k, .022 * k));
    }
    const col = ['root', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'head']; for (let i = 0; i < col.length - 1; i++) { const a = R(col[i]).clone(), b = R(col[i + 1]).clone(); a.z -= .045 * k * (i < 5 ? 1 : .6); b.z -= .045 * k * (i < 4 ? 1 : .6); const n = Math.max(2, Math.round(a.distanceTo(b) / (.034 * k))); for (let q = 0; q < n; q++) prende(col[i], bola(a.clone().lerp(b, (q + .5) / n), .021 * k, .011 * k, .019 * k)); }
    const s1 = R('spine01'), s2 = R('spine02'), y0 = s2.y - .005 * k, y1 = R('clavicle.L').y - .02 * k; for (let i = 0; i < 9; i++) { const u = i / 8, y = y0 + (y1 - y0) * u, w = (.125 - .05 * u * u + (i ? 0 : -.015)) * k, d = (.098 - .03 * u * u) * k, z0 = s1.z + .035 * k; for (const sg of [1, -1]) { const pt = []; for (let q = 0; q <= 12; q++) { const a = -Math.PI / 2 + q / 12 * Math.PI * (i < 2 ? .72 : .93); pt.push(V(sg * Math.cos(a) * w, y - (Math.sin(a) + 1) * .024 * k, z0 + Math.sin(a) * d)); } prende(i < 4 ? 'spine02' : 'spine01', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt), 14, .0062 * k, 6)); } }
    prende('spine01', bola(V(0, (y0 + y1) / 2 + .02 * k, s1.z + .125 * k), .015 * k, .085 * k, .007 * k));
    const h = R('head'), t = model.meta.tips, ey = t.eye ? V(...t.eye) : V(.03, h.y + .04, h.z + .085), top = t.head[1], H = top - h.y, cy = h.y + H * .52, cz = ey.z - .085 * k; prende('head', bola(V(0, cy + .012, cz), .071 * k, H * .50, .088 * k)); prende('head', bola(V(0, ey.y - .045 * k, ey.z - .028 * k), .045 * k, .042 * k, .032 * k));
    for (const sg of [1, -1]) { prende('head', new THREE.TorusGeometry(.0185 * k, .0062 * k, 7, 16).translate(sg * Math.abs(ey.x), ey.y, ey.z - .002)); prende('head', osso(V(sg * .052 * k, ey.y - .045 * k, ey.z - .075 * k), V(sg * .012 * k, ey.y - .10 * k, ey.z - .012 * k), .009 * k, 1.4, 1.3)); }
    for (let i = -4; i <= 4; i++) for (const q of [0, 1]) prende('head', bola(V(i * .0072 * k, ey.y - (.064 + q * .013) * k, ey.z + (.004 - i * i * .0011) * k), .0033 * k, .0058 * k, .003 * k));
  }
  mostra(a, x, y, z, q) { const on = a > .01; if (on !== this.on) { this.on = on; for (const m of this.m) m.visible = on; } this.mat.uniforms.a.value = a; this.mat.uniforms.q.value = q; this.mat.uniforms.c.value.set(x, y, z); }
  dispose() { for (const m of this.m) { m.removeFromParent(); m.geometry.dispose(); } this.mat.dispose(); }
}
