import * as THREE from 'three';

export const OUTLINE = 0.028;
export const INK = 0x2b1a12;

const mats = new Map();
/** Cached lit material for a flat colour. opts: {flat, emissive, transparent, opacity, side} */
export function M(color, opts = {}) {
  const key = `${color}|${opts.flat ? 1 : 0}|${opts.emissive || 0}|${opts.opacity ?? 1}|${opts.side || 0}|${opts.basic ? 1 : 0}`;
  let m = mats.get(key);
  if (!m) {
    const params = { color, flatShading: !!opts.flat };
    if (opts.opacity !== undefined && opts.opacity < 1) {
      params.transparent = true;
      params.opacity = opts.opacity;
      params.depthWrite = false;
    }
    if (opts.side) params.side = opts.side;
    if (opts.basic) m = new THREE.MeshBasicMaterial(params);
    else {
      m = new THREE.MeshLambertMaterial(params);
      if (opts.emissive) m.emissive = new THREE.Color(opts.emissive);
    }
    mats.set(key, m);
  }
  return m;
}

const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
export const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
export const vcFlatMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

function place(mesh, o) {
  if (o.x || o.y || o.z) mesh.position.set(o.x || 0, o.y || 0, o.z || 0);
  if (o.rx || o.ry || o.rz) mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  if (o.s) mesh.scale.setScalar(o.s);
  if (o.sx || o.sy || o.sz) mesh.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
  return mesh;
}

function finish(geo, outlineGeo, color, o) {
  const mesh = new THREE.Mesh(geo, o.mat || M(color, o));
  mesh.castShadow = o.cast !== false;
  mesh.receiveShadow = !!o.receive;
  if (outlineGeo && o.outline !== false) {
    const ol = new THREE.Mesh(outlineGeo, inkMat);
    ol.userData.isOutline = true;
    mesh.add(ol);
  }
  return place(mesh, o);
}

/**
 * Primitive builders. Every one returns a THREE.Mesh with a dark inverted-hull outline child.
 * Common opts: x,y,z, rx,ry,rz, s | sx,sy,sz, outline:false, cast:false, receive:true, flat:true, k (outline width).
 * Geometry is centred on its own origin unless noted.
 */
export function box(w, h, d, color, o = {}) {
  const k = o.k ?? OUTLINE;
  return finish(new THREE.BoxGeometry(w, h, d), new THREE.BoxGeometry(w + 2 * k, h + 2 * k, d + 2 * k), color, o);
}

/** Cylinder along Y. */
export function cyl(rTop, rBot, h, color, o = {}) {
  const k = o.k ?? OUTLINE;
  const n = o.seg || 12;
  return finish(new THREE.CylinderGeometry(rTop, rBot, h, n), new THREE.CylinderGeometry(rTop + k, rBot + k, h + 2 * k, n), color, o);
}

export function ball(r, color, o = {}) {
  const k = o.k ?? OUTLINE;
  const n = o.seg || 12;
  const m = Math.max(6, Math.round(n * 0.7));
  return finish(new THREE.SphereGeometry(r, n, m), new THREE.SphereGeometry(r + k, n, m), color, o);
}

/** Cone along Y (tip up). */
export function cone(r, h, color, o = {}) {
  const k = o.k ?? OUTLINE;
  const n = o.seg || 10;
  const ol = new THREE.ConeGeometry(r + k * 1.6, h + 3 * k, n);
  return finish(new THREE.ConeGeometry(r, h, n), ol, color, o);
}

/** Low-poly rock/gem: jittered icosahedron, flat shaded. */
export function rock(r, color, o = {}) {
  const geo = new THREE.IcosahedronGeometry(r, o.detail || 0);
  const p = geo.attributes.position;
  const seed = o.seed || 1;
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let j = map.get(key);
    if (j === undefined) {
      const h = Math.sin(map.size * 91.7 + seed * 13.3) * 43758.5453;
      j = 1 + ((h - Math.floor(h)) - 0.5) * (o.jitter ?? 0.45);
      map.set(key, j);
    }
    p.setXYZ(i, p.getX(i) * j, p.getY(i) * j * (o.squash || 1), p.getZ(i) * j);
  }
  geo.computeVertexNormals();
  const ol = geo.clone();
  const k = 1 + (o.k ?? OUTLINE) / r;
  ol.scale(k, k, k);
  return finish(geo, ol, color, { ...o, flat: true });
}

/** Extruded 2D shape (THREE.Shape or [[x,y],...]) of given depth, centred in depth. */
export function extrude(shape, depth, color, o = {}) {
  let sh = shape;
  if (Array.isArray(shape)) {
    sh = new THREE.Shape();
    shape.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])));
    sh.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 8 });
  geo.translate(0, 0, -depth / 2);
  return finish(geo, null, color, o);
}

/** Triangular-prism roof: ridge along Z, width w (X), height h, length d. Base at y=0. */
export function roof(w, h, d, color, o = {}) {
  const m = extrude(
    [
      [-w / 2, 0],
      [w / 2, 0],
      [0, h],
    ],
    d,
    color,
    o,
  );
  const k = o.k ?? OUTLINE;
  if (o.outline !== false) {
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2 - k * 2, -k);
    sh.lineTo(w / 2 + k * 2, -k);
    sh.lineTo(0, h + k * 1.5);
    sh.closePath();
    const og = new THREE.ExtrudeGeometry(sh, { depth: d + 2 * k, bevelEnabled: false });
    og.translate(0, 0, -d / 2 - k);
    const ol = new THREE.Mesh(og, inkMat);
    ol.userData.isOutline = true;
    m.add(ol);
  }
  return m;
}

/** Four-sided pyramid roof with base w×d at y=0 and apex at height h. */
export function pyramid(w, h, d, color, o = {}) {
  const geo = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
  geo.rotateY(Math.PI / 4);
  geo.translate(0, 0.5, 0);
  geo.scale(w, h, d);
  const k = o.k ?? OUTLINE;
  const ol = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
  ol.rotateY(Math.PI / 4);
  ol.translate(0, 0.5, 0);
  ol.scale(w + 3 * k, h + 3 * k, d + 3 * k);
  ol.translate(0, -k, 0);
  return finish(geo, ol, color, { ...o, flat: true });
}

export function group(...kids) {
  const g = new THREE.Group();
  for (const k of kids) if (k) g.add(k);
  return g;
}

/** Group positioned at (x,y,z) – handy for pivots (shoulders, hips, jaws). */
export function pivot(x, y, z, ...kids) {
  const g = group(...kids);
  g.position.set(x, y, z);
  return g;
}

const _m = new THREE.Matrix4();
const _c = new THREE.Color();

function collect(root, out, outl) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  root.traverse((n) => {
    if (!n.isMesh) return;
    _m.multiplyMatrices(inv, n.matrixWorld);
    let g = n.geometry.index ? n.geometry.toNonIndexed() : n.geometry.clone();
    g.applyMatrix4(_m);
    if (n.userData.isOutline) outl.push(g);
    else {
      if (!g.attributes.color) {
        _c.copy(n.material.color);
        const cnt = g.attributes.position.count;
        const col = new Float32Array(cnt * 3);
        for (let i = 0; i < cnt; i++) {
          col[i * 3] = _c.r;
          col[i * 3 + 1] = _c.g;
          col[i * 3 + 2] = _c.b;
        }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      }
      if (g.attributes.uv) g.deleteAttribute('uv');
      out.push(g);
    }
  });
}

function mergeGeos(list, withColor) {
  let n = 0;
  for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const col = withColor ? new Float32Array(n * 3) : null;
  let o = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, o * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
    if (col) col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

/**
 * Merge every mesh under `root` (built from the primitives above) into ONE vertex-coloured mesh plus ONE
 * outline mesh → 2 draw calls. Use it for static props and for each rigid body part of animated characters.
 * Returns a THREE.Mesh positioned/rotated/scaled like `root` was. opts.flat → flat shading.
 * The result exposes `.userData.geo` / `.userData.outlineGeo` so it can be instanced (see instances()).
 */
export function bake(root, opts = {}) {
  const pos = root.position.clone();
  const rot = root.rotation.clone();
  const scl = root.scale.clone();
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  const a = [];
  const b = [];
  collect(root, a, b);
  const geo = mergeGeos(a, true);
  const mesh = new THREE.Mesh(geo, opts.flat ? vcFlatMat : vcMat);
  mesh.castShadow = opts.cast !== false;
  mesh.receiveShadow = !!opts.receive;
  mesh.userData.geo = geo;
  if (b.length && opts.outline !== false) {
    const og = mergeGeos(b, false);
    const ol = new THREE.Mesh(og, inkMat);
    ol.userData.isOutline = true;
    mesh.add(ol);
    mesh.userData.outlineGeo = og;
  }
  mesh.position.copy(pos);
  mesh.rotation.copy(rot);
  mesh.scale.copy(scl);
  return mesh;
}

const _d = new THREE.Object3D();
/**
 * Instanced copies of a baked mesh. Returns a Group with .set(i, x, y, z, ry, scale, rx?, rz?) and .commit().
 * A scale of 0 hides an instance. Good for fences, crowds of static props, coins…
 */
export function instances(baked, count, opts = {}) {
  const g = new THREE.Group();
  const body = new THREE.InstancedMesh(baked.userData.geo || baked.geometry, baked.material, count);
  body.castShadow = opts.cast !== false;
  body.receiveShadow = !!opts.receive;
  body.frustumCulled = false;
  g.add(body);
  let ol = null;
  if (baked.userData.outlineGeo && opts.outline !== false) {
    ol = new THREE.InstancedMesh(baked.userData.outlineGeo, inkMat, count);
    ol.frustumCulled = false;
    g.add(ol);
  }
  g.count = count;
  g.set = (i, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => {
    _d.position.set(x, y, z);
    _d.rotation.set(rx, ry, rz);
    _d.scale.setScalar(s);
    _d.updateMatrix();
    body.setMatrixAt(i, _d.matrix);
    if (ol) ol.setMatrixAt(i, _d.matrix);
  };
  g.setScale3 = (i, x, y, z, ry, sx, sy, sz) => {
    _d.position.set(x, y, z);
    _d.rotation.set(0, ry, 0);
    _d.scale.set(sx, sy, sz);
    _d.updateMatrix();
    body.setMatrixAt(i, _d.matrix);
    if (ol) ol.setMatrixAt(i, _d.matrix);
  };
  /** Per-instance colour multiplier (tints the vertex colours). */
  g.tint = (i, color) => {
    body.setColorAt(i, _c.set(color));
  };
  g.commit = () => {
    body.instanceMatrix.needsUpdate = true;
    if (ol) ol.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
  };
  for (let i = 0; i < count; i++) g.set(i, 0, -100, 0, 0, 0);
  g.commit();
  return g;
}

/** Flat textured quad lying on the ground (y up), size w×d. */
export function decal(tex, w, d, o = {}) {
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: o.opacity ?? 1 });
  if (o.additive) mat.blending = THREE.AdditiveBlending;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(o.x || 0, o.y ?? 0.03, o.z || 0);
  if (o.ry) m.rotation.z = o.ry;
  m.renderOrder = o.order ?? 1;
  return m;
}

/** Standard light rig for a sequence group: hemisphere + shadow-casting sun. Returns {hemi, sun}. */
export function lights(parent, o = {}) {
  const hemi = new THREE.HemisphereLight(o.sky ?? 0xffffff, o.ground ?? 0xb9a58c, o.hemi ?? 1.35);
  parent.add(hemi);
  const sun = new THREE.DirectionalLight(o.sunColor ?? 0xfff2dc, o.sun ?? 1.75);
  const dir = o.dir || [-6, 14, 5];
  sun.position.set(dir[0], dir[1], dir[2]);
  sun.castShadow = true;
  const r = o.range ?? 24;
  sun.shadow.camera.left = -r;
  sun.shadow.camera.right = r;
  sun.shadow.camera.top = r;
  sun.shadow.camera.bottom = -r;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 80;
  sun.shadow.mapSize.set(o.mapSize ?? 2048, o.mapSize ?? 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 2;
  parent.add(sun);
  parent.add(sun.target);
  /** Re-centre the shadow frustum on the camera target every frame. */
  const follow = (x, z) => {
    sun.target.position.set(x, 0, z);
    sun.position.set(x + dir[0], dir[1], z + dir[2]);
  };
  return { hemi, sun, follow };
}
