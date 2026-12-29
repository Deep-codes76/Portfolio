// One themed 3D world per stop. Index 0 is the opening city, 1-9 match STATIONS.
// Track runs along z through the origin. The camera sits on the +x side, so scenery lives mostly at -x.
import * as THREE from 'three';
import { rnd, mat, put, box, cyl, ball, instances, paint, textTexture, bigText, FONT } from './kit.js';

// top/bottom: sky gradient (bottom is also the fog). cam: where the camera stands at the stop.
export const ZONES = [
  { top: '#3b2a7a', bottom: '#ff9a76', sun: '#ffd9a8', ground: '#5b3f86', near: 60, far: 300, cam: [13, 6, 37], look: [2, 10.5, -20] },
  { top: '#e8892b', bottom: '#ffd27a', sun: '#fff1cf', ground: '#d9822b', near: 35, far: 150, cam: [25, 9, 15], look: [0, 4, 0] },
  { top: '#5a1450', bottom: '#f0588f', sun: '#ffd3e4', ground: '#42123f', near: 35, far: 150, cam: [23, 13, 18], look: [0, 3, 0] },
  { top: '#4a2fb0', bottom: '#c3a2ff', sun: '#fff0ff', ground: '#6d4fd0', near: 35, far: 150, cam: [26, 6, 12], look: [0, 6, 0] },
  { top: '#0a5c7a', bottom: '#0b3d5c', sun: '#a9fff0', ground: '#14708a', near: 18, far: 120, cam: [24, 12, 17], look: [0, 4, 0] },
  { top: '#c8371f', bottom: '#ffa14a', sun: '#ffe9c2', ground: '#b8452a', near: 35, far: 150, cam: [25, 8, 16], look: [0, 5, 0] },
  { top: '#123a9c', bottom: '#74b6ff', sun: '#ffffff', ground: '#2c5fc9', near: 35, far: 160, cam: [28, 8, 9], look: [0, 6, 0] },
  { top: '#0d4a45', bottom: '#5fbf8a', sun: '#f3ffc9', ground: '#1f6b4a', near: 22, far: 120, cam: [23, 5, 17], look: [0, 6, 0] },
  { top: '#2a0f33', bottom: '#8a2f5c', sun: '#ffe08a', ground: '#4a1c48', near: 28, far: 140, cam: [24, 9, 14], look: [0, 5, 0] },
  { top: '#2f7fd8', bottom: '#ffb896', sun: '#ffe2b8', ground: '#c98bb0', near: 70, far: 330, cam: [26, 10, 20], look: [0, 6, 0] },
];

// low rocks and tufts between the camera and the track
function foreground(g, color) {
  const base = new THREE.Color(color);
  instances(g, ball(1, 0), mat('#ffffff'), 46, (o, i) => {
    const s = rnd(0.25, 1.1);
    o.position.set(rnd(4.5, 19), -1 + s * 0.2, rnd(-40, 14));
    o.scale.set(s * 1.3, s, s);
    o.rotation.y = i;
    return base.clone().offsetHSL(0, 0, i % 3 ? 0.1 : -0.1);
  });
}

function terrain(g, color, hill = 14) {
  const geo = new THREE.PlaneGeometry(260, 108, 52, 22).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(p.getX(i));
    const rise = Math.max(0, (ax - 28) / 100);
    p.setY(i, ax < 9 ? 0 : rnd(-0.4, 0.4) + rise * hill * rnd(0.6, 1.6));
  }
  geo.computeVertexNormals();
  const m = put(g, geo, mat(color), 0, -1.1, 0);
  m.castShadow = false;
  foreground(g, color);
}

function cliffs(g, color, ends = [-54, 54]) {
  ends.forEach((z) => {
    instances(g, ball(1, 0), mat(color), 34, (o, i) => {
      const r = rnd(6, 9);
      if (i < 16) {
        const a = (i / 16) * Math.PI * 2;
        o.position.set(Math.cos(a) * (r + 10), 3 + Math.sin(a) * (r + 10), z + rnd(-2, 2));
      } else {
        const side = i % 2 ? 1 : -1;
        const n = (i - 16) / 18;
        o.position.set(side * (28 + n * 55), rnd(-2, 14) * (1 - n * 0.5), z + rnd(-4, 4));
      }
      o.scale.set(r, r * rnd(0.9, 1.3), r * 0.7);
      o.rotation.set(rnd(0, 0.4), rnd(0, 6), rnd(0, 0.4));
    });
  });
}

function pennant(g, x, y, z, s, color) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0, -0.75, 0, 0, 0.75, 0, 0, 0, -1, 0.1], 3));
  geo.setIndex([0, 1, 2, 1, 3, 2]);
  geo.computeVertexNormals();
  const k = new THREE.Group();
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  k.add(m);
  for (let i = 0; i < 4; i++) put(k, box(0.2, 0.2, 0.05), mat('#fff6e3'), Math.sin(i) * 0.2, -1.3 - i * 0.4, 0);
  k.position.set(x, y, z);
  k.scale.setScalar(s);
  g.add(k);
  return k;
}

// 0 -------- Delhi rooftops at dusk
function city(g) {
  terrain(g, '#6b4a94', 2);
  cliffs(g, '#553a80', [-54]);
  const windows = paint(64, 128, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 64, 128);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
      c.fillStyle = rnd() > 0.45 ? '#ffc861' : '#1c1030';
      c.fillRect(5 + x * 15, 6 + y * 15, 8, 9);
    }
  });
  const wall = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, emissive: '#ffffff', emissiveMap: windows, emissiveIntensity: 0.9 });
  const tones = ['#8d5aa8', '#a8617f', '#c97a6d', '#70509b'];
  instances(g, box(1, 1, 1).translate(0, 0.5, 0), wall, 120, (o, i) => {
    const side = i % 2 ? 1 : -1;
    const x = side * rnd(20, 100);
    const z = side > 0 ? rnd(-130, -10) : rnd(-130, 20);
    o.position.set(x, -2, z);
    o.scale.set(rnd(6, 11), rnd(6, 13) + Math.abs(x) * 0.13, rnd(6, 11));
    return tones[i % 4];
  });
  // stone arch and a tapering minaret on the skyline
  const stone = mat('#e8a583');
  const arch = new THREE.Group();
  put(arch, box(5, 20, 7), stone, -7.5, 10, 0);
  put(arch, box(5, 20, 7), stone, 7.5, 10, 0);
  put(arch, box(22, 6, 8), stone, 0, 21, 0);
  put(arch, box(15, 2.5, 6), stone, 0, 25, 0);
  arch.position.set(-52, 2, -78);
  arch.scale.setScalar(1.3);
  arch.rotation.y = 0.3;
  g.add(arch);
  for (let i = 0; i < 5; i++) {
    put(g, cyl(3.4 - i * 0.55, 4 - i * 0.55, 9, 14), stone, 42, 2.5 + i * 9.4, -60);
    put(g, cyl(4 - i * 0.55, 4 - i * 0.55, 0.7, 14), mat('#fff0d6'), 42, 7.2 + i * 9.4, -60);
  }
  const sun = new THREE.Mesh(new THREE.CircleGeometry(38, 48), new THREE.MeshBasicMaterial({ color: '#ffab4f', fog: false }));
  sun.position.set(6, 26, -190);
  g.add(sun);
  const name = bigText('Deepanshu', '#fff6e3', '#ff4f6d', 62);
  name.position.set(3, 19, -34);
  g.add(name);
  g.userData.name = name;
  const kites = ['#ff4f6d', '#2ee6c5', '#ffd23f', '#7d5cff', '#ff8a3d', '#fff6e3'].map((c, i) =>
    pennant(g, rnd(-38, 38), rnd(22, 34), rnd(-45, -8), rnd(1.4, 2.4), c));
  return (t) => kites.forEach((k, i) => {
    k.rotation.z = Math.sin(t * 1.3 + i) * 0.4;
    k.position.y += Math.sin(t * 0.9 + i * 2) * 0.012;
  });
}

// 1 -------- School: a desk the size of a valley
function school(g) {
  terrain(g, '#e59a3c');
  cliffs(g, '#c9731f');
  const covers = ['#e8483f', '#2b7de0', '#2fae7a', '#7a4fd0', '#f7c42f'];
  [[-24, -22], [-30, 20], [-52, -4]].forEach(([x, z], s) => {
    for (let i = 0; i < 4 + s; i++) {
      const b = new THREE.Group();
      put(b, box(15, 0.5, 11), mat(covers[(i + s) % 5]), 0, 0, 0);
      put(b, box(14.2, 2, 10.4), mat('#fff6e3'), 0.3, 1.2, 0);
      put(b, box(15, 0.5, 11), mat(covers[(i + s) % 5]), 0, 2.4, 0);
      put(b, box(0.6, 2.9, 11), mat(covers[(i + s) % 5]), -7.4, 1.2, 0);
      b.position.set(x, -0.8 + i * 2.95, z);
      b.rotation.y = rnd(-0.4, 0.4);
      g.add(b);
    }
  });
  const pencil = (x, z, h, c, tilt) => {
    const p = new THREE.Group();
    put(p, cyl(1.2, 1.2, h, 6), mat(c), 0, h / 2, 0);
    put(p, cyl(0.3, 1.2, 2.6, 6), mat('#f3cf9f'), 0, h + 1.3, 0);
    put(p, cyl(0.02, 0.32, 0.8, 6), mat('#2a1a3a'), 0, h + 3, 0);
    p.position.set(x, -1, z);
    p.rotation.z = tilt;
    g.add(p);
  };
  pencil(-15, 27, 13, '#e8483f', 0.12);
  pencil(-18, 11, 17, '#2b7de0', -0.1);
  pencil(-14, -36, 15, '#2fae7a', 0.18);
  pencil(-42, 34, 22, '#7a4fd0', 0.1);
  const chalk = paint(1024, 512, (c, w, h) => {
    c.fillStyle = '#1f4d3f';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff6e3';
    c.textAlign = 'center';
    c.font = `132px ${FONT}`;
    c.fillText('91.6%  92%', w / 2, 270);
    c.font = '600 54px "Figtree Variable", sans-serif';
    c.fillText('CBSE boards', w / 2, 370);
    c.strokeStyle = '#ffd23f';
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(170, 410);
    c.quadraticCurveTo(510, 445, 860, 405);
    c.stroke();
  });
  const board = new THREE.Group();
  put(board, box(26, 13.6, 0.8), mat('#8a4b22'), 0, 0, 0);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(24.6, 12.3), new THREE.MeshBasicMaterial({ map: chalk }));
  face.position.z = 0.45;
  board.add(face);
  board.position.set(-22, 13, -2);
  board.rotation.y = 1.02;
  g.add(board);
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 2, -1.3, 0.2, -1.4, 0, 0, -1.2, 1.3, 0.2, -1.4, 0, -0.7, -1.2], 3));
  wing.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 4]);
  wing.computeVertexNormals();
  const paper = new THREE.MeshStandardMaterial({ color: '#fffaf0', side: THREE.DoubleSide, flatShading: true });
  const planes = Array.from({ length: 9 }, () => put(g, wing, paper));
  return (t) => planes.forEach((p, i) => {
    const a = t * (0.25 + i * 0.02) + i * 0.7;
    const r = 13 + i * 2.6;
    p.position.set(-14 + Math.cos(a) * r, 15 + Math.sin(a * 2 + i) * 4, Math.sin(a) * r);
    p.rotation.set(0, -a, 0.35);
  });
}

// 2 -------- DTU: riding across a living circuit board
function circuit(g) {
  const floor = put(g, box(260, 1, 108), mat('#5e1a58'), 0, -1.7, 0);
  floor.castShadow = false;
  instances(g, cyl(0.7, 0.7, 0.5, 14), mat('#ffffff'), 30, (o, i) => {
    o.position.set(rnd(5, 18), -1, rnd(-40, 14));
    return ['#ffd23f', '#ff5d8f', '#8a3c84'][i % 3];
  });
  cliffs(g, '#7c1f5e');
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb3d0') });
  instances(g, box(1, 0.12, 1), glow, 90, (o, i) => {
    const across = i % 2;
    o.position.set(i % 3 ? -rnd(9, 90) : rnd(7, 40), -1.12, rnd(-48, 48));
    o.scale.set(across ? rnd(8, 30) : 0.35, 1, across ? 0.35 : rnd(8, 26));
  }, false);
  for (let i = 0; i < 9; i++) {
    const w = rnd(6, 13), d = rnd(6, 11), h = rnd(2, 5);
    const x = -16 - (i % 3) * 19 - rnd(0, 4), z = -34 + Math.floor(i / 3) * 32 + rnd(-4, 4);
    put(g, box(w, h, d), mat('#24102e'), x, h / 2 - 1, z);
    put(g, box(w * 0.5, 0.2, d * 0.5), mat(['#ff5d8f', '#ffd23f', '#2ee6c5'][i % 3], 0.9), x, h - 0.9, z);
    for (let k = 0; k < 5; k++) {
      put(g, box(w + 2.4, 0.35, 0.6), mat('#ffd9a0'), x, -0.7, z - d / 2 + (d / 5) * (k + 0.5));
    }
  }
  for (let i = 0; i < 16; i++) {
    const h = rnd(4, 9), x = -rnd(11, 60), z = rnd(-46, 46);
    put(g, cyl(1.5, 1.5, h, 16), mat(['#ffd23f', '#7d5cff', '#2ee6c5'][i % 3]), x, h / 2 - 1, z);
    put(g, cyl(1.3, 1.3, 0.2, 16), mat('#fff6e3'), x, h - 0.9, z);
  }
  const wave = instances(g, ball(0.55, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe45c').multiplyScalar(1.5) }), 110, () => {}, false);
  const pulses = instances(g, box(1.8, 0.4, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color('#8ffff0').multiplyScalar(1.6) }), 24, () => {}, false);
  return (t) => {
    wave.refresh((o, i) => {
      const z = (i - 55) * 0.95;
      o.position.set(-26, 16 + Math.sin(z * 0.28 + t * 3) * 5 * Math.cos(z * 0.05 + t * 0.5), z);
    });
    pulses.refresh((o, i) => {
      o.position.set(-9 - ((t * (12 + (i % 5) * 4) + i * 17) % 85), -0.95, -46 + i * 4);
    });
  };
}

// 3 -------- Univoc: browser windows drifting through violet air
function windowsWorld(g) {
  terrain(g, '#8464e0', 10);
  cliffs(g, '#6a48c8');
  const page = (accent, kind) => paint(640, 420, (c, w, h) => {
    c.fillStyle = '#fffaf2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#2a1a5e';
    c.fillRect(0, 0, w, 54);
    ['#ff5f6d', '#ffd23f', '#2fd6a3'].forEach((k, i) => {
      c.fillStyle = k;
      c.beginPath();
      c.arc(32 + i * 32, 27, 10, 0, 7);
      c.fill();
    });
    c.fillStyle = accent;
    if (kind === 0) {
      c.fillRect(30, 84, 580, 150);
      c.fillStyle = '#d8ccf5';
      for (let i = 0; i < 3; i++) c.fillRect(30 + i * 200, 256, 180, 130);
    } else if (kind === 1) {
      c.fillRect(30, 84, 140, 302);
      c.fillStyle = '#d8ccf5';
      for (let i = 0; i < 6; i++) c.fillRect(200, 90 + i * 50, 400 - (i % 3) * 90, 26);
    } else {
      c.font = `120px ${FONT}`;
      c.textAlign = 'center';
      c.fillText('</>', w / 2, 270);
    }
  });
  const frames = [];
  const accents = ['#ff5d8f', '#4da3ff', '#ff9a3d', '#2fd6a3', '#7d5cff'];
  [[-17, 9, -13, 1], [-24, 18, 5, 1.3], [-19, 7, 17, 0.9], [-42, 14, -26, 1.7], [-46, 26, 22, 1.8], [-33, 25, -10, 1], [-14, 17, -30, 0.9], [-60, 12, 2, 2]].forEach(([x, y, z, s], i) => {
    const f = new THREE.Group();
    put(f, box(12.6, 8.5, 0.7), mat('#2a1a5e'), 0, 0, 0);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(12, 7.9), new THREE.MeshBasicMaterial({ map: page(accents[i % 5], i % 3) }));
    p.position.z = 0.4;
    f.add(p);
    f.position.set(x, y, z);
    f.rotation.set(rnd(-0.12, 0.12), 1.15 + rnd(-0.3, 0.3), rnd(-0.1, 0.1));
    f.scale.setScalar(s);
    f.userData.y = y;
    g.add(f);
    frames.push(f);
  });
  const shape = new THREE.Shape([[0, 0], [0, -7], [1.7, -5.4], [2.9, -8], [4.1, -7.4], [2.9, -4.9], [5.1, -4.8]].map(([x, y]) => new THREE.Vector2(x, y)));
  const cursor = put(g, new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }), mat('#fffaf2'), -11, 14, 5, 0, 1.15, 0);
  return (t) => {
    frames.forEach((f, i) => { f.position.y = f.userData.y + Math.sin(t * 0.8 + i * 1.7) * 1.1; });
    cursor.position.set(-11, 14 + Math.sin(t * 1.1) * 3, 1 + Math.cos(t * 0.7) * 9);
  };
}

// 4 -------- BharatFare: a reef of servers at the bottom of the sea
function reef(g) {
  terrain(g, '#1c8a9a', 18);
  cliffs(g, '#12607c');
  const blink = [];
  for (let i = 0; i < 15; i++) {
    const h = rnd(9, 24), x = -14 - (i % 5) * 12 - rnd(0, 5), z = -34 + Math.floor(i / 5) * 32 + rnd(-8, 8);
    put(g, box(5.4, h, 5.4), mat(i % 2 ? '#0d3557' : '#134a6b'), x, h / 2 - 1.5, z);
    for (let y = 1; y < h - 2; y += 2) {
      put(g, box(5.8, 0.25, 5.8), mat('#2ee6c5'), x, y, z).castShadow = false;
      blink.push([x + 2.85, y + 0.9, z + rnd(-2, 2)]);
    }
  }
  const lights = instances(g, box(0.3, 0.55, 0.9), new THREE.MeshBasicMaterial({ color: '#ffffff' }), blink.length, (o, i) => {
    o.position.set(...blink[i]);
    return '#ff8f6b';
  }, false);
  instances(g, new THREE.ConeGeometry(0.7, 1, 5).translate(0, 0.5, 0), mat('#ffffff'), 90, (o, i) => {
    o.position.set(-rnd(7, 60), -1.2, rnd(-46, 46));
    o.scale.set(1, rnd(2, 8), 1);
    o.rotation.z = rnd(-0.3, 0.3);
    return ['#ff6f7d', '#ffb347', '#d86bff', '#4ff0b8'][i % 4];
  });
  const bubbles = instances(g, ball(1, 2), new THREE.MeshStandardMaterial({ color: '#d6fffb', transparent: true, opacity: 0.45, roughness: 0.1 }), 90, () => {}, false);
  const bub = Array.from({ length: 90 }, () => [rnd(-45, 18), rnd(0, 40), rnd(-45, 45), rnd(0.12, 0.6), rnd(2, 5)]);
  const fishGeo = new THREE.ConeGeometry(0.7, 2.4, 5).rotateX(Math.PI / 2);
  const tailGeo = new THREE.ConeGeometry(0.6, 1, 4).rotateX(-Math.PI / 2).translate(0, 0, -1.5).rotateX(Math.PI);
  const colors = ['#ffd23f', '#ff8f6b', '#ff6fae'];
  const swim = (o, i, t) => {
    const a = t * 0.35 + i * 0.13 + Math.floor(i / 14) * 2.1;
    const r = 16 + (i % 7) * 1.4;
    o.position.set(-20 + Math.cos(a) * r, 11 + Math.floor(i / 14) * 5 + Math.sin(i * 3 + t) * 1.5, Math.sin(a) * r * 1.4);
    o.rotation.y = -a + Math.sin(t * 8 + i) * 0.15;
    return colors[Math.floor(i / 14)];
  };
  const fish = instances(g, fishGeo, mat('#ffffff'), 42, (o, i) => swim(o, i, 0), false);
  const tails = instances(g, tailGeo, mat('#ffffff'), 42, (o, i) => swim(o, i, 0), false);
  return (t) => {
    bubbles.refresh((o, i) => {
      const [x, y, z, s, v] = bub[i];
      o.position.set(x + Math.sin(t + i) * 0.7, (y + t * v) % 40, z);
      o.scale.setScalar(s);
    });
    fish.refresh((o, i) => swim(o, i, t));
    tails.refresh((o, i) => swim(o, i, t));
    lights.refresh((o, i) => {
      o.position.set(...blink[i]);
      o.scale.setScalar(Math.sin(t * 3 + i * 2.3) > -0.3 ? 1 : 0.01);
    });
  };
}

// 5 -------- CashKaro: coin storm and one very happy piggy bank
function coins(g) {
  terrain(g, '#d9582f', 16);
  cliffs(g, '#a83a22');
  const gold = new THREE.MeshStandardMaterial({ color: '#ffc62e', metalness: 0.35, roughness: 0.35, emissive: '#8a4a00', emissiveIntensity: 0.35 });
  const coin = cyl(1.1, 1.1, 0.28, 20);
  const stacks = [];
  for (let s = 0; s < 34; s++) {
    const x = -rnd(9, 62), z = rnd(-46, 46), n = Math.floor(rnd(5, 24));
    for (let k = 0; k < n; k++) stacks.push([x + rnd(-0.12, 0.12), -0.9 + k * 0.62, z + rnd(-0.12, 0.12)]);
  }
  instances(g, coin, gold, stacks.length, (o, i) => {
    o.position.set(...stacks[i]);
    o.scale.set(1.9, 2, 1.9);
  });
  const drops = Array.from({ length: 170 }, () => [rnd(-60, 14), rnd(0, 45), rnd(-46, 46), rnd(5, 11), rnd(1, 4)]);
  const rain = instances(g, coin, gold, drops.length, () => {}, false);
  const pig = new THREE.Group();
  const pink = mat('#ff8fa8'), dark = mat('#e2607f');
  put(pig, new THREE.SphereGeometry(6, 18, 14), pink).scale.set(1, 0.88, 1.2);
  put(pig, cyl(1.9, 2.1, 1.8, 14), dark, 0, 0.2, 7.4, Math.PI / 2);
  [-0.7, 0.7].forEach((x) => put(pig, ball(0.35), mat('#5a1f38'), x, 0.3, 8.3));
  [-1, 1].forEach((s) => {
    put(pig, new THREE.ConeGeometry(1.5, 2.6, 4), dark, s * 3, 5.2, 3.2, 0.2, 0, -s * 0.4);
    put(pig, ball(0.6, 2), mat('#2a1030'), s * 2.6, 2.2, 5.9);
    [-3.4, 3.4].forEach((z) => put(pig, cyl(1.2, 1.4, 3.4, 10), dark, s * 3, -5.6, z));
  });
  put(pig, box(0.8, 0.3, 4), mat('#5a1f38'), 0, 5.25, -0.5);
  pig.position.set(-20, 7, -7);
  put(g, cyl(8, 9, 5, 10), mat('#ffcf4a'), -20, 1, -7);
  pig.rotation.y = 0.95;
  g.add(pig);
  return (t) => {
    rain.refresh((o, i) => {
      const [x, y, z, v, r] = drops[i];
      o.position.set(x, 45 - ((y + t * v) % 47), z);
      o.rotation.set(t * r + i, 0, t * r * 0.6);
    });
    const hop = Math.abs(Math.sin(t * 2.2));
    pig.position.y = 10.2 + hop * 2.4;
    pig.scale.set(1 + (1 - hop) * 0.06, 1 - (1 - hop) * 0.08, 1 + (1 - hop) * 0.06);
  };
}

// 6 -------- Projects: three giant toys on plinths
function projects(g) {
  terrain(g, '#3f7fe0', 10);
  cliffs(g, '#2a5cc0');
  const plinth = (z, x, label, color) => {
    const p = new THREE.Group();
    put(p, cyl(7, 7.8, 4, 8), mat('#f4f8ff'), 0, 1, 0);
    put(p, cyl(7.2, 7.2, 0.5, 8), mat(color), 0, 3.2, 0);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.25), new THREE.MeshBasicMaterial({ map: textTexture(label, '#fff6e3'), transparent: true }));
    tag.position.set(0, 18.5, 0);
    p.add(tag);
    p.position.set(x, -1, z);
    p.rotation.y = 1.25;
    g.add(p);
    return p;
  };
  // Sensai: a robot coach
  const a = plinth(15, -18, 'Sensai', '#ff5d8f');
  const bot = new THREE.Group();
  put(bot, box(6, 4.8, 5), mat('#fff6e3'), 0, 5, 0);
  put(bot, box(4.8, 3, 0.4), mat('#1b2550'), 0, 5, 2.5);
  const eyes = [-1.1, 1.1].map((x) => put(bot, box(0.9, 1.2, 0.3), mat('#5cffe0', 1.6), x, 5.1, 2.8));
  put(bot, cyl(0.2, 0.2, 1.8, 6), mat('#1b2550'), 0, 8.2, 0);
  put(bot, ball(0.7), mat('#ff5d8f', 0.8), 0, 9.4, 0);
  put(bot, box(4, 2.4, 3.4), mat('#ff5d8f'), 0, 1.2, 0);
  const arms = [-1, 1].map((s) => put(bot, box(1, 3.4, 1.2).translate(0, -1.4, 0), mat('#fff6e3'), s * 2.8, 2.2, 0));
  bot.position.y = 3.4;
  a.add(bot);
  // OurDiary: an open diary with floating hearts
  const b = plinth(-3, -24, 'OurDiary', '#ffd23f');
  [-1, 1].forEach((s) => {
    put(b, box(6.4, 0.5, 8.4), mat('#e8483f'), s * 3.1, 6.6, 0, 0.7, 0, s * 0.22);
    put(b, box(6, 0.8, 7.8), mat('#fffaf0'), s * 3, 7.2, 0, 0.7, 0, s * 0.22);
  });
  const h = new THREE.Shape();
  h.moveTo(0, -1);
  h.bezierCurveTo(-2.2, 0.6, -1.2, 2, 0, 0.9);
  h.bezierCurveTo(1.2, 2, 2.2, 0.6, 0, -1);
  const hearts = Array.from({ length: 6 }, () => put(b, new THREE.ExtrudeGeometry(h, { depth: 0.4, bevelEnabled: false }), mat('#ff5d8f', 0.4)));
  // Churn dashboard: living bar chart
  const c = plinth(-26, -19, 'Churn', '#2ee6c5');
  const bars = Array.from({ length: 5 }, (_, i) => put(c, box(1.7, 1, 1.7).translate(0, 0.5, 0), mat(['#2ee6c5', '#4da3ff', '#ffd23f', '#ff8a3d', '#ff5d8f'][i]), -4.4 + i * 2.2, 3.4, 0));
  return (t) => {
    bot.position.y = 3.4 + Math.sin(t * 2) * 0.3;
    bot.rotation.y = Math.sin(t * 0.8) * 0.3;
    arms[1].rotation.z = 2.4 + Math.sin(t * 7) * 0.35;
    arms[0].rotation.z = -0.2;
    eyes.forEach((e) => { e.scale.y = t % 3.4 < 0.14 ? 0.1 : 1; });
    hearts.forEach((m, i) => {
      const k = (t * 0.28 + i / 6) % 1;
      m.position.set(Math.sin(i * 2.4 + t) * 3, 8 + k * 8, 1);
      m.scale.setScalar(Math.sin(k * Math.PI) * 0.8 + 0.01);
    });
    bars.forEach((m, i) => { m.scale.y = 4 + i * 1.1 + Math.sin(t * 1.8 + i * 1.3) * 2; });
  };
}

// 7 -------- Skills: a forest where the lanterns are technologies
function forest(g, station) {
  terrain(g, '#2f8a5a', 16);
  cliffs(g, '#1f6348');
  const spots = Array.from({ length: 95 }, (_, i) => [i % 7 === 0 ? rnd(34, 60) : -rnd(11, 72), rnd(-47, 47), rnd(0.8, 1.9)]);
  instances(g, cyl(0.5, 0.8, 7, 6), mat('#6b3f2a'), spots.length, (o, i) => {
    const [x, z, s] = spots[i];
    o.position.set(x, 2.5 * s - 1, z);
    o.scale.setScalar(s);
  });
  const greens = ['#5fd07a', '#2fae7a', '#a4dd5a', '#1f9070'];
  for (let k = 0; k < 3; k++) {
    instances(g, new THREE.ConeGeometry(4 - k * 0.95, 5, 7), mat('#ffffff'), spots.length, (o, i) => {
      const [x, z, s] = spots[i];
      o.position.set(x, (6.5 + k * 3) * s - 1, z);
      o.scale.setScalar(s);
      o.rotation.y = i + k;
      return greens[(i + (k > 1 ? 1 : 0)) % 4];
    });
  }
  for (let i = 0; i < 12; i++) {
    const x = -rnd(7, 24), z = rnd(-30, 30), s = rnd(0.7, 1.7);
    put(g, cyl(0.35 * s, 0.5 * s, 2 * s, 8), mat('#fff6e3'), x, s - 1, z);
    put(g, new THREE.SphereGeometry(1.4 * s, 10, 6, 0, 7, 0, 1.6), mat(['#ff5d6d', '#ffb03f', '#c77dff'][i % 3], 0.35), x, 1.8 * s - 1, z);
  }
  const all = Object.values(station.lines).flat();
  const tint = ['#ffd23f', '#ff8f6b', '#8ffff0', '#ffb3d9'];
  const lanterns = all.map((label, i) => {
    const map = paint(512, 128, (c, w, hh) => {
      c.fillStyle = tint[i % 4];
      c.beginPath();
      c.roundRect(6, 14, w - 12, hh - 28, 50);
      c.fill();
      c.fillStyle = '#12302a';
      c.font = '800 54px "Figtree Variable", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(label, w / 2, hh / 2 + 3, w - 60);
    });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map }));
    s.scale.set(6.4, 1.6, 1);
    s.userData.p = [-7 - (i % 4) * 4.2, 8.5 + ((i * 5) % 7) * 2, -22 + (i / all.length) * 46];
    g.add(s);
    return s;
  });
  const flies = instances(g, ball(0.16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff59a').multiplyScalar(2.5) }), 130, () => {}, false);
  const fp = Array.from({ length: 130 }, () => [rnd(-45, 16), rnd(0, 18), rnd(-42, 42)]);
  return (t) => {
    lanterns.forEach((s, i) => {
      const [x, y, z] = s.userData.p;
      s.position.set(x, y + Math.sin(t * 0.9 + i) * 0.7, z);
    });
    flies.refresh((o, i) => {
      const [x, y, z] = fp[i];
      o.position.set(x + Math.sin(t * 0.6 + i) * 2, y + Math.sin(t * 0.9 + i * 2) * 1.4, z + Math.cos(t * 0.5 + i) * 2);
    });
  };
}

// 8 -------- Achievements: crystal vault with a trophy
function vault(g) {
  terrain(g, '#5e2352', 22);
  cliffs(g, '#451a42');
  const crystal = new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 0.15, metalness: 0.1, emissive: '#5a2a6a', emissiveIntensity: 0.6 });
  instances(g, new THREE.ConeGeometry(1.4, 9, 6).translate(0, 4, 0), crystal, 80, (o, i) => {
    const s = rnd(0.5, 1.9);
    o.position.set(-rnd(13, 65), -2, rnd(-47, 47));
    o.scale.set(s, s * rnd(0.8, 1.7), s);
    o.rotation.set(rnd(-0.45, 0.45), 0, rnd(-0.45, 0.45));
    return ['#ffd23f', '#ff7ab8', '#8f7dff', '#5ce6ff'][i % 4];
  });
  const gold = new THREE.MeshStandardMaterial({ color: '#ffc933', metalness: 0.4, roughness: 0.28, emissive: '#a05a00', emissiveIntensity: 0.45 });
  const cup = new THREE.Group();
  const pts = [[0, 0], [3, 0], [3, 0.8], [0.9, 1.6], [0.7, 4], [2.4, 5.4], [3.7, 8], [4, 11], [3.6, 11], [3.2, 8], [0, 6]].map(([x, y]) => new THREE.Vector2(x, y));
  put(cup, new THREE.LatheGeometry(pts, 24), gold);
  [-1, 1].forEach((s) => put(cup, new THREE.TorusGeometry(1.8, 0.35, 8, 20), gold, s * 4.2, 8.4, 0));
  cup.position.set(-18, 5, -2);
  g.add(cup);
  put(g, cyl(6, 7, 6, 8), mat('#8a2f6c'), -18, 1.6, -2);
  const medal = (label, z, y, c) => {
    const m = new THREE.Group();
    put(m, cyl(3, 3, 0.6, 28), mat(c), 0, 0, 0, Math.PI / 2);
    put(m, new THREE.TorusGeometry(3, 0.35, 8, 28), gold);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.4), new THREE.MeshBasicMaterial({ map: textTexture(label, '#fff6e3', 512, 256), transparent: true }));
    f.position.z = 0.36;
    m.add(f);
    m.position.set(-15, y, z);
    g.add(m);
    return m;
  };
  const medals = [medal('350+', 14, 11, '#ff8a3d'), medal('GSSoC', -17, 12, '#2f9e78'), medal('Azure', -4, 23, '#2b7de0')];
  return (t) => {
    cup.rotation.y = t * 0.7;
    cup.position.y = 4.8 + Math.sin(t * 1.4) * 0.4;
    medals.forEach((m, i) => { m.rotation.y = 1.05 + Math.sin(t * 0.9 + i * 2) * 0.35; });
  };
}

// 9 -------- Terminus: out of the ground and into the morning
function sky(g) {
  const white = new THREE.MeshStandardMaterial({ color: '#fffaf5', flatShading: true, roughness: 1, emissive: '#ff9a8a', emissiveIntensity: 0.06 });
  const puffs = [];
  for (let i = 0; i < 46; i++) {
    const near = i < 12;
    const cx = near ? rnd(-26, 18) : -rnd(20, 130), cy = near ? rnd(-12, -8) : rnd(-26, 6), cz = rnd(-90, 60);
    for (let k = 0; k < 6; k++) puffs.push([cx + rnd(-8, 8), cy + rnd(-1.5, 2), cz + rnd(-8, 8), rnd(3, 6.5)]);
  }
  for (let k = 0; k < 22; k++) {
    const a = (k / 22) * Math.PI * 2;
    puffs.push([Math.cos(a) * 14, 3 + Math.sin(a) * 14, 54 + rnd(-2, 2), rnd(4.5, 5.5)]);
  }
  instances(g, ball(1, 1), white, puffs.length, (o, i) => {
    o.position.set(...puffs[i]);
    o.scale.setScalar(puffs[i][3]);
    o.scale.y *= 0.75;
  });
  const sun = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshBasicMaterial({ color: '#fff0c2', fog: false }));
  sun.position.set(-190, 22, -110);
  sun.rotation.y = 1.05;
  g.add(sun);
  const sets = [['#ff4f6d', '#fff6e3'], ['#7d5cff', '#ffd23f'], ['#2ee6c5', '#ff8a3d'], ['#2b7de0', '#fff6e3'], ['#ff8a3d', '#ff4f6d']];
  const balloons = [[-24, 17, -10, 1.1], [-38, 22, 18, 1.3], [-62, 30, -34, 1.7], [-18, 26, -36, 0.8], [-72, 18, 8, 1.5]].map(([x, y, z, s], i) => {
    const b = new THREE.Group();
    for (let k = 0; k < 10; k++) {
      put(b, new THREE.SphereGeometry(5, 3, 12, (k / 10) * Math.PI * 2, Math.PI / 5), mat(sets[i][k % 2]), 0, 0, 0).scale.y = 1.15;
    }
    put(b, cyl(1.9, 1, 2.6, 10), mat(sets[i][0]), 0, -5.7, 0);
    put(b, box(1.9, 1.5, 1.9), mat('#8a4b22'), 0, -9, 0);
    [-0.8, 0.8].forEach((a) => put(b, cyl(0.06, 0.06, 2.2, 4), mat('#8a4b22'), a, -7.4, 0));
    b.position.set(x, y, z);
    b.scale.setScalar(s);
    b.userData.y = y;
    g.add(b);
    return b;
  });
  return (t) => balloons.forEach((b, i) => {
    b.position.y = b.userData.y + Math.sin(t * 0.5 + i * 1.4) * 1.6;
    b.rotation.y = t * 0.12 + i;
  });
}

export const BUILDERS = [city, school, circuit, windowsWorld, reef, coins, projects, forest, vault, sky];
