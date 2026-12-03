/**
 * The targeting pod's live pictures: the fuel depot of the GBU-12 and pod procedures, before and after the hit, and
 * an aircraft in the air-to-air mode. World unit: feet. The depot's layout and the pod's projection are in
 * `data/cockpit/f16c/tgp-scene.ts`; vehicles are their real size.
 */
import * as THREE from 'three';
import type { Sensor, WorldSpec } from '../../data/cockpit/world';
import { BUILDINGS, FIELDS, GLASS, TARGET, TREES, VEHICLES, WALL } from '../../data/cockpit/f16c/tgp-scene';
import { addSolid, box as cuboid } from './kit';
import { look, shade } from './looks';
import { block, fighter, trees, uaz, ural } from './models';
import { FT_PER_M, empty, frame, lit, once, painter, place, puff, seeded, shadows, v3, type Box, type P, type Shot } from './scenery';

type Spec<K extends WorldSpec['k']> = Extract<WorldSpec, { k: K }>;
const FT_NM = 6076.12;
/** The box of the slot is in glass mm: how many of them make a unit of tangent at the pod's field of view. */
const focal = (fov: number) => ((2 * GLASS) / fov) * (180 / Math.PI);

/* ------------------------------------------------------------------ the depot */

const depot = once(key => {
  const [sensor, state] = key.split('/') as [Sensor, string];
  const g = (hex: string) => shade(sensor, parseInt(hex.slice(1), 16));
  const { scene, sun } = lit();
  const pod = look(sensor), ground = painter(), hit = state !== 'none';
  ground.rect(-90000, -90000, 90000, 90000, g('#3c3c38'), 0);
  for (const [x, y, w, h, fill] of FIELDS) ground.rect(x, y, x + w, y + h, g(fill), 1);
  const road = (line: P[], w: number, fill: string, layer = 2) => ground.strip(line, w, g(fill), layer, false);
  road([[-90000, -140], [90000, -140]], 26, '#6c6c66'); road([[-90000, -140], [90000, -140]], 1.2, '#8c8c86', 3);
  road([[-760, -9000], [-760, 9000]], 22, '#686862');
  road([[20, -140], [20, -8]], 12, '#56564f');
  road([[290, -150], [290, 420]], 9, '#2e2e2b');
  ground.rect(WALL[0], WALL[2], WALL[1], WALL[3], g('#5a5a55'), 4);
  ground.rect(-24, 0, 110, 90, g('#64645e'), 5);
  const wall = (x: number, y: number, l: number, w: number) => addSolid(scene, cuboid(l, 6, w, x, 3, -y), pod.paint(0x7a7a74), pod.edges);
  const [x0, x1, y0, y1] = WALL, gate = 14;
  wall((x0 + x1) / 2, y1, x1 - x0, 2);
  wall((x0 + 20 - gate) / 2, y0, 20 - gate - x0, 2); wall((x1 + 20 + gate) / 2, y0, x1 - 20 - gate, 2);
  wall(x0, (y0 + y1) / 2, 2, y1 - y0); wall(x1, (y0 + y1) / 2, 2, y1 - y0);
  for (const b of BUILDINGS) place(scene, block(pod, b.x1 - b.x0, b.y1 - b.y0, b.h, { wall: 0x66665f, roof: 0x74746e }), [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], 90);
  scene.add(trees(pod, TREES.map(([x, y, r]) => ({ x, y: 0, z: -y, r, color: g('#2a2a27') }))));
  for (const v of VEHICLES) {
    if (v.target && hit) continue;
    place(scene, v.kind === 'car' ? uaz(pod) : ural(pod, v.kind === 'bowser' ? 'bowser' : 'cargo'), v.at, v.heading, FT_PER_M);
  }
  const plume = new THREE.Group();
  if (hit) {
    // The crater and the bowser's burning wreck.
    const [tx, ty] = TARGET;
    ground.disc([tx, ty], 24, g('#2c2c29'), 6); ground.disc([tx, ty], 15, g('#1f1f1d'), 7);
    const rand = seeded(5);
    for (let i = 0; i < 11; i++) {
      const piece = addSolid(scene, cuboid(2 + rand() * 6, 0.6 + rand() * 2, 1 + rand() * 4, 0, 0, 0), pod.mat(i % 3 ? 'dark' : 'warm'), pod.edges);
      piece.position.copy(v3(tx + (rand() - 0.5) * 38, ty + (rand() - 0.5) * 26, 1));
      piece.rotation.set(rand(), rand() * 3, rand() * 0.6);
    }
    for (const [dx, dy, r] of [[-16, -8, 3], [4, 12, 2.5], [22, -2, 3.5], [-5, 16, 2], [14, -10, 2]]) ground.disc([tx + dx, ty + dy], r, shade(sensor, 0xb8b8b2), 8);
  }
  scene.add(ground.build(), plume);
  shadows(scene, sun, 320);
  const camera = new THREE.PerspectiveCamera();
  scene.add(camera);
  // The blast washes the whole picture out before it clears to the fire.
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(1e4, 1e4), new THREE.MeshBasicMaterial({ color: shade(sensor, 0xffffff), transparent: true, depthTest: false, depthWrite: false }));
  wash.position.z = -200;
  wash.renderOrder = 1000;
  camera.add(wash);
  return { scene, camera, plume, wash };
});

function depotShot(s: Spec<'depot'>, box: Box): Shot {
  const w = depot(`${s.sensor}/${s.aftermath}`);
  w.camera.position.copy(v3(...s.jet));
  w.camera.lookAt(v3(...s.aim));
  frame(w.camera, focal(s.fov), box, 100, 500000);
  empty(w.plume);
  w.wash.visible = s.aftermath === 'blast';
  (w.wash.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - s.since * 0.8);
  if (s.aftermath === 'burning') {
    const [tx, ty] = TARGET, k = Math.max(0.4, 1 - s.since / 40);
    puff(w.plume, v3(tx, ty, 5), 9 * k, shade(s.sensor, 0xf2f2ee), 1);
    puff(w.plume, v3(tx + 3, ty + 2, 14), 5 * k, shade(s.sensor, 0xffffff), 1);
    puff(w.plume, v3(tx - 8, ty - 3, 6), 4 * k, shade(s.sensor, 0xdcdcd6), 1);
    const spread = 1 + s.since * 0.2, fade = Math.max(0.08, 0.5 - s.since / 40);
    for (let i = 0; i < 9; i++) {
      const up = 22 + i * 16;
      puff(w.plume, v3(tx + 6 + (i + s.since * 0.5) * 6 * spread + Math.cos(i * 2.2) * 6, ty + (i + s.since * 0.3) * 3 + Math.sin(i * 1.7) * 7, up), (7 + i * 2.6) * Math.min(2.4, spread), shade(s.sensor, 0x9c9c96), fade);
    }
  }
  return w;
}

/* ------------------------------------------------------------------ air to air */

const sky = once(key => {
  const sensor = key as Sensor;
  const { scene } = lit();
  scene.background = new THREE.Color(shade(sensor, 0x2a2a28));
  const pod = look(sensor), jet = fighter(pod), trail = new THREE.Group();
  const behind = new THREE.Group(), camera = new THREE.PerspectiveCamera();
  scene.add(jet, trail, behind, camera);
  return { scene, camera, jet, trail, behind, pod, sensor };
});

function airShot(s: Spec<'air'>, box: Box): Shot {
  const w = sky(s.sensor), f = focal(s.fov), range = s.range * FT_NM, [ax, ay] = s.at;
  const at = (x: number, y: number, d: number) => new THREE.Vector3((x / f) * d, (-y / f) * d, -d);
  frame(w.camera, f, box, 100, 4e6);
  // The haze layer low in the picture.
  empty(w.behind);
  const band = (y: number, h: number, color: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry((box[2] / f) * range * 6, (h / f) * range * 3), new THREE.MeshBasicMaterial({ color: shade(w.sensor, color) }));
    m.position.copy(at(0, y + h / 2, range * 3));
    w.behind.add(m);
  };
  band(ay + 20, 5, 0x33332f); band(ay + 25, 300, 0x383835);
  // Drawn at least 5 mm across the glass, so it can be made out in WIDE.
  const span = (48 / range) * f, size = FT_PER_M * Math.max(1, 5 / span);
  w.jet.position.copy(at(ax, ay, range));
  w.jet.rotation.set(0.12, -2.25, 0.08, 'YXZ');
  w.jet.scale.setScalar(size);
  w.jet.updateMatrixWorld();
  empty(w.trail);
  for (const z of [-1.15, 1.15]) {
    const from = w.jet.localToWorld(new THREE.Vector3(-11, -0.45, z)), along = new THREE.Vector3(-1, 0, 0).applyQuaternion(w.jet.quaternion);
    const length = 190 * size, g = new THREE.CylinderGeometry(1.8 * size, 0.35 * size, length, 8, 1, true);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: shade(w.sensor, 0xb4b4ae), transparent: true, opacity: 0.3, depthWrite: false }));
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), along);
    m.position.copy(from).addScaledVector(along, length / 2);
    w.trail.add(m);
  }
  return w;
}

export const podWorld = (s: Spec<'depot' | 'air'>, box: Box) => s.k === 'depot' ? depotShot(s, box) : airShot(s, box);
