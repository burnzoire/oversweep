/**
 * Models for the outside views, built from plain untextured solids: approximations for recognising a vehicle from the
 * cockpit in the simulator, not engineering drawings. Each is in metres, x forward, y up, z to the right, standing on
 * y = 0 about its middle.
 *
 * Overall sizes (public figures): Ural-4320 7.37 x 2.5 x 2.87;
 * T-72B hull 6.95 x 3.59, 2.23 to the turret roof, 9.53 with the gun; BMP-2 6.72 x 3.15 x 2.45. The other vehicles'
 * sizes are approximate. All shapes between those dimensions are drawn by eye.
 */
import * as THREE from 'three';
import { addSolid, box, drum, loft, mirrored, prism, section } from './kit';
import type { Look, Role } from './looks';

function parts(look: Look) {
  const root = new THREE.Group();
  const add = (g: THREE.BufferGeometry, role: Role, parent: THREE.Object3D = root, edges = true) => addSolid(parent, g, look.mat(role), edges ? look.edges : undefined);
  return { root, add };
}
type Add = ReturnType<typeof parts>['add'];

/** Road wheels in pairs: a tyre and a hub, at each station along x. */
function wheels(add: Add, xs: number[], r: number, track: number, width: number) {
  for (const x of xs) for (const side of [1, -1]) {
    add(drum(r, width, 'z', x, r, side * track, 18), 'tyre');
    add(drum(r * 0.5, width + 0.04, 'z', x, r, side * track, 10), 'trim', undefined, false);
    add(drum(r * 0.14, width + 0.1, 'z', x, r, side * track, 8), 'dark', undefined, false);
  }
}

export type UralBody = 'cargo' | 'bowser' | 'fire';
/** Ural-4320 six-wheeler: the long bonnet and flat grille, the cab behind it, and a tilted cargo bed, fuel tank or fire body. */
export function ural(look: Look, body: UralBody = 'cargo') {
  const { root, add } = parts(look);
  const paint: Role = body === 'fire' ? 'red' : 'paint';
  wheels(add, [2.45, -1.05, -2.45], 0.61, 1.04, 0.4);
  add(box(6.7, 0.28, 0.9, -0.15, 1.0), 'dark');
  add(box(0.22, 0.3, 2.46, 3.57, 0.92), 'dark');
  add(box(0.12, 0.26, 2.2, -3.62, 1.0), 'dark');
  // Bonnet, narrowing to the grille, with its slats and the headlamps beside it.
  add(prism([[1.98, 1.15], [3.42, 1.15], [3.42, 1.84], [3.28, 1.96], [1.98, 2.06]], 1.34), paint);
  for (let i = -4; i <= 4; i++) add(box(0.03, 0.56, 0.05, 3.44, 1.52, i * 0.135), 'dark', undefined, false);
  for (const side of [1, -1]) {
    // Flat-topped mudguards arching over the front wheels.
    add(prism([[1.6, 0.95], [1.95, 1.42], [2.95, 1.42], [3.42, 1.05], [3.42, 1.2], [3.0, 1.58], [1.9, 1.58], [1.6, 1.2]], 0.52), paint).position.z = side * 0.98;
    add(drum(0.13, 0.1, 'x', 3.43, 1.32, side * 0.92, 12), 'metal', undefined, false);
    add(box(1.2, 0.07, 0.34, 1.25, 0.72, side * 1.06), 'dark');
  }
  // Cab: doors, a two-pane windscreen leaning back and side windows.
  add(prism([[0.55, 1.12], [2.0, 1.12], [2.0, 2.04], [1.86, 2.56], [1.72, 2.64], [0.62, 2.64], [0.55, 2.56]], 2.36), paint);
  for (const side of [1, -1]) {
    add(box(0.05, 0.42, 0.98, 0, 0, 0).rotateZ(0.262).translate(1.945, 2.31, side * 0.54), 'glass', undefined, false);
    add(box(0.72, 0.42, 0.03, 1.3, 2.28, side * 1.19), 'glass', undefined, false);
    add(box(0.04, 0.34, 0.2, 2.16, 2.18, side * 1.33), 'dark', undefined, false);
  }
  add(drum(0.1, 1.2, 'y', 0.45, 2.1, 1.0, 10), 'dark', undefined, false);
  add(drum(0.1, 0.35, 'y', 0.45, 1.4, 1.0, 10), 'hot', undefined, false);
  add(box(0.9, 0.05, 1.0, 2.6, 2.04), 'warm', undefined, false);
  // Spare wheel stood behind the cab.
  add(drum(0.58, 0.34, 'x', 0.28, 1.75, -0.45, 18), 'tyre');
  add(drum(0.26, 0.36, 'x', 0.28, 1.75, -0.45, 10), 'trim', undefined, false);

  if (body === 'cargo') {
    add(box(3.75, 0.14, 2.46, -1.78, 1.42), 'trim');
    add(box(3.75, 0.5, 2.48, -1.78, 1.74), paint);
    // The canvas tilt: a rounded section run along the bed.
    const arch: [number, number][] = [[-1.22, 1.99], [-1.22, 2.5], [-1.04, 2.72], [-0.62, 2.85], [0, 2.88], [0.62, 2.85], [1.04, 2.72], [1.22, 2.5], [1.22, 1.99]];
    const g = prism(arch, 3.66);
    g.rotateY(Math.PI / 2).translate(-1.8, 0, 0);
    add(g, 'canvas');
    for (const x of [-0.9, -1.8, -2.7]) add(box(0.05, 0.84, 2.47, x, 2.4), 'trim', undefined, false).scale.z = 1.002;
  } else if (body === 'bowser') {
    add(box(3.7, 0.16, 2.2, -1.75, 1.28), 'dark');
    const tank = new THREE.CylinderGeometry(0.74, 0.74, 3.5, 24);
    tank.rotateZ(Math.PI / 2);
    tank.scale(1, 1, 1.52);
    tank.translate(-1.8, 2.1, 0);
    add(tank, 'warm');
    for (const x of [-0.05, -3.55]) {
      const cap = new THREE.SphereGeometry(0.74, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
      cap.rotateZ(x < -1 ? Math.PI / 2 : -Math.PI / 2);
      cap.scale(0.22, 1, 1.52);
      cap.translate(x, 2.1, 0);
      add(cap, 'warm', undefined, false);
    }
    for (const x of [-0.9, -2.2]) add(drum(0.26, 0.16, 'y', x, 2.88, 0, 14), 'metal');
    add(box(3.1, 0.05, 0.5, -1.75, 2.86), 'trim');
    for (const side of [1, -1]) add(box(1.1, 0.46, 0.34, -1.8, 1.55, side * 1.08), paint);
    add(box(0.5, 0.6, 1.9, -3.5, 1.6), paint);
  } else {
    add(box(3.8, 1.35, 2.46, -1.76, 2.02), paint);
    add(box(3.82, 0.08, 2.48, -1.76, 1.62), 'white', undefined, false);
    for (const x of [-0.45, -1.4, -2.35, -3.15]) for (const side of [1, -1]) add(box(0.7, 0.72, 0.04, x, 2.12, side * 1.235), 'metal');
    for (const side of [1, -1]) add(box(3.9, 0.08, 0.08, -1.7, 2.9, side * 0.4), 'metal', undefined, false);
    for (let i = 0; i < 9; i++) add(box(0.06, 0.05, 0.8, 0.15 - i * 0.45, 2.9, 0), 'metal', undefined, false);
    add(drum(0.12, 0.7, 'x', 1.0, 2.82, 0, 10), 'metal');
  }
  return root;
}

/** UAZ-469 light utility vehicle (a runway inspection car), about 4.0 x 1.8 x 2.0. */
export function uaz(look: Look) {
  const { root, add } = parts(look);
  wheels(add, [1.2, -1.18], 0.4, 0.74, 0.26);
  add(prism([[-1.98, 0.55], [1.98, 0.55], [1.98, 1.12], [0.8, 1.22], [-1.98, 1.22]], 1.7), 'yellow');
  add(prism([[-1.9, 1.22], [0.78, 1.22], [0.55, 1.94], [-1.86, 1.98]], 1.66), 'canvas');
  for (const side of [1, -1]) {
    for (const x of [-0.05, -0.95]) add(box(0.7, 0.4, 0.03, x, 1.6, side * 0.84), 'glass', undefined, false);
    add(drum(0.1, 0.08, 'x', 1.99, 0.95, side * 0.55, 10), 'white', undefined, false);
  }
  add(box(0.04, 0.4, 1.4, 0, 0, 0).rotateZ(0.32).translate(0.7, 1.58, 0), 'glass', undefined, false);
  add(box(0.18, 0.14, 0.6, -0.5, 2.04), 'yellow');
  add(box(0.8, 0.1, 0.9, 1.4, 1.2), 'hot', undefined, false);
  return root;
}

/** Track runs for an armoured vehicle: the belt's side outline each side, with road wheels, sprocket and idler on it. */
function tracks(add: Add, length: number, halfWidth: number, beltWidth: number, height: number, roadWheels: number) {
  const a = length / 2;
  for (const side of [1, -1]) {
    const z = side * (halfWidth - beltWidth / 2);
    add(prism([[-a + 0.55, 0], [a - 0.65, 0], [a, height * 0.62], [a - 0.2, height], [-a + 0.15, height], [-a, height * 0.6]], beltWidth), 'dark').position.z = z;
    for (let i = 0; i < roadWheels; i++) {
      const x = -a + 0.85 + i * (length - 1.8) / (roadWheels - 1);
      add(drum(height * 0.37, 0.06, 'z', x, height * 0.4, side * (halfWidth + 0.01), 14), 'tyre');
      add(drum(height * 0.14, 0.1, 'z', x, height * 0.4, side * (halfWidth + 0.01), 8), 'paint', undefined, false);
    }
    for (const x of [-a + 0.3, a - 0.3]) add(drum(height * 0.22, 0.08, 'z', x, height * 0.66, side * (halfWidth + 0.01), 10), 'trim');
  }
}

/** A domed turret: a lathe profile, squashed into an oval. */
function dome(profile: [number, number][], sx: number, sz: number, sides = 18) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides);
  g.scale(sx, 1, sz);
  return g;
}

/** T-72B: low sloped hull, rounded cast turret set mid-length and the long 125 mm gun with its fume extractor. */
export function t72(look: Look, turretYaw = 0) {
  const { root, add } = parts(look);
  tracks(add, 6.7, 1.7, 0.58, 0.9, 6);
  add(prism([[-3.35, 0.45], [2.75, 0.45], [3.45, 0.95], [2.1, 1.42], [-3.2, 1.42], [-3.47, 1.15]], 2.3), 'paint');
  for (const side of [1, -1]) add(box(6.5, 0.07, 0.66, -0.05, 1.08, side * 1.47), 'trim');
  add(box(1.75, 0.09, 2.2, -2.2, 1.46), 'hot');
  for (let i = 0; i < 5; i++) add(box(0.09, 0.03, 1.9, -1.6 - i * 0.3, 1.52), 'dark', undefined, false);
  for (const side of [1, -1]) add(drum(0.28, 1.0, 'z', -3.62, 1.3, side * 0.62, 12), 'trim');
  add(box(1.0, 0.2, 0.34, -1.9, 1.3, -1.52), 'hot', undefined, false);
  const turret = new THREE.Group();
  turret.position.set(0.15, 1.42, 0);
  turret.rotation.y = turretYaw;
  root.add(turret);
  add(dome([[1.38, 0], [1.34, 0.2], [1.12, 0.46], [0.72, 0.62], [0.3, 0.68], [0, 0.69]], 1.12, 0.96), 'paint', turret);
  for (const side of [1, -1]) add(box(0.9, 0.3, 0.45, 0.85, 0.26, side * 0.78), 'paint', turret).rotation.y = side * 0.5;
  add(drum(0.28, 0.22, 'y', -0.3, 0.75, -0.42, 12), 'trim', turret);
  add(drum(0.2, 0.16, 'y', -0.1, 0.72, 0.45, 10), 'trim', turret);
  add(box(0.7, 0.24, 1.4, -1.38, 0.26, 0), 'trim', turret);
  add(box(0.5, 0.4, 0.5, 1.4, 0.28, 0), 'trim', turret);
  add(drum(0.11, 4.8, 'x', 3.9, 0.3, 0, 12), 'paint', turret);
  add(drum(0.17, 0.7, 'x', 4.15, 0.3, 0, 12), 'trim', turret);
  add(drum(0.04, 0.9, 'x', 0.15, 0.92, 0.45, 6), 'dark', turret, false);
  return root;
}

/** BMP-2: the wedge bow and long flat hull, a small two-man turret with the thin 30 mm gun and a missile tube on top. */
export function bmp2(look: Look) {
  const { root, add } = parts(look);
  tracks(add, 6.4, 1.575, 0.36, 0.82, 6);
  add(prism([[-3.3, 0.45], [2.4, 0.45], [3.36, 1.12], [1.35, 1.68], [-3.2, 1.7], [-3.36, 1.5]], 2.5), 'paint');
  for (const side of [1, -1]) add(prism([[-3.25, 0.98], [2.9, 0.98], [3.2, 1.16], [1.35, 1.6], [-3.2, 1.62]], 0.34), 'trim').position.z = side * 1.4;
  add(box(1.5, 0.07, 1.0, 1.55, 1.68, 0.55), 'hot');
  for (const side of [1, -1]) add(box(0.06, 0.85, 0.85, -3.36, 1.05, side * 0.5), 'trim');
  for (const x of [-1.4, -2.1, -2.8]) for (const side of [1, -1]) add(drum(0.2, 0.08, 'y', x, 1.74, side * 0.55, 10), 'trim');
  add(dome([[1.0, 0], [0.82, 0.38], [0.55, 0.48], [0, 0.5]], 1.05, 1.0, 12).translate(-0.25, 1.7, 0), 'paint');
  add(drum(0.06, 2.9, 'x', 1.85, 1.98, 0, 8), 'dark');
  add(drum(0.11, 0.55, 'x', 0.65, 1.98, 0, 8), 'trim');
  add(drum(0.1, 1.15, 'x', -0.3, 2.34, -0.25, 10), 'trim');
  return root;
}

export type Sam = 'sa6-launcher' | 'sa6-radar' | 'sa11';
/** The tracked SAM vehicles of the targeting pod pictures: SA-6's three-rail launcher and radar, and the SA-11 launcher. */
export function sam(look: Look, kind: Sam) {
  const { root, add } = parts(look);
  const big = kind === 'sa11';
  tracks(add, big ? 8.6 : 6.8, 1.6, 0.45, 0.85, 6);
  const a = big ? 4.4 : 3.5;
  add(prism([[-a, 0.5], [a - 0.5, 0.5], [a, 1.1], [a - 0.7, 1.75], [-a, 1.75]], 2.9), 'paint');
  add(box(1.5, 0.12, 2.2, -a + 0.9, 1.82), 'hot');
  const turn = new THREE.Group();
  turn.position.set(-0.3, 1.75, 0);
  root.add(turn);
  const missile = (len: number, r: number, z: number, y: number) => {
    const m = new THREE.Group();
    m.position.set(0, y, z);
    m.rotation.z = 0.3;
    turn.add(m);
    add(drum(r, len, 'x', 0, 0, 0, 10), 'white', m);
    const nose = new THREE.ConeGeometry(r, r * 5, 10);
    nose.rotateZ(-Math.PI / 2).translate(len / 2 + r * 2.5, 0, 0);
    add(nose, 'white', m, false);
    for (const x of [-len * 0.45, 0]) { add(box(0.5, 0.03, r * 6, x, 0, 0), 'metal', m, false); add(box(0.5, r * 6, 0.03, x, 0, 0), 'metal', m, false); }
  };
  add(drum(1.15, 0.45, 'y', 0, 0.22, 0, 16), 'trim', turn);
  if (kind === 'sa6-launcher') {
    add(box(1.4, 0.5, 2.0, -0.2, 0.7), 'trim', turn);
    for (const z of [-0.9, 0, 0.9]) missile(5.2, 0.17, z, z ? 1.15 : 1.25);
  } else if (kind === 'sa11') {
    add(box(2.6, 0.85, 2.5, 0.2, 0.85), 'paint', turn);
    add(dome([[0.95, 0], [0.9, 0.4], [0.6, 0.75], [0, 0.9]], 0.75, 1.15).rotateZ(-Math.PI / 2).translate(1.5, 0.95, 0), 'metal', turn);
    for (const z of [-1.0, -0.34, 0.34, 1.0]) missile(4.9, 0.2, z, 1.75);
  } else {
    add(box(2.6, 0.7, 2.2, 0, 0.8), 'paint', turn);
    for (const [r, x, y, tilt] of [[1.2, 0.9, 2.0, 0.15], [0.8, -0.3, 3.2, 0.35]] as const) {
      const dish = new THREE.CylinderGeometry(r, r * 0.55, 0.4, 20);
      dish.rotateZ(-Math.PI / 2 + tilt).translate(x, y, 0);
      add(dish, 'metal', turn);
    }
    add(box(0.3, 1.6, 0.4, -0.2, 2.0), 'trim', turn);
  }
  return root;
}

/** A house or shed `l` long (x), `w` wide and `h` to the eaves, with a pitched roof, windows and a door. */
export function house(look: Look, l: number, w: number, h: number, colours?: { wall: number; roof: number }, detail = true) {
  const root = new THREE.Group();
  const wall = colours ? look.paint(colours.wall) : look.mat('wall'), roof = colours ? look.paint(colours.roof) : look.mat('roof');
  addSolid(root, box(l, h, w, 0, h / 2), wall, look.edges);
  const rise = Math.min(w * 0.28, h * 0.8), end = prism([[-w / 2 - 0.02 * w, h], [w / 2 + 0.02 * w, h], [0, h + rise]], l * 1.03);
  end.rotateY(Math.PI / 2);
  addSolid(root, end, roof, look.edges);
  if (detail) {
    const n = Math.max(2, Math.floor(l / (h * 0.9)));
    for (let i = 0; i < n; i++) {
      const x = -l / 2 + (i + 0.5) * (l / n);
      for (const side of [1, -1]) addSolid(root, box(h * 0.22, h * 0.24, 0.02 * w, x, h * 0.55, side * (w / 2)), look.mat('glass'));
    }
    addSolid(root, box(0.02 * l, h * 0.6, h * 0.34, l / 2, h * 0.3), look.mat('dark'));
  }
  return root;
}

/** A flat-roofed block, as the depot's and the airfield's sheds. */
export function block(look: Look, l: number, w: number, h: number, colours?: { wall: number; roof: number }) {
  const root = new THREE.Group();
  addSolid(root, box(l, h, w, 0, h / 2), colours ? look.paint(colours.wall) : look.mat('wall'), look.edges);
  addSolid(root, box(l * 1.01, h * 0.06, w * 1.01, 0, h * 1.02), colours ? look.paint(colours.roof) : look.mat('roof'), look.edges);
  return root;
}

/** A fuel storage tank with a shallow cone roof. */
export function storageTank(look: Look, r: number, h: number, colours?: { wall: number; roof: number }) {
  const root = new THREE.Group();
  addSolid(root, drum(r, h, 'y', 0, h / 2, 0, 24), colours ? look.paint(colours.wall) : look.mat('metal'), look.edges);
  addSolid(root, new THREE.ConeGeometry(r * 1.02, r * 0.3, 24).translate(0, h + r * 0.15, 0), colours ? look.paint(colours.roof) : look.mat('white'), look.edges);
  return root;
}

/** A tall tapered works chimney. */
export function chimney(look: Look, height: number, r: number) {
  const { root, add } = parts(look);
  add(new THREE.CylinderGeometry(r * 0.65, r, height, 14).translate(0, height / 2, 0), 'warm');
  add(drum(r * 0.74, height * 0.035, 'y', 0, height, 0, 14), 'hot');
  add(box(r * 3, height * 0.08, r * 3, 0, height * 0.04), 'brick');
  return root;
}

/** Trees as one instanced mesh each of crowns and trunks: `at` gives each tree's foot and crown radius. */
export function trees(look: Look, at: { x: number; y: number; z: number; r: number; color?: number }[]) {
  const root = new THREE.Group();
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), at.length);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 1, 5), look.mat('trunk'), at.length);
  const m = new THREE.Matrix4(), colour = new THREE.Color(), base = (look.mat('foliage') as THREE.MeshStandardMaterial).color;
  at.forEach((t, i) => {
    crown.setMatrixAt(i, m.compose(new THREE.Vector3(t.x, t.y + t.r * 1.25, t.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 2.4), new THREE.Vector3(t.r, t.r * 1.15, t.r)));
    crown.setColorAt(i, t.color === undefined ? base : colour.set(t.color));
    trunk.setMatrixAt(i, m.compose(new THREE.Vector3(t.x, t.y + t.r * 0.35, t.z), new THREE.Quaternion(), new THREE.Vector3(t.r, t.r * 0.7, t.r)));
  });
  crown.castShadow = true;
  root.add(trunk, crown);
  return root;
}

/** A twin-engined, twin-finned fighter (a Su-27 by eye, about 21.9 m long and 14.7 m span), nose at +x, centred. */
export function fighter(look: Look) {
  const { root, add } = parts(look);
  const spine = new THREE.LatheGeometry([[0, -11], [0.12, -10.4], [0.55, -8], [0.8, -5], [0.75, 0], [0.55, 5], [0.45, 7]].map(([r, y]) => new THREE.Vector2(r, y)), 14);
  spine.rotateZ(Math.PI / 2);
  add(spine, 'paint');
  add(new THREE.SphereGeometry(0.55, 16, 10).scale(2.4, 0.75, 0.9).translate(5.2, 0.6, 0), 'glass', root, false);
  const wing = loft([section(new THREE.Vector3(3.2, 0.1, 0.5), 8.8, 0.05), section(new THREE.Vector3(-2.2, 0, 2.2), 4.4, 0.045), section(new THREE.Vector3(-4.2, -0.1, 7.35), 1.5, 0.04)]);
  add(wing, 'paint'); add(mirrored(wing), 'paint');
  const tail = loft([section(new THREE.Vector3(-6.6, -0.15, 1.5), 3.2, 0.05), section(new THREE.Vector3(-9.4, -0.15, 4.9), 1.2, 0.04)]);
  add(tail, 'paint'); add(mirrored(tail), 'paint');
  for (const side of [1, -1]) {
    add(box(11, 1.15, 1.1, -3.2, -0.55, side * 1.25), 'trim');
    add(drum(0.55, 1.4, 'x', -9.4, -0.45, side * 1.15, 14), 'warm');
    add(drum(0.42, 0.1, 'x', -10.12, -0.45, side * 1.15, 14), 'hot', root, false);
    add(loft([section(new THREE.Vector3(-8.4, 3.9, side * 1.9), 1.3, 0.05, true), section(new THREE.Vector3(-5.6, 0.3, side * 1.75), 3.9, 0.05, true)]), 'paint');
  }
  return root;
}

/** A parked Su-24 by eye (24.6 m long, 17.6 m span with the wings forward), nose at +x, on its wheels. */
export function su24(look: Look) {
  const { root, add } = parts(look);
  const radome = new THREE.LatheGeometry([[1.02, 0], [0.8, 1.8], [0.4, 3.4], [0.04, 4.5]].map(([r, y]) => new THREE.Vector2(r, y)), 14);
  radome.rotateZ(-Math.PI / 2).translate(7.8, 2.45, 0);
  add(radome, 'trim');
  add(box(4.2, 1.8, 2.2, 5.8, 2.6), 'paint');
  add(box(14.6, 1.9, 2.4, -3.5, 2.65), 'paint');
  add(new THREE.SphereGeometry(0.6, 16, 10).scale(2.9, 1.1, 1.7).translate(5.4, 3.5, 0), 'glass', root, false);
  const wing = loft([section(new THREE.Vector3(3.6, 3.45, 1.1), 6.4, 0.04), section(new THREE.Vector3(1, 3.45, 3.1), 3.6, 0.045), section(new THREE.Vector3(-1.4, 3.3, 8.8), 1.5, 0.04)]);
  add(wing, 'paint'); add(mirrored(wing), 'paint');
  const tail = loft([section(new THREE.Vector3(-7.4, 2.3, 1.6), 3.6, 0.04), section(new THREE.Vector3(-10.8, 2.3, 4.2), 1.4, 0.04)]);
  add(tail, 'paint'); add(mirrored(tail), 'paint');
  add(loft([section(new THREE.Vector3(-4.2, 3.5, 0), 6.4, 0.05, true), section(new THREE.Vector3(-9.2, 6.5, 0), 2.2, 0.05, true)]), 'paint');
  for (const side of [1, -1]) {
    add(box(7.4, 1.5, 0.9, 0.7, 2.35, side * 1.6), 'trim');
    add(drum(0.68, 1.5, 'x', -11.3, 2.55, side * 0.75, 14), 'warm');
    add(box(0.3, 1.2, 0.3, -1.6, 1.15, side * 1.8), 'trim', root, false);
    add(drum(0.6, 0.45, 'z', -1.6, 0.6, side * 2.05, 14), 'tyre');
  }
  add(box(0.25, 1.4, 0.25, 6.4, 1.05), 'trim', root, false);
  add(drum(0.38, 0.5, 'z', 6.4, 0.38, 0, 12), 'tyre');
  return root;
}

/** A 500 lb general-purpose bomb with its tail fins, 2.2 m long, nose at +x. */
export function bomb(look: Look) {
  const { root, add } = parts(look);
  const body = new THREE.LatheGeometry([[0.07, -1.1], [0.09, -0.75], [0.137, -0.2], [0.137, 0.45], [0.1, 0.85], [0.02, 1.1]].map(([r, y]) => new THREE.Vector2(r, y)), 14);
  body.rotateZ(-Math.PI / 2);
  add(body, 'trim');
  add(drum(0.139, 0.05, 'x', 0.55, 0, 0, 14), 'yellow', root, false);
  for (let i = 0; i < 4; i++) add(box(0.42, 0.22, 0.015, -0.9, 0.17, 0), 'trim', pivot(root, Math.PI / 4 + i * Math.PI / 2));
  return root;
}
const pivot = (parent: THREE.Object3D, roll: number) => { const g = new THREE.Group(); g.rotation.x = roll; parent.add(g); return g; };
