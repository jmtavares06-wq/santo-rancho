// Carrega um lutador (malha com esqueleto, texturas e expressões) a partir dos arquivos gerados em assets/chars.
import * as THREE from '../lib/three.module.min.js';

const texLoader = new THREE.TextureLoader();
const cache = new Map();

export function loadTex(url, srgb = true, repeat = false) {
  if (!cache.has(url)) {
    cache.set(url, texLoader.loadAsync(url).then(t => {
      t.flipY = false;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = 4;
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
      const r = await fetch(`assets/chars/${id}.bin`);
      if (!r.ok) throw new Error(`Falha ao carregar ${id} (${r.status})`);
      const buf = await r.arrayBuffer();
      const n = new DataView(buf).getUint32(0, true);
      const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
      const base = 4 + n;
      const geos = meta.prims.map(p => decode(buf, base, p));
      const maps = {};
      await Promise.all(Object.entries(meta.mats).map(async ([k, m]) => {
        const s = maps[k] = {};
        const get = (f, srgb) => f ? loadTex('assets/chars/' + f, srgb) : null;
        [s.map, s.nrm, s.glow] = await Promise.all([get(m.map, true), get(m.nrm, false), get(m.glow, false)]);
      }));
      return { meta, geos, maps };
    })().catch(e => { dataCache.delete(id); throw e; }));
  }
  return dataCache.get(id);
}

// Libera memória dos lutadores que saíram de cena.
export function evict(keep) {
  for (const [id, pr] of dataCache) if (!keep.includes(id)) {
    dataCache.delete(id);
    pr.then(d => { d.geos.forEach(g => g.dispose()); for (const m of Object.values(d.maps)) for (const t of Object.values(m)) if (t) t.dispose(); }).catch(() => { });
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
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, base + p.oi, p.i), 1));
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

// Pele: difusão de luz sob a superfície (terminador avermelhado) + contorno de energia quando um poder está ativo.
function patch(mat, fx, skin) {
  mat.onBeforeCompile = s => {
    s.uniforms.uFx = fx.color; s.uniforms.uFxA = fx.amount; s.uniforms.uSweat = fx.sweat;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uFx; uniform float uFxA; uniform float uSweat;`);
    if (skin) {
      s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>',
        THREE.ShaderChunk.lights_physical_pars_fragment.replace(
          'vec3 irradiance = dotNL * directLight.color;',
          `vec3 irradiance = dotNL * directLight.color;
          { float rawNL = dot( geometryNormal, directLight.direction );
            vec3 wr = vec3( .42, .16, .09 );
            vec3 wrapNL = clamp( ( rawNL + wr ) / ( 1. + wr ), 0., 1. );
            reflectedLight.directDiffuse += max( wrapNL * wrapNL - dotNL * dotNL, 0. ) * .8 * directLight.color * BRDF_Lambert( material.diffuseColor ); }`));
      s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix( roughnessFactor, .30, uSweat * .75 );`);
    }
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      { float rim = pow( 1. - abs( dot( normalize( vViewPosition ), normal ) ), 2.2 );
        outgoingLight = mix( outgoingLight, outgoingLight * .55 + uFx * ( .10 + rim * 1.5 ), uFxA ); }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => skin ? 'skinfx' : 'clothfx';
  return mat;
}

export async function createModel(id, glowColor) {
  const { meta, geos, maps } = await loadData(id);
  const fx = { color: { value: new THREE.Color(glowColor) }, amount: { value: 0 }, sweat: { value: .15 } };
  const mats = {};
  for (const [k, m] of Object.entries(meta.mats)) {
    const t = maps[k];
    const mat = new THREE.MeshStandardMaterial({
      map: t.map, normalMap: t.nrm || null, roughness: m.rough, metalness: 0,
      side: m.ds ? THREE.DoubleSide : THREE.FrontSide, alphaTest: m.cut || 0,
    });
    if (t.nrm) mat.normalScale.setScalar(k === 'skin' ? .8 : 1);
    if (k === 'hair') mat.alphaToCoverage = true;
    if (m.blend) { mat.transparent = true; mat.depthWrite = false; mat.polygonOffset = true; mat.polygonOffsetFactor = -2; }
    if (m.col) mat.color.setRGB(...m.col);
    if (t.glow) { mat.emissiveMap = t.glow; mat.emissive = new THREE.Color(glowColor); mat.emissiveIntensity = 0; }
    mats[k] = patch(mat, fx, k === 'skin');
  }
  const root = new THREE.Group(), bones = [], byName = {};
  for (const [name, parent, x, y, z] of meta.bones) {
    const b = new THREE.Bone(); b.name = name; b.rest = new THREE.Vector3(x, y, z);
    if (parent < 0) { b.position.set(x, y, z); root.add(b); }
    else { const p = bones[parent]; b.position.copy(b.rest).sub(p.rest); p.add(b); }
    bones.push(b); byName[name] = b;
  }
  const inv = bones.map(b => new THREE.Matrix4().makeTranslation(-b.rest.x, -b.rest.y, -b.rest.z));
  const skeleton = new THREE.Skeleton(bones, inv), morphs = [], ident = new THREE.Matrix4();
  meta.prims.forEach((p, i) => {
    const mesh = new THREE.SkinnedMesh(geos[i], mats[p.mat]);
    mesh.bind(skeleton, ident); mesh.frustumCulled = false;
    mesh.castShadow = !['eye', 'lash', 'brow', 'teeth'].includes(p.mat); mesh.receiveShadow = true;
    if (p.om) morphs.push(mesh);
    root.add(mesh);
  });
  return {
    id, root, bones, byName, mats, fx, meta, skeleton,
    // 0 piscar, 1 grito, 2 dor, 3 raiva
    face(i, v) { for (const m of morphs) m.morphTargetInfluences[i] = v; },
    glow(v) { mats.skin.emissiveIntensity = v; },
    dispose() { skeleton.dispose(); for (const m of Object.values(mats)) m.dispose(); root.removeFromParent(); },
  };
}
