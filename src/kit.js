// Small shared helpers for building the low-poly world.
import * as THREE from 'three';

let seed = 7;
export const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (b - a) * (seed / 2147483647);
};
export const clamp = THREE.MathUtils.clamp;
export const lerp = THREE.MathUtils.lerp;
export const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);

const cache = new Map();
export function mat(color, glow = 0) {
  const key = `${color}|${glow}`;
  if (!cache.has(key)) {
    cache.set(key, new THREE.MeshStandardMaterial({
      color, flatShading: true, roughness: 0.7, metalness: 0.05,
      emissive: glow ? color : 0x000000, emissiveIntensity: glow,
    }));
  }
  return cache.get(key);
}

export function put(parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
export const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);

const dummy = new THREE.Object3D();
export function instances(parent, geo, material, count, place, shadow = true) {
  const m = new THREE.InstancedMesh(geo, material, count);
  const color = new THREE.Color();
  const update = (fn) => {
    for (let i = 0; i < count; i++) {
      dummy.position.set(0, 0, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      const c = fn(dummy, i);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      if (c) m.setColorAt(i, color.set(c));
    }
    m.instanceMatrix.needsUpdate = true;
  };
  update(place);
  m.castShadow = m.receiveShadow = shadow;
  m.frustumCulled = false;
  m.refresh = update;
  parent.add(m);
  return m;
}

// Draw on a 2D canvas and use it as a texture.
export function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export const FONT = '"Dela Gothic One", Impact, sans-serif';

export function textTexture(text, color, w = 1024, h = 256) {
  return paint(w, h, (g) => {
    let size = h * 0.72;
    g.font = `${size}px ${FONT}`;
    size *= Math.min(1, (w * 0.94) / g.measureText(text).width);
    g.font = `${size}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(text, w / 2, h / 2);
  });
}

// Chunky extruded lettering made from stacked cut-out planes.
export function bigText(text, front, side, width, aspect = 5, layers = 14) {
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(width, width / aspect);
  const map = textTexture(text, '#fff', 2048, Math.round(2048 / aspect));
  for (let i = 0; i < layers; i++) {
    const top = i === layers - 1;
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      map, color: top ? front : side, alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide,
    }));
    m.position.z = i * 0.2;
    group.add(m);
  }
  return group;
}
