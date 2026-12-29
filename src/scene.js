// Track, tunnels, camera and render loop. Scroll position in, 3D ride out.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { STATIONS } from './data.js';
import { ZONES, BUILDERS } from './worlds.js';
import { createTrain } from './train.js';
import { mat, put, cyl, box, instances, paint, FONT, smooth, lerp, clamp } from './kit.js';

const SPACING = 210;
const HALF = 54; // each stop is open for this far either side of centre; the rest is tunnel
const HEIGHTS = [0, -30, -56, -80, -112, -92, -72, -86, -64, -24];
const COLORS = ['#ff4f6d', ...STATIONS.map((s) => s.color)];

export function createScene(canvas, { calm, onToken }) {
  const small = matchMedia('(max-width: 800px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: small, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let dpr = Math.min(devicePixelRatio, small ? 1.5 : 1.75);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#ff9a76', 40, 200);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 700);

  // ---- track ----
  const stops = HEIGHTS.map((y, i) => new THREE.Vector3(i === 0 ? 0 : (i % 2 ? 26 : -26), y, -SPACING * i));
  const pts = [];
  stops.forEach((p) => [HALF + 14, HALF, 27, 0, -27, -HALF, -HALF - 14].forEach((d) => pts.push(p.clone().add(new THREE.Vector3(0, 0, d)))));
  pts.unshift(new THREE.Vector3(0, 0, 110));
  pts.push(stops.at(-1).clone().add(new THREE.Vector3(-20, 14, -120)), stops.at(-1).clone().add(new THREE.Vector3(-90, 50, -220)));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  curve.arcLengthDivisions = 5000;
  const total = curve.getLength();
  const at = (l, out = new THREE.Vector3()) => curve.getPointAt(clamp(l / total, 0, 1), out);
  const marks = stops.map((s) => { // distance along the track of each stop
    let a = 0, b = total;
    const p = new THREE.Vector3();
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      if (at(m, p).z > s.z) a = m; else b = m;
    }
    return a;
  });

  const UP = new THREE.Vector3(0, 1, 0);
  const offsetCurve = (from, to, right, up, step) => {
    const n = Math.max(4, Math.round((to - from) / step));
    const out = [];
    for (let i = 0; i <= n; i++) {
      const l = lerp(from, to, i / n);
      const p = at(l), dir = at(l + 0.5).sub(at(l - 0.5)).normalize();
      out.push(p.addScaledVector(dir.cross(UP).normalize(), right).addScaledVector(UP, up));
    }
    return new THREE.CatmullRomCurve3(out);
  };
  [-1.35, 1.35].forEach((r) => {
    for (let k = 0; k < 10; k++) { // chunks, so off-screen track is culled
      const a = (total / 10) * k, b = (total / 10) * (k + 1);
      put(scene, new THREE.TubeGeometry(offsetCurve(a, b, r, 0.05, 4), 80, 0.16, 5), mat('#d9d2f0'));
    }
  });
  const sleepers = Math.floor(total / 2.2);
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
  instances(scene, box(4.4, 0.3, 0.7), mat('#4a2f5c'), sleepers, (o, i) => {
    at(i * 2.2, p0);
    at(i * 2.2 + 1, p1);
    o.position.copy(p0).y -= 0.25;
    o.lookAt(p1.setY(p1.y - 0.25));
  });

  // ---- tunnels ----
  const cA = new THREE.Color(), cB = new THREE.Color();
  const rings = [];
  for (let i = 0; i < marks.length - 1; i++) {
    const a = marks[i] + HALF, b = marks[i + 1] - HALF;
    const c = offsetCurve(a, b, 0, 3, 4);
    const shade = new THREE.Color(ZONES[i].ground).lerp(cA.set(ZONES[i + 1].ground), 0.5).multiplyScalar(0.55);
    const m = put(scene, new THREE.TubeGeometry(c, 60, 8.2, 14), new THREE.MeshStandardMaterial({ color: shade, side: THREE.DoubleSide, flatShading: true, roughness: 0.9 }));
    m.castShadow = false;
    for (let l = a + 5; l < b; l += 7) rings.push([l, cA.set(COLORS[i]).lerp(cB.set(COLORS[i + 1]), (l - a) / (b - a)).getHex()]);
    [[a, COLORS[i]], [b, COLORS[i + 1]]].forEach(([l, color]) => {
      const ring = put(scene, new THREE.TorusGeometry(8.7, 1, 10, 40), mat(color, 0.35), 0, 0, 0);
      at(l, ring.position).y += 3;
      ring.lookAt(at(l + 1, p1).setY(p1.y + 3));
    });
  }
  instances(scene, new THREE.TorusGeometry(7.9, 0.16, 6, 36), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.7, 1.7) }), rings.length, (o, i) => {
    at(rings[i][0], o.position).y += 3;
    o.lookAt(at(rings[i][0] + 1, p1).setY(p1.y + 3));
    return rings[i][1];
  }, false);

  // ---- worlds, platform signs, tokens ----
  const tokens = [];
  const tokenGold = new THREE.MeshStandardMaterial({ color: '#ffd23f', metalness: 0.3, roughness: 0.3, emissive: '#ff9d00', emissiveIntensity: 0.7 });
  const worlds = stops.map((p, i) => {
    const g = new THREE.Group();
    g.position.copy(p);
    scene.add(g);
    const tick = BUILDERS[i](g, STATIONS[i - 1]) || (() => {});
    if (i > 0) {
      const s = STATIONS[i - 1];
      put(g, box(5, 1.4, 46), mat('#fff6e3'), -6.2, -0.3, 0);
      put(g, box(0.5, 0.2, 46), mat(s.color, 0.3), -4, 0.45, 0);
      const map = paint(1024, 200, (c, w, h) => {
        c.fillStyle = '#1d1433';
        c.fillRect(0, 0, w, h);
        c.fillStyle = s.color;
        c.fillRect(0, h - 26, w, 26);
        c.fillStyle = '#fff6e3';
        c.font = `84px ${FONT}`;
        c.textAlign = 'center';
        c.fillText(s.name, w / 2, 118, w - 60);
      });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 1.84), new THREE.MeshBasicMaterial({ map }));
      sign.position.set(-7.2, 6.6, 0);
      sign.rotation.y = Math.PI / 2;
      g.add(sign);
      put(g, box(0.3, 2.05, 9.7), mat('#1d1433'), -7.4, 6.6, 0);
      [-4, 4].forEach((z) => put(g, cyl(0.18, 0.18, 6, 8), mat('#1d1433'), -7.4, 3, z));

      const tk = new THREE.Group();
      put(tk, cyl(1.1, 1.1, 0.3, 24), tokenGold, 0, 0, 0, Math.PI / 2);
      put(tk, new THREE.TorusGeometry(1.1, 0.16, 8, 24), mat(s.color, 0.5));
      const hit = new THREE.Mesh(new THREE.SphereGeometry(2.4), new THREE.MeshBasicMaterial({ visible: false }));
      hit.userData.token = i;
      tk.add(hit);
      tk.position.set(1, 9.4 + (i % 3) * 0.6, [-13, -7, 1][i % 3]);
      tk.userData = { got: 0, y: tk.position.y };
      g.add(tk);
      tokens[i] = tk;
    }
    return { g, tick };
  });

  // ---- sky and light ----
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying float h; void main(){ gl_FragColor = vec4(mix(bottom, top, smoothstep(.02,.6,h)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), skyMat);
  dome.renderOrder = -1;
  scene.add(dome);
  const hemi = new THREE.HemisphereLight('#fff', '#888', 1.45);
  const sun = new THREE.DirectionalLight('#fff', 1.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 160 });
  sun.shadow.normalBias = 0.6;
  scene.add(hemi, sun, sun.target);

  const train = createTrain();
  scene.add(train.group);

  // ---- rendering ----
  let composer = null;
  if (!small) {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.28, 0.45, 1.0));
    composer.addPass(new OutputPass());
  }
  let W = 1, H = 1;
  function resize() {
    W = innerWidth;
    H = innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    composer?.setPixelRatio(dpr);
    composer?.setSize(W, H);
    camera.aspect = W / H;
    camera.fov = W < H ? 62 : 50;
    worlds[0].g.userData.name.scale.setScalar(Math.min(1, (W / H) * 0.95));
  }
  addEventListener('resize', resize);
  resize();

  // ---- pointer: look around, tap the passenger, collect tokens ----
  const mouse = new THREE.Vector2(), look = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  addEventListener('pointermove', (e) => mouse.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2));
  const pick = (e) => {
    ray.setFromCamera(new THREE.Vector2((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2), camera);
    const near = Math.round(s);
    const targets = [train.cars[2]];
    if (tokens[near] && !tokens[near].userData.got) targets.push(tokens[near]);
    return ray.intersectObjects(targets, true).find((h) => h.object.userData.rider || h.object.userData.token)?.object.userData;
  };
  const collect = (i) => {
    if (!tokens[i] || tokens[i].userData.got) return;
    tokens[i].userData.got = 0.001;
    train.passenger.flip();
    onToken(i);
  };
  addEventListener('click', (e) => {
    if (e.target.closest?.('a, button, .panel')) return;
    const hit = pick(e);
    if (hit?.token) collect(hit.token);
    else if (hit?.rider) train.passenger.flip();
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') document.body.style.cursor = !e.target.closest?.('.panel, header') && pick(e) ? 'pointer' : '';
  });

  // ---- the ride ----
  let s = 0, goal = 0, speed = 0, lastL = marks[0], time = 0;
  let sides = [];
  const P = new THREE.Vector3(), cam = new THREE.Vector3(), aim = new THREE.Vector3(), v = new THREE.Vector3();
  const mix = (target, a, b, k) => target.set(a).lerp(cB.set(b), k);

  function frame(dt) {
    if (!calm) time += dt;
    const t = time;
    s += (goal - s) * (1 - Math.exp(-3.2 * dt));
    const i = Math.min(marks.length - 2, Math.floor(s)), f = s - i;
    const eased = lerp(f, THREE.MathUtils.smootherstep(f, 0, 1), 0.88);
    const L = lerp(marks[i], marks[i + 1], eased);
    speed = lerp(speed, clamp(Math.abs(L - lastL) / dt / 90, 0, 1), 1 - Math.exp(-5 * dt));
    lastL = L;

    const zone = smooth(0.4, 0.6, eased);
    const a = ZONES[i], b = ZONES[i + 1];
    const near = eased < 0.5 ? i : i + 1;
    const away = Math.abs(L - marks[near]);
    const stop = 1 - smooth(near ? 8 : 0, near ? 46 : 60, away);
    const inTunnel = smooth(HALF - 6, HALF + 4, away);

    worlds.forEach((w, k) => {
      w.g.visible = k === near || (Math.abs(k - s) < 1 && Math.abs(L - marks[k]) < 125);
      if (w.g.visible) w.tick(t);
    });
    tokens.forEach((tk, k) => {
      const u = tk.userData;
      if (u.got) u.got = Math.min(1, u.got + dt * 1.5);
      tk.visible = u.got < 1;
      tk.rotation.y = t * 2 + u.got * 14;
      tk.position.y = u.y + Math.sin(t * 2 + k) * 0.4 + u.got * 7;
      tk.scale.setScalar(1 - u.got * 0.9);
    });

    mix(scene.fog.color, a.bottom, b.bottom, zone);
    scene.fog.near = lerp(a.near, b.near, zone);
    scene.fog.far = lerp(a.far, b.far, zone);
    skyMat.uniforms.bottom.value.copy(scene.fog.color);
    mix(skyMat.uniforms.top.value, a.top, b.top, zone);
    mix(hemi.color, a.sun, b.sun, zone);
    mix(hemi.groundColor, a.ground, b.ground, zone);
    mix(sun.color, a.sun, b.sun, zone);
    mix(train.stripe.color, COLORS[i], COLORS[i + 1], zone);

    at(L, P);
    train.place(at, L, t, speed);
    const facing = Math.atan2(camera.position.x - P.x, camera.position.z - P.z) - Math.PI;
    train.passenger.update(t, dt, speed, near ? stop : 0, inTunnel, facing < -Math.PI ? facing + 2 * Math.PI : facing);

    // chase camera behind the train, swinging out to a wide shot at each stop
    at(L - 27, cam);
    at(L + 16, aim);
    v.copy(aim).sub(cam).normalize(); // lift square to the slope so the train never blocks the view
    const lift = v.clone().multiplyScalar(-v.y).add(UP).normalize();
    cam.addScaledVector(lift, 7.8).x += 2.4;
    aim.addScaledVector(lift, 3.6);
    const z = ZONES[near];
    const wide = W < H ? 1.5 : near && near % 2 === 0 ? 1.14 : 1;
    cam.lerp(v.set(P.x + z.cam[0] * wide, P.y + z.cam[1] * wide, P.z + z.cam[2] * wide), stop);
    aim.lerp(v.set(P.x + z.look[0], P.y + z.look[1] + (near ? 2.2 : 0), P.z + z.look[2] + (W < H && near ? 3.5 : 0)), stop);
    look.lerp(mouse, 1 - Math.exp(-3 * dt));
    if (!calm) {
      const shake = speed * 0.09;
      cam.x += Math.sin(t * 23) * shake;
      cam.y += Math.sin(t * 31) * shake + look.y * 1.2 * stop;
      aim.y += look.y * 1.5;
      aim.z -= look.x * 2.5 * stop;
      aim.x += look.x * 2 * (1 - stop);
    }
    camera.position.copy(cam);
    camera.lookAt(aim);
    camera.rotateZ(-look.x * 0.02);
    // slide the shot sideways (or up on phones) so the panel never covers the train
    const side = near ? sides[near] || 0 : 0;
    const shift = stop * (near ? 1 : 0);
    camera.setViewOffset(W, H, W > 800 ? side * W * (side > 0 ? 0.13 : 0.18) * shift : 0, W > 800 ? 0 : H * 0.27 * shift, W, H);

    dome.position.copy(camera.position);
    sun.position.copy(P).add(v.set(34, 62, 26));
    sun.target.position.copy(P);
    if (composer) composer.render(dt); else renderer.render(scene, camera);
    return { s, speed, near };
  }

  // Step quality down once or twice if the machine is struggling.
  let slow = 0;
  function watch(dt) {
    slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 1);
    if (slow < 50) return;
    slow = 0;
    if (dpr > 1) dpr = 1;
    else if (composer) composer = null;
    else if (renderer.shadowMap.enabled) {
      renderer.shadowMap.enabled = false;
      sun.castShadow = false;
    } else return;
    resize();
  }

  return {
    frame, watch, collect,
    setGoal(x) { goal = x; },
    setSides(x) { sides = x; },
    jump(x) { goal = s = x; },
  };
}
