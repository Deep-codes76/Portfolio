// The train, and the passenger who refuses to sit inside it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mat, put, box, cyl, ball, lerp, clamp } from './kit.js';

const GAP = 9.4;

function car(stripe, front) {
  const g = new THREE.Group();
  put(g, new RoundedBoxGeometry(4.2, 3.8, 8.6, 4, 0.8), stripe.body, 0, 2.7, 0);
  put(g, box(4.28, 0.7, 7.6), stripe.mat, 0, 1.75, 0);
  put(g, new RoundedBoxGeometry(3, 0.5, 6.4, 2, 0.2), mat('#cfc5e6'), 0, 4.7, 0);
  const glass = mat('#ffdf8f', 0.75);
  for (let i = 0; i < 3; i++) put(g, box(4.3, 1.25, 1.7), glass, 0, 3.2, -2.5 + i * 2.5);
  put(g, box(3.4, 0.9, 7), mat('#2a1d4a'), 0, 0.65, 0);
  [-2.6, 2.6].forEach((z) => put(g, cyl(0.6, 0.6, 3.6, 12), mat('#1b1233'), 0, 0.45, z, 0, 0, Math.PI / 2));
  if (front) {
    put(g, box(3.2, 1.5, 0.3), mat('#2a1d4a'), 0, 3.25, 4.25);
    [-1.3, 1.3].forEach((x) => put(g, ball(0.36, 2), mat('#fff3b8', 2.2), x, 1.7, 4.3));
  }
  return g;
}

function rider() {
  const root = new THREE.Group();
  const g = new THREE.Group();
  root.add(g);
  const skin = mat('#c98a5e'), hoodie = mat('#ff4f6d'), jeans = mat('#2b3a8c'), hair = mat('#1d1220');
  const limb = (geo, m, x, y) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    put(pivot, geo, m);
    g.add(pivot);
    return pivot;
  };
  const legs = [-0.32, 0.32].map((x) => limb(box(0.42, 1.2, 0.46).translate(0, -0.6, 0), jeans, x, 1.3));
  legs.forEach((l) => put(l, box(0.48, 0.3, 0.8), mat('#fff6e3'), 0, -1.2, 0.12));
  put(g, new RoundedBoxGeometry(1.25, 1.35, 0.8, 2, 0.25), hoodie, 0, 1.9, 0);
  put(g, new RoundedBoxGeometry(0.9, 0.9, 0.4, 2, 0.15), mat('#ffd23f'), 0, 1.95, -0.5); // backpack
  const arms = [-0.78, 0.78].map((x) => limb(box(0.36, 1.15, 0.4).translate(0, -0.5, 0), hoodie, x, 2.4));
  arms.forEach((a) => put(a, ball(0.22), skin, 0, -1.15, 0));
  const head = new THREE.Group();
  head.position.y = 2.6;
  g.add(head);
  put(head, new RoundedBoxGeometry(1.05, 1.05, 1, 3, 0.35), skin, 0, 0.52, 0);
  put(head, new RoundedBoxGeometry(1.16, 0.5, 1.12, 2, 0.2), hair, 0, 1, -0.05);
  put(head, box(1.12, 0.7, 0.3), hair, 0, 0.7, -0.45);
  [-0.22, 0.22].forEach((x) => put(head, box(0.12, 0.2, 0.06), hair, x, 0.52, 0.5));
  put(head, box(0.3, 0.07, 0.06), mat('#fff6e3'), 0, 0.26, 0.5);
  [-0.6, 0.6].forEach((x) => put(head, cyl(0.26, 0.26, 0.2, 12), mat('#2ee6c5'), x, 0.55, 0, 0, 0, Math.PI / 2));
  put(head, new THREE.TorusGeometry(0.66, 0.07, 6, 16, Math.PI), mat('#2ee6c5'), 0, 0.6, 0);
  put(g, cyl(0.52, 0.56, 0.3, 10), mat('#ffd23f'), 0, 2.62, 0);
  const scarf = Array.from({ length: 9 }, (_, i) => put(g, box(0.44, 0.1, 0.46), mat(i % 2 ? '#fff6e3' : '#ffd23f')));
  let jump = 1;
  let turn = 0;
  root.traverse((o) => { if (o.isMesh) o.userData.rider = true; });
  return {
    root,
    flip() { if (jump >= 1) jump = 0; },
    // calm: 0 riding, 1 at a station. duck: 0 to 1 inside a tunnel.
    update(t, dt, speed, calm, duck, facing) {
      jump = Math.min(1, jump + dt * 1.25);
      const air = Math.sin(jump * Math.PI);
      turn = lerp(turn, facing * calm, 1 - Math.exp(-6 * dt));
      g.rotation.set(jump < 1 ? jump * Math.PI * 2 : speed * 0.18, turn, 0);
      const crouch = duck * 0.4 * (1 - calm);
      g.position.y = air * 3.2 - crouch;
      legs[0].rotation.x = -0.5 * speed - crouch * 1.6;
      legs[1].rotation.x = 0.4 * speed + crouch * 1.4;
      const wobble = Math.sin(t * 9) * 0.12 * speed;
      arms[0].rotation.set(0, 0, lerp(-1.35 * speed - 0.12, -0.15, calm) + wobble);
      arms[1].rotation.set(0, 0, lerp(1.35 * speed + 0.12, 2.6 + Math.sin(t * 7) * 0.4, calm) + wobble);
      head.rotation.z = Math.sin(t * 2.2) * 0.07;
      const flow = clamp(speed * 1.4 + 0.12, 0, 1);
      scarf.forEach((s, i) => {
        const wave = Math.sin(t * 10 - i * 0.8) * 0.05 * i * flow;
        s.rotation.x = lerp(1.5, 0, flow);
        s.position.set(0.25 + Math.sin(t * 6 - i * 0.6) * 0.03 * i, 2.6 - i * 0.3 * (1 - flow) + wave, -0.55 - i * lerp(0.05, 0.38, flow));
      });
    },
  };
}

export function createTrain() {
  const group = new THREE.Group();
  const stripe = { body: mat('#fff6e3'), mat: new THREE.MeshStandardMaterial({ color: '#ffb000', roughness: 0.6 }) };
  const cars = [car(stripe, true), car(stripe, false), car(stripe, false)];
  cars.forEach((c) => group.add(c));
  const passenger = rider();
  passenger.root.position.set(0, 4.95, -0.6);
  passenger.root.scale.setScalar(1.15);
  cars[2].add(passenger.root);
  const ahead = new THREE.Vector3();
  return {
    group, cars, passenger, stripe: stripe.mat,
    place(at, L, t, speed) {
      cars.forEach((c, i) => {
        const l = L + (1 - i) * GAP;
        at(l, c.position);
        c.position.y += 0.35 + Math.sin(t * 17 + i * 2) * 0.05 * speed;
        c.lookAt(at(l + 1.5, ahead).setY(ahead.y + 0.35));
      });
    },
  };
}
