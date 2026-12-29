// Carrega um lutador (malha com esqueleto, texturas e expressões) a partir dos arquivos gerados em assets/chars.
import * as THREE from '../lib/three.module.min.js';

const texLoader = new THREE.TextureLoader();
const cache = new Map();

export function loadTex(url, srgb = true, repeat = false) {
  if (!cache.has(url)) {
    cache.set(url, texLoader.loadAsync(url).then(t => {
      t.flipY = false;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = 8;
      if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    }).catch(e => { cache.delete(url); throw e; }));
  }
  return cache.get(url);
}

const dataCache = new Map();
export function loadData(id) {
  if (!dataCache.has(id)) {
    dataCache.set(id, (async () => {
      const r = await fetch(`assets/chars/${id}.txt`);
      if (!r.ok) throw new Error(`Falha ao carregar ${id} (${r.status})`);
      const b64 = atob((await r.text()).trim()), by = new Uint8Array(b64.length); for (let i = 0; i < b64.length; i++) by[i] = b64.charCodeAt(i); // malha em base64: abre também em links públicos
      const buf = by.buffer;
      const n = new DataView(buf).getUint32(0, true);
      const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
      const base = 4 + n;
      const geos = meta.prims.map(p => decode(buf, base, p));
      const maps = {};
      await Promise.all(Object.entries(meta.mats).map(async ([k, m]) => {
        const s = maps[k] = {};
        const get = (f, srgb) => f ? loadTex('assets/chars/' + f, srgb) : null;
        [s.map, s.nrm, s.glow, s.orm] = await Promise.all([get(m.map, true), get(m.nrm, false), get(m.glow, false), get(m.orm, false)]);
      }));
      return { meta, geos, maps, sombra: corpoSombra(meta, geos) };
    })().catch(e => { dataCache.delete(id); throw e; }));
  }
  return dataCache.get(id);
}

// Libera memória dos lutadores que saíram de cena.
export function evict(keep) {
  for (const [id, pr] of dataCache) if (!keep.includes(id)) {
    dataCache.delete(id);
    pr.then(d => { d.geos.forEach(g => g.dispose()); d.sombra.dispose(); for (const m of Object.values(d.maps)) for (const t of Object.values(m)) if (t) t.dispose(); }).catch(() => { });
    for (const u of [...cache.keys()]) if (u.startsWith(`assets/chars/${id}_`)) cache.delete(u);
  }
}

function decode(buf, base, p) {
  const g = new THREE.BufferGeometry();
  const q = new Uint16Array(buf, base + p.op, p.n * 3), pos = new Float32Array(p.n * 3);
  for (let i = 0; i < p.n * 3; i++) pos[i] = p.lo[i % 3] + q[i] / 65535 * (p.hi[i % 3] - p.lo[i % 3]);
  const u = new Uint16Array(buf, base + p.ou, p.n * 2), uv = new Float32Array(p.n * 2);
  for (let i = 0; i < p.n * 2; i++) uv[i] = p.ul[i % 2] + u[i] / 65535 * (p.uh[i % 2] - p.ul[i % 2]);
  const n8 = new Int8Array(buf, base + p.on, p.n * 3), nor = new Float32Array(p.n * 3);
  for (let i = 0; i < n8.length; i++) nor[i] = n8[i] / 127;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, base + p.oj, p.n * 4), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, base + p.ow, p.n * 4), 4, true));
  // três detalhes na mesma lista de índices: completo (de perto), luta e mínimo (reflexo e sombra)
  const L = [[p.oi, p.i], p.l1, p.l2].filter(Boolean), ix = new Uint16Array(L.reduce((a, l) => a + l[1], 0)); let o = 0;
  const fx = g.userData.faixas = L.map(([q, n]) => { ix.set(new Uint16Array(buf, base + q, n), o); o += n; return [o - n, n]; });
  if (!p.l1) { const f = k => [0, Math.floor(p.i * k / 3) * 3]; fx.push(f(.45), [0, 0]); g.userData.raro = f(.28); } // fios: a ordem é sorteada, então basta usar o começo da lista
  g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setDrawRange(...fx[0]);
  if (p.om) {
    g.morphAttributes.position = p.om.map(o => {
      const m = new Int16Array(buf, base + o, p.n * 3), f = new Float32Array(p.n * 3);
      for (let i = 0; i < f.length; i++) f[i] = m[i] / 5000;
      return new THREE.BufferAttribute(f, 3);
    });
    g.morphTargetsRelative = true;
  }
  return g;
}

// Sombra: um único corpo simplificado por lutador, no lugar de uma dúzia de peças completas.
const FORA = ['eye', 'lash', 'brow', 'teeth', 'fur0', 'fur1', 'fios', 'barba'];
function corpoSombra(meta, geos) {
  let n = 0, t = 0; const L = []; meta.prims.forEach((p, i) => { if (FORA.includes(p.mat)) return; const g = geos[i], f = g.userData.faixas[2]; if (!f || !f[1]) return; const novo = new Map(), id = []; for (let k = 0; k < f[1]; k++) { const v = g.index.array[f[0] + k]; let q = novo.get(v); if (q === undefined) novo.set(v, q = n++); id.push(q); } t += id.length; L.push([g, novo, id]); });
  const pos = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), ix = new Uint16Array(t); let o = 0;
  for (const [g, novo, id] of L) { const A = g.attributes; for (const [v, q] of novo) { for (let k = 0; k < 3; k++) pos[q * 3 + k] = A.position.array[v * 3 + k]; for (let k = 0; k < 4; k++) { si[q * 4 + k] = A.skinIndex.array[v * 4 + k]; sw[q * 4 + k] = A.skinWeight.array[v * 4 + k]; } } ix.set(id, o); o += id.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setDrawRange(0, 0); g.userData.t = t; return g;
}

// Poros: relevo fino que se repete (RG = inclinação, A = profundidade), gerado uma única vez.
let poros = null;
function poreTex() {
  if (poros) return poros;
  const N = 256, h = new Float32Array(N * N); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 760; k++) { // cavidades de tamanhos diferentes
    const x = r() * N, y = r() * N, R = 1.6 + r() * 2.6, d = .5 + r() * .5, e = .7 + r() * .6;
    for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const q = Math.exp(-(i * i * e + j * j / e) / (R * R)); h[((y + j + N) % N | 0) * N + ((x + i + N) % N | 0)] -= q * d; }
  }
  for (let k = 0; k < 260; k++) { // sulcos finos entre os poros
    let x = r() * N, y = r() * N, a = r() * 6.28; for (let i = 0; i < 26; i++) { x = (x + Math.cos(a) + N) % N; y = (y + Math.sin(a) + N) % N; a += (r() - .5) * .5; h[(y | 0) * N + (x | 0)] -= .28; }
  }
  const d = new Uint8Array(N * N * 4), at = (x, y) => h[((y + N) % N) * N + (x + N) % N];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4, c = v => Math.max(0, Math.min(255, v)); d[o] = c(128 - (at(x + 1, y) - at(x - 1, y)) * 95); d[o + 1] = c(128 + (at(x, y + 1) - at(x, y - 1)) * 95); d[o + 2] = 255; d[o + 3] = c(255 + at(x, y) * 190); }
  poros = new THREE.DataTexture(d, N, N); poros.wrapS = poros.wrapT = THREE.RepeatWrapping; poros.magFilter = THREE.LinearFilter; poros.minFilter = THREE.LinearMipmapLinearFilter; poros.generateMipmaps = true; poros.anisotropy = 4; poros.needsUpdate = true; return poros;
}
// Pele: difusão de luz sob a superfície (terminador avermelhado) + contorno de energia quando um poder está ativo.
// Cabelo: reflexo alongado que corre pelos fios (dois lobos, um branco e um da cor do cabelo), com fios de tons diferentes.
const FIO = `float fh( vec2 p ) { return fract( sin( dot( p, vec2( 41.3, 289.1 ) ) ) * 43758.5453 ); }
  float fn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( fh( i ), fh( i + vec2( 1, 0 ) ), f.x ), mix( fh( i + vec2( 0, 1 ) ), fh( i + vec2( 1, 1 ) ), f.x ), f.y ); }`;
const ZERO = new THREE.Vector3();
function patch(mat, fx, skin, sss = 1, hair = false, pano = false) {
  mat.onBeforeCompile = s => {
    s.uniforms.uFx = fx.color; s.uniforms.uFxA = fx.amount; s.uniforms.uSweat = fx.sweat; s.uniforms.uX = fx.x; s.uniforms.uDis = fx.dis; s.uniforms.uBorda = fx.borda; s.uniforms.uSome = fx.some; if (hair) { s.uniforms.uBal = { value: mat.userData.solto ? fx.bal.value : ZERO }; s.uniforms.uTopo = fx.topo; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;' + (hair ? ' { float bq = clamp( ( uTopo - position.y ) / .34, 0., 1. ); transformed += uBal * bq * bq; }' : '')).replace('varying vec3 vRest;', 'varying vec3 vRest;' + (hair ? ' uniform vec3 uBal; uniform float uTopo;' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uFx, uBorda; uniform float uFxA, uX, uDis, uSome; varying vec3 vRest; uniform float uSweat;
      float dh( vec3 p ) { return fract( sin( dot( p, vec3( 41.3, 289.1, 97.7 ) ) ) * 43758.5453 ); }
      float dn( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( mix( dh( i ), dh( i + vec3( 1, 0, 0 ) ), f.x ), mix( dh( i + vec3( 0, 1, 0 ) ), dh( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( dh( i + vec3( 0, 0, 1 ) ), dh( i + vec3( 1, 0, 1 ) ), f.x ), mix( dh( i + vec3( 0, 1, 1 ) ), dh( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `void main() { float disN = 1.; if ( uDis > 0. ) { disN = dn( vRest * 9. ) * .62 + dn( vRest * 31. ) * .38 - uDis * 1.12 + .06; if ( disN < 0. ) discard; }
      if ( uSome > 0. && uSome * 1.05 > .5 + .5 * sin( gl_FragCoord.x * 2.1 + sin( gl_FragCoord.y * .7 ) ) * sin( gl_FragCoord.y * 2.3 ) ) discard;`);
    if (skin) {
      s.uniforms.uPore = { value: poreTex() }; s.uniforms.uSss = { value: sss };
      s.fragmentShader = s.fragmentShader.replace('uniform float uSweat;', 'uniform float uSweat; uniform sampler2D uPore; uniform float uSss;');
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', `mapN.xy *= normalScale;
        mapN.xy += ( texture2D( uPore, vNormalMapUv * 26. ).xy * 2. - 1. ) * .42;`));
      s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>',
        THREE.ShaderChunk.lights_physical_pars_fragment.replace(
          'vec3 irradiance = dotNL * directLight.color;',
          `vec3 irradiance = dotNL * directLight.color;
          { float rawNL = dot( geometryNormal, directLight.direction );
            vec3 wr = mix( vec3( .10, .09, .08 ), vec3( .42, .16, .09 ), uSss );
            vec3 wrapNL = clamp( ( rawNL + wr ) / ( 1. + wr ), 0., 1. );
            reflectedLight.directDiffuse += max( wrapNL * wrapNL - dotNL * dotNL, 0. ) * .8 * directLight.color * BRDF_Lambert( material.diffuseColor ); }`));
      s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { vec4 po = texture2D( uPore, vMapUv * 26. ); float gz = dot( diffuseColor.rgb, vec3( .333 ) );
          roughnessFactor = clamp( mix( roughnessFactor, .30, uSweat * .75 ) + ( .72 - po.a ) * .38 - gz * .10, .16, 1. ); diffuseColor.rgb *= .90 + .12 * po.a; }`);
    }
    if (hair) {
      s.uniforms.uFio = { value: hair === true ? 1 : hair - 1 };
      s.fragmentShader = s.fragmentShader.replace('uniform float uSweat;', 'uniform float uSweat; uniform float uFio; ' + FIO)
        .replace('#include <map_fragment>', `#include <map_fragment>
        float fio = fn( vec2( vMapUv.x * 260., vMapUv.y * 5. ) ) * .6 + fn( vec2( vMapUv.x * 90., vMapUv.y * 2.5 ) ) * .4; fio = mix( .5, fio, step( .75, uFio ) ); diffuseColor.rgb *= .62 + .72 * fio;`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 dpx = dFdx( vViewPosition ), dpy = dFdy( vViewPosition ); vec2 sx = dFdx( vMapUv ), sy = dFdy( vMapUv ); vec3 T = dpy * sx.x - dpx * sy.x; T = normalize( T + vec3( 1e-6 ) ); T = normalize( T - normal * dot( T, normal ) ); vec3 V = normalize( vViewPosition ), luz = vec3( 0. );
          #if NUM_DIR_LIGHTS > 0
          for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) { vec3 L = directionalLights[ i ].direction, Hh = normalize( L + V ); float nl = smoothstep( -.25, .55, dot( normal, L ) ), a1 = dot( normalize( T + normal * ( fio * .34 - .28 ) ), Hh ), a2 = dot( normalize( T + normal * ( fio * .40 + .02 ) ), Hh );
            luz += directionalLights[ i ].color * nl * ( pow( sqrt( max( 0., 1. - a1 * a1 ) ), 130. ) * .055 * ( .3 + fio ) + diffuseColor.rgb * pow( sqrt( max( 0., 1. - a2 * a2 ) ), 26. ) * .42 * fio ); }
          #endif
          reflectedLight.directSpecular = reflectedLight.directSpecular * .12 + luz * step( .25, uFio ); reflectedLight.indirectSpecular *= .45; }`);
    }
    if (pano) { // tecido: trama fina e penugem na borda, em vez de plástico
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 w = vMapUv * 1300.; float tr = sin( w.x ) * sin( w.y ), px = max( length( dFdx( w ) ), length( dFdy( w ) ) ); diffuseColor.rgb *= 1. + .07 * tr * smoothstep( 2.6, .8, px ); }`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float bo = pow( 1. - saturate( dot( normal, normalize( vViewPosition ) ) ), 3. ); reflectedLight.indirectDiffuse += ( diffuseColor.rgb + .04 ) * bo * .55; }`);
    }
    if (mat.userData.gl) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= texture2D( emissiveMap, vEmissiveMapUv ).r;');
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      { float rim = pow( 1. - abs( dot( normalize( vViewPosition ), normal ) ), 2.2 );
        outgoingLight = mix( outgoingLight, outgoingLight * .55 + uFx * ( .10 + rim * 1.5 ), uFxA );
        if ( uSome > 0. ) outgoingLight = mix( outgoingLight, uFx * rim * 1.6, uSome );
        if ( uDis > 0. ) outgoingLight += uBorda * ( smoothstep( .10, .0, disN ) * 7. + smoothstep( .3, .0, disN ) * .5 );
        if ( uX > 0. ) outgoingLight = mix( outgoingLight, vec3( .10, .30, .55 ) * ( .05 + rim * 1.6 ), uX ); }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => (mat.userData.gl ? 'gl' : '') + (skin ? 'skinfx' : hair ? 'hairfx' : pano ? 'panofx' : 'clothfx');
  return mat;
}

export async function createModel(id, glowColor) {
  const { meta, geos, maps, sombra } = await loadData(id);
  const fx = { color: { value: new THREE.Color(glowColor) }, amount: { value: 0 }, sweat: { value: .15 }, x: { value: 0 }, dis: { value: 0 }, some: { value: 0 }, borda: { value: new THREE.Color(glowColor) }, bal: { value: new THREE.Vector3() }, topo: { value: meta.tips.head[1] - .06 } };
  const mats = {};
  for (const [k, m] of Object.entries(meta.mats)) {
    const t = maps[k];
    const mat = new THREE.MeshStandardMaterial({
      map: t.map, normalMap: t.nrm || null, roughness: m.rough, metalness: m.metal || 0,
      side: m.ds ? THREE.DoubleSide : THREE.FrontSide, alphaTest: m.cut || 0,
    });
    if (t.nrm) mat.normalScale.setScalar(k === 'skin' ? .8 : 1);
    if (k === 'hair' || k === 'fios' || k === 'barba') mat.alphaToCoverage = true;
    if (m.em) { mat.emissiveMap = t.map; mat.emissive = new THREE.Color(0xffffff); mat.emissiveIntensity = m.em; }
    if (m.blend) { mat.transparent = true; mat.depthWrite = false; mat.polygonOffset = true; mat.polygonOffsetFactor = -2; }
    if (m.col) mat.color.setRGB(...m.col);
    if (t.glow) { mat.emissiveMap = t.glow; mat.emissive = new THREE.Color(glowColor); mat.emissiveIntensity = m.bg || 0; }
    if (k === 'shoes') mat.color.setRGB(.34, .31, .30); // couro escuro
    if (m.metal) mat.envMapIntensity = 1.7;
    if (t.orm) { mat.roughnessMap = mat.metalnessMap = t.orm; mat.envMapIntensity = 1.5; if (m.gl) { mat.emissiveMap = t.orm; mat.emissive = new THREE.Color(glowColor); mat.emissiveIntensity = .38; } } // R = gravuras que acendem, G = aspereza, B = metal
    if (m.em2) { mat.emissive = new THREE.Color(glowColor); mat.emissiveIntensity = m.em2 * .5; }
    if (m.vidro) { mat.transparent = true; mat.opacity = .86; mat.envMapIntensity = 2.2; }
    if (k === 'cape' || k === 'horn') mat.side = THREE.FrontSide;
    if (m.gl) mat.userData.gl = 1; if (k === 'hair' || k === 'fios') mat.userData.solto = 1;
    mats[k] = patch(mat, fx, k === 'skin', m.sss ?? 1, (k === 'hair' || k === 'fios' || k === 'barba') && 1 + (m.fio ?? 1), k === 'cloth' || k === 'shell' || k === 'tab' || k === 'capuz');
  }
  const root = new THREE.Group(), bones = [], byName = {};
  for (const [name, parent, x, y, z] of meta.bones) {
    const b = new THREE.Bone(); b.name = name; b.rest = new THREE.Vector3(x, y, z);
    if (parent < 0) { b.position.set(x, y, z); root.add(b); }
    else { const p = bones[parent]; b.position.copy(b.rest).sub(p.rest); p.add(b); }
    bones.push(b); byName[name] = b;
  }
  const inv = bones.map(b => new THREE.Matrix4().makeTranslation(-b.rest.x, -b.rest.y, -b.rest.z));
  const skeleton = new THREE.Skeleton(bones, inv), morphs = [], malhas = [], ident = new THREE.Matrix4();
  meta.prims.forEach((p, i) => {
    const mesh = new THREE.SkinnedMesh(geos[i], mats[p.mat]);
    mesh.bind(skeleton, ident); mesh.frustumCulled = false;
    mesh.castShadow = false; mesh.receiveShadow = true;
    mesh.userData.fio = p.mat === 'fios' || p.mat === 'barba';
    if (p.om) morphs.push(mesh);
    root.add(mesh); mesh.layers.enable(1); malhas.push(mesh);
  });
  const vulto = new THREE.SkinnedMesh(sombra, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); vulto.bind(skeleton, ident); vulto.frustumCulled = false; vulto.castShadow = true; vulto.layers.enable(1); root.add(vulto); // só existe para o mapa de sombra
  vulto.onBeforeShadow = () => sombra.setDrawRange(0, sombra.userData.t); vulto.onAfterShadow = () => sombra.setDrawRange(0, 0);
  const bg = meta.mats.skin.bg || .5; // as marcas de poder ficam sempre acesas de leve
  mats.skin.emissiveIntensity = bg;
  return {
    id, malhas, vulto, root, bones, byName, mats, fx, meta, skeleton,
    // 0 piscar, 1 grito, 2 dor, 3 raiva
    face(i, v) { for (const m of morphs) m.morphTargetInfluences[i] = v; },
    glow(v) { mats.skin.emissiveIntensity = Math.max(bg, v); for (const [k, m] of Object.entries(meta.mats)) if (k !== 'skin' && k !== 'eye') { if (m.em2) mats[k].emissiveIntensity = m.em2 * (.5 + v * 1.6); else if (m.gl) mats[k].emissiveIntensity = .38 + v * 1.6; else if (m.glow) mats[k].emissiveIntensity = Math.max(m.bg || 0, v * .8); } if (mats.eye.emissiveMap) mats.eye.emissiveIntensity = meta.mats.eye.em * (1 + v * .8); },
    dispose() { skeleton.dispose(); vulto.material.dispose(); for (const m of Object.values(mats)) m.dispose(); root.removeFromParent(); },
  };
}
