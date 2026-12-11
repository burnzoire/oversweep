/**
 * The worlds seen through the HUD, drawn behind its symbology: the unguided bombs' country, Batumi's runway on the
 * takeoff roll, Abu al-Duhur from 4 NM and the bandit of the visual shot. World unit: feet. The layouts are in
 * `data/cockpit/f16c/`; the sky is left clear for the HUD drawing's own.
 */
import * as THREE from 'three';
import { HUD_F, type BanditPose, type P3, type WorldSpec } from '../../data/cockpit/world';
import { AERODROME as STRIP_FIELD, APRON, BUILDINGS, FIELDS as TAKEOFF_FIELDS, NUMBERS, RUNWAY, TAXIWAYS, TAXI_LIGHTS, VEHICLES } from '../../data/cockpit/f16c/takeoff-ground';
import { HIGHWAYS, TOWNS, along, fromCoast, height, townPoints } from '../../data/cockpit/f16c/coast-country';
import { AERODROME, APRONS, FIELDS as BASE_FIELDS, GROUND, HANGARS, JET, RUNWAYS, TAXIWAYS as BASE_TAXIWAYS } from '../../data/cockpit/f16c/hud-ground';
import { BLOCK, GRASS, RIDGE_Y, block as countryBlock, laidOut, patches, ridgeZ, roads, solids } from '../../data/cockpit/f16c/strike-ground';
import { addSolid } from './kit';
import { look, type Look } from './looks';
import { block, bomb, fighter, house, storageTank, trees, uaz, ural } from './models';
import { FT_PER_M, RAD, attitude, empty, frame, lit, once, painter, place, puff, seeded, v3, type Box, type P, type Shot } from './scenery';

type Spec<K extends WorldSpec['k']> = Extract<WorldSpec, { k: K }>;
const NEAR = 4, FAR = 900000;
/** Colours dimmed a little so the HUD's green stays readable over them. */
const dim = (c: string | number) => new THREE.Color(c).multiplyScalar(0.72);
const hex = (c: string) => new THREE.Color(c).getHex();

function hazy(haze: number, density: number) {
  const { scene } = lit();
  scene.fog = new THREE.FogExp2(haze, density);
  const camera = new THREE.PerspectiveCamera();
  return { scene, camera };
}
/** A flat-topped block on a ground outline. */
function outline(parent: THREE.Object3D, ring: P[], h: number, paint: Look, color: number) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(ring.map(([x, y]) => new THREE.Vector2(x, y))), { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  addSolid(parent, g, paint.paint(color), paint.edges);
}

/* ------------------------------------------------------------------ the unguided bombs' country */

const HAZE = 1 / 62000;
/** From this height the whole glass looks at country beyond the low-level reach and haze. */
const HIGH = 15000;

const country = once(() => {
  const { scene, camera } = hazy(0x8b9788, HAZE);
  const day = look('day'), ground = painter();
  ground.rect(-400000, -400000, 400000, 400000, dim(GRASS), 0);
  for (const p of patches) ground.poly(p.pts, dim(p.fill), 1);
  for (const r of roads) ground.strip(r.pts, r.w, dim(r.fill), 3);
  const stand: Parameters<typeof trees>[1] = [];
  // The target: its tank painted pale, with red on the filler tops, to stand out in the column.
  const target: Look = { ...day, mat: role => role === 'warm' ? day.paint(0xd8d4c6) : role === 'metal' ? day.mat('red') : day.mat(role) };
  for (const o of solids) {
    if (o.kind === 'tree') { stand.push({ x: o.x, y: 0, z: -o.y, r: o.w, color: dim(o.fill).getHex() }); continue; }
    ground.poly([[o.x - o.w / 2, o.y - o.l / 2], [o.x + o.w / 2, o.y - o.l / 2], [o.x + o.w / 2 + o.h * 0.6, o.y + o.l / 2 + o.h * 0.4], [o.x - o.w / 2 + o.h * 0.6, o.y + o.l / 2 + o.h * 0.4]], '#26301c', 4, 0.35);
    const colours = { wall: dim(o.fill).getHex(), roof: dim(o.roof).getHex() };
    // Vehicles are drawn about two and a half times their true size so that they can be seen at a few miles.
    if (o.kind === 'truck' || o.kind === 'bowser') place(scene, ural(o.kind === 'bowser' ? target : day, o.kind === 'bowser' ? 'bowser' : 'cargo'), [o.x, o.y], 0, o.l / 7.37);
    else if (o.kind === 'tank') place(scene, storageTank(day, o.w / 2, o.h, colours), [o.x, o.y], 90);
    else place(scene, o.kind === 'shed' ? block(day, o.w, o.l, o.h, colours) : house(day, o.w, o.l, o.h * 0.8, colours), [o.x, o.y], 90);
  }
  scene.add(ground.build(), trees(day, stand));

  const ridge = new THREE.Group();
  const tones = ['#6f7a45', '#5f6c3c', '#4d5a33'];
  [0, 1, 2].forEach(face => {
    const pos: number[] = [];
    for (let x = -14000; x < 14000; x += 1000) {
      const z = [[0, 0], [ridgeZ(x), ridgeZ(x + 1000)], [ridgeZ(x), ridgeZ(x + 1000)], [0, 0]];
      const a = v3(x, RIDGE_Y[face], z[face][0]), b = v3(x + 1000, RIDGE_Y[face], z[face][1]);
      const c = v3(x + 1000, RIDGE_Y[face + 1], z[face + 1][1]), d = v3(x, RIDGE_Y[face + 1], z[face + 1][0]);
      for (const p of [a, b, c, a, c, d]) pos.push(p.x, p.y, p.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    ridge.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: dim(tones[face]), side: THREE.DoubleSide })));
  });
  const store = bomb(day), burst = new THREE.Group();
  scene.add(ridge, store, burst);
  return { scene, camera, ridge, store, burst, blocks: new Map<string, THREE.Object3D>() };
});

const BLOCK_REACH = 75000;
const TRAIL_PUFFS = 22;
/** Builds the blocks of country that have come within reach of the eye, and hides the ones left behind. */
function loadBlocks(scene: THREE.Scene, blocks: Map<string, THREE.Object3D>, [x, y, h]: P3) {
  for (const b of blocks.values()) b.visible = false;
  // High up only the fields show, so they are built alone, further off and ahead of the approach.
  const high = h > HIGH, reach = high ? h * 7 : BLOCK_REACH;
  const cells = (lo: number, hi: number, from: number, size: number) => [Math.floor((lo - from) / size), Math.floor((hi - from) / size)];
  const side = high ? h * 3 : reach;
  const [i0, i1] = cells(x - side, x + side, BLOCK.x0, BLOCK.w), [j0, j1] = cells(high ? y : y - reach, y + reach, BLOCK.y0, BLOCK.l);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    if (laidOut(i, j) || Math.hypot(BLOCK.x0 + (i + 0.5) * BLOCK.w - x, BLOCK.y0 + (j + 0.5) * BLOCK.l - y) > reach) continue;
    const key = `${i},${j}${high ? ' high' : ''}`;
    let built = blocks.get(key);
    if (!built) {
      const day = look('day'), ground = painter(), { fields, lanes, things } = countryBlock(i, j);
      for (const p of fields) ground.poly(p.pts, dim(p.fill), 1);
      for (const r of lanes) ground.strip(r.pts, r.w, dim(r.fill), 3);
      built = new THREE.Group();
      const shown = high ? [] : things;
      for (const o of shown) if (o.kind !== 'tree') place(built, house(day, o.w, o.l, o.h * 0.8, { wall: dim(o.fill).getHex(), roof: dim(o.roof).getHex() }), [o.x, o.y], 90);
      built.add(ground.build(), trees(day, shown.filter(o => o.kind === 'tree').map(o => ({ x: o.x, y: 0, z: -o.y, r: o.w, color: dim(o.fill).getHex() }))));
      scene.add(built);
      blocks.set(key, built);
    }
    built.visible = true;
  }
}

function strike(s: Spec<'strike'>, box: Box): Shot {
  const w = country('');
  const eye = v3(...s.at);
  (w.scene.fog as THREE.FogExp2).density = s.at[2] > HIGH ? 1 / (s.at[2] * 6) : HAZE;
  loadBlocks(w.scene, w.blocks, s.at);
  attitude(w.camera, eye, s.hdg, s.pitch);
  // The slot's box is in the HUD frame about the boresight, as the camera's line of sight is.
  frame(w.camera, HUD_F, box, NEAR, FAR);
  w.ridge.visible = s.ridge;
  w.store.visible = !!s.bomb && !s.rocket;
  if (s.bomb && !s.rocket) {
    const at = v3(...(s.bomb as P3));
    // Drawn large enough to be followed down at any range.
    const size = Math.max(1, (eye.distanceTo(at) * 0.012) / (2.2 * FT_PER_M));
    w.store.position.copy(at);
    w.store.rotation.set(0, (90 - s.hdg) * RAD, -35 * RAD, 'YXZ');
    w.store.scale.setScalar(FT_PER_M * size);
  }
  empty(w.burst);
  const blast = (ox: number, oy: number, sc: number) => {
    const k = s.since, ball = Math.min(1, k / 0.6), smoke = Math.min(1, k / 5);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, h = (60 + i * 75 * smoke) * sc, r = (55 + 11 * i) * (0.4 + 0.9 * smoke) * sc;
      puff(w.burst, v3(ox + (Math.cos(a) * 45 * smoke + k * 9) * sc, oy + Math.sin(a) * 45 * smoke * sc, h), r, 0x3b3b38, 0.8 - 0.35 * smoke);
    }
    if (k < 2.5) {
      puff(w.burst, v3(ox, oy, (25 + 100 * ball) * sc), (60 + 100 * ball) * sc, 0xf3b23a, Math.max(0, 1 - k / 3));
      puff(w.burst, v3(ox, oy - 40 * sc, (25 + 100 * ball) * sc), (35 + 55 * ball) * sc, 0xfff0b0, Math.max(0, 1 - k / 2));
    }
  };
  if (s.rocket) {
    const { from, to } = s.rocket, head = s.bomb ?? (s.since >= 0 ? [to[0], to[1], 0] as P3 : undefined);
    const a = s.hdg * RAD, side = [Math.cos(a), -Math.sin(a)];
    // One rocket from each launcher, on stations 3 and 7.
    for (const lane of [-9, 9]) {
      if (head) {
        const at = (u: number): P3 => [from[0] + side[0] * lane + (head[0] - from[0]) * u, from[1] + side[1] * lane + (head[1] - from[1]) * u, from[2] + (head[2] - from[2]) * u];
        const fade = s.since >= 0 ? Math.max(0.25, 1 - s.since / 14) : 1;
        for (let i = 0; i <= TRAIL_PUFFS; i++) {
          const u = i / TRAIL_PUFFS, p = v3(...at(u));
          puff(w.burst, p, eye.distanceTo(p) * 0.005 * (0.7 + 0.9 * (1 - u)), 0xdcdcd4, (0.2 + 0.35 * u) * fade);
        }
        if (s.since < 0) { const p = v3(...at(1)); puff(w.burst, p, eye.distanceTo(p) * 0.005, 0xffd27a, 1); }
      }
      if (s.since >= 0) blast(to[0] + side[0] * lane, to[1] + side[1] * lane, 0.6);
    }
  } else if (s.since >= 0) blast(0, 0, 1);
  return w;
}

/* ------------------------------------------------------------------ Batumi runway 13 */

/** Runway frame (u along, v right) to the world: north along the runway, east to its right. */
const rw = ([u, v]: P): P => [v, u];

/** The sea off runway 13's threshold, in the runway frame: an illustration, the coast drawn straight and running north-south. */
const SEA: P[] = (() => {
  const at = (along: number, out: number): P => [-1500 - 0.656 * along - 0.755 * out, -0.755 * along + 0.656 * out];
  return [at(-200000, 0), at(200000, 0), at(200000, 200000), at(-200000, 200000)];
})();

/** The eye's height with the wheels on the runway, feet. */
const TAKEOFF_EYE = 8.5;

/**
 * The landing light's pool on the painted ground ahead of the jet, brightening it back toward its daylight colours. It
 * comes up in the last couple of hundred feet and shortens as the jet gets down. Its shape is an illustration.
 */
function landingLight(ground: THREE.Group) {
  const lamp = { at: { value: new THREE.Vector3() }, ahead: { value: new THREE.Vector2(0, -1) }, power: { value: 0 }, reach: { value: 600 } };
  for (const mesh of ground.children as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[]) {
    mesh.material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { lampAt: lamp.at, lampAhead: lamp.ahead, lampPower: lamp.power, lampReach: lamp.reach });
      shader.vertexShader = 'varying vec3 vGround;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = 'uniform vec3 lampAt; uniform vec2 lampAhead; uniform float lampPower; uniform float lampReach; varying vec3 vGround;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 from = vGround.xz - lampAt.xz;
        float along = dot(from, lampAhead), across = dot(from, vec2(-lampAhead.y, lampAhead.x));
        float spread = across / (13.0 + 0.13 * max(along, 0.0));
        float beam = smoothstep(10.0, 60.0, along) * (1.0 - smoothstep(0.45 * lampReach, lampReach, along)) * exp(-spread * spread);
        diffuseColor.rgb *= 1.0 + 8.0 * lampPower * beam * vec3(1.0, 0.97, 0.9);`);
    };
    mesh.material.customProgramCacheKey = () => 'landing-light';
  }
  return lamp;
}

/** The mountains inland: faceted ground coloured by height, left out where it is flat so the painting shows. */
function mountains(night: boolean) {
  const STEP = 2200, pos: number[] = [], colour: number[] = [], rand = seeded(41);
  const tones = ['#5d7040', '#47592f', '#3d4f2c', '#55603f', '#77776a'].map(c => new THREE.Color(c));
  const corner = (n: number, e: number) => ({ at: v3(...rw(fromCoast([n, e])), height(n, e)), h: height(n, e) });
  for (let n = -150000; n < 150000; n += STEP) {
    for (let e = 16000; e < 190000; e += STEP) {
      const a = corner(n, e), b = corner(n + STEP, e), c = corner(n + STEP, e + STEP), d = corner(n, e + STEP);
      for (const face of [[a, b, c], [a, c, d]]) {
        const top = Math.max(...face.map(p => p.h));
        if (top < 4) continue;
        const tone = tones[Math.min(tones.length - 1, Math.floor(top / 1300 + rand() * 0.8))].clone().multiplyScalar(0.88 + rand() * 0.24);
        for (const p of face) { pos.push(p.at.x, p.at.y, p.at.z); colour.push(tone.r, tone.g, tone.b); }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  g.computeVertexNormals();
  // By night only the ridges' outline against the sky.
  return new THREE.Mesh(g, night ? new THREE.MeshBasicMaterial({ color: 0x05070d, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, side: THREE.DoubleSide }));
}

/** The towns by day: plain blocks, pale walls and some red roofs. */
function houses() {
  const rand = seeded(57), at = TOWNS.flatMap(t => townPoints(t, t.houses, rand));
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), at.length);
  const tones = ['#d8d3c6', '#c9c2b2', '#e6e2d8', '#a8604a', '#9a9c9e'];
  at.forEach((p, i) => {
    const high = i % 23 === 0 ? 90 + rand() * 120 : 18 + rand() * 30, size = new THREE.Vector3(45 + rand() * 90, high, 40 + rand() * 60);
    const where = v3(...rw(p), high / 2), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * Math.PI);
    mesh.setMatrixAt(i, new THREE.Matrix4().compose(where, turn, size));
    mesh.setColorAt(i, new THREE.Color(tones[Math.floor(rand() * tones.length)]));
  });
  return mesh;
}

/** `day` and `night` are the recoveries to runway 13: the sea off its threshold, and green lights to the approach. */
const runway = once(key => {
  const approach = key !== '', night = key === 'night';
  // The recoveries fly in clear air: by day the field and the mountains show from the start of the approach.
  const { scene, camera } = hazy(night ? 0x0a0f1e : approach ? 0x8798a6 : 0xa9ab8c, 1 / (night ? 90000 : approach ? 230000 : 40000));
  if (night) scene.background = new THREE.Color(0x0a0f1e);
  const day = look('day'), paint = painter(), L = RUNWAY.length, H = RUNWAY.half;
  const tone = (c: string) => night ? '#' + new THREE.Color(c).multiplyScalar(0.12).getHexString() : c;
  const ground = {
    rect: (x0: number, y0: number, x1: number, y1: number, fill: string, layer: number) => paint.rect(x0, y0, x1, y1, tone(fill), layer),
    poly: (pts: P[], fill: string, layer: number) => paint.poly(pts, tone(fill), layer),
    strip: (pts: P[], w: number, fill: string, layer: number) => paint.strip(pts, w, tone(fill), layer),
  };
  const rect = (u0: number, u1: number, v0: number, v1: number, fill: string, layer: number) => ground.rect(v0, u0, v1, u1, fill, layer);
  ground.rect(-200000, -200000, 200000, 200000, approach ? '#5e6c3d' : '#6f7347', 0);
  for (const [u, v, l, w, fill] of TAKEOFF_FIELDS) rect(u, u + l, v, v + w, fill, 1);
  for (const r of STRIP_FIELD) ground.poly(r.map(rw), approach ? '#46592c' : '#7c8352', 2);
  for (const r of APRON) ground.poly(r.map(rw), '#8d8a80', 3);
  // Over the fields, under everything built.
  if (approach) {
    ground.poly(SEA.map(rw), '#47717c', 1.5);
    const rand = seeded(31), tones = ['#4c6334', '#718049', '#8a8654', '#3f5530', '#7c7a52'];
    // Farmland and woods out to the foothills, and the beach along the water.
    for (let i = 0; i < 900; i++) {
      const n = -90000 + rand() * 180000, e = 900 + rand() ** 1.3 * 30000, l = 500 + rand() * 1900, w = 350 + rand() * 1300;
      const [u, v] = fromCoast([n, e]);
      if (u > -3500 && u < 12500 && Math.abs(v) < 2600) continue;
      ground.poly([[n, e], [n + l, e], [n + l, e + w], [n, e + w]].map(p => rw(fromCoast(p as P))), tones[Math.floor(rand() * tones.length)], 1);
    }
    ground.strip([[-190000, 90], [190000, 90]].map(p => rw(fromCoast(p as P))), 190, '#b3aa8c', 1.7);
    for (const town of TOWNS) ground.poly(Array.from({ length: 24 }, (_, k) => rw(fromCoast([town.at[0] + town.north * Math.cos(k / 24 * 2 * Math.PI), town.at[1] + town.inland * Math.sin(k / 24 * 2 * Math.PI)]))), '#8b8777', 2);
    for (const road of HIGHWAYS) ground.strip(road.map(p => rw(fromCoast(p))), 70, '#b4b0a4', 4);
  }
  for (const t of TAXIWAYS) { ground.strip(t.line.map(rw), t.w, '#7e7d78', 4); ground.strip(t.line.map(rw), 1.2, '#b9a64a', 5); }
  // Measured on the aerial imagery of the runway frame: concrete 193 ft wide with shoulders (v -98 to +95), a dark asphalt
  // strip (v -15 to +48) between 100 ft and 100 ft from the ends, pads beyond both ends, and the markings below.
  // Paler for the recoveries, so the runway stands out of the green from miles off.
  const concrete = approach ? '#c2c0b8' : '#7e7d78';
  rect(-230, 0, -98, 52, '#85847e', 6); rect(L, L + 210, -95, 82, '#85847e', 6); rect(0, L, -98, 95, concrete, 6);
  for (const [u0, u1, v0, v1] of [[100, 640, -13, 47], [7020, 8130, -28, 48]]) for (let i = 0; i < 14; i++) {
    const r1 = ((i * 7919) % 97) / 97, r2 = ((i * 104729) % 89) / 89, r3 = ((i * 15485863) % 83) / 83;
    const len = 40 + r1 * 170, a = u0 + r2 * (u1 - u0 - len), v = v0 + 3 + r3 * (v1 - v0 - 6);
    rect(a, a + len, v - 2.2, v + 2.2, i % 3 ? '#57554f' : '#4a4844', 7);
  }
  const white = '#dedcd3';
  const mark = (u0: number, u1: number, v0: number, v1: number, fill = white) => rect(u0, u1, v0, v1, fill, 8);
  mark(0, L, -H - 2, -H); mark(0, L, H, H + 2);
  for (let u = 260; u + 98 < L - 200; u += 164) mark(u, u + 98, -0.6, 0.6, '#b9b7ae');
  // Threshold bars at both ends: 14 stripes along the runway, 100 ft long.
  for (let i = 0; i < 14; i++) { const v = -H + 4 + i * ((2 * H - 8) / 13); mark(0, 100, v - 2.2, v + 2.2); mark(L - 95, L, v - 2.2, v + 2.2); }
  // Aiming point bars at 1,000 ft and touchdown zone bars at 500 ft (and the far end's, 1,000 ft and 500 ft from it).
  mark(960, 1060, -45, -28); mark(960, 1060, 30, 47);
  for (const u0 of [475, L - 1030, L - 535]) for (const va of [-45, 30]) for (let k = 0; k < 3; k++) mark(u0, u0 + 75, va + k * 6.5, va + k * 6.5 + 4);
  for (const r of NUMBERS) mark(...r);

  // Lights: edge (white; yellow for the last 2,000 ft), runway end (red) and the taxiway edges (blue).
  const lamps = (at: P[], color: string, z: number, size = 2.5) => {
    const m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.75), new THREE.MeshBasicMaterial({ color, fog: false }), at.length);
    at.forEach((p, i) => { const q = v3(...rw(p), z); m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(q.x, q.y, q.z)); });
    scene.add(m);
    if (!night) return;
    // At night a lamp is seen miles off: a point of a fixed size on the glass.
    const g = new THREE.BufferGeometry().setFromPoints(at.map(p => v3(...rw(p), z)));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color, size, sizeAttenuation: false, fog: false })));
  };
  const edge: P[] = [], last: P[] = [], end: P[] = [];
  for (let u = 0; u <= L; u += 200) (u > L - 2000 ? last : edge).push([u, -H - 9], [u, H + 9]);
  for (let v = -H - 9; v <= H + 9; v += 12) end.push([L + 3, v]);
  lamps(end, '#d94b3b', 1.5);
  if (approach) lamps(end.map(([, v]): P => [-3, v]), '#58c98a', 1.5);
  lamps(edge, '#f2f0e4', 1.5); lamps(last, '#e8d46a', 1.5); lamps(TAXI_LIGHTS.filter(([, v]) => Math.abs(v) > H + 10), '#6aa7e8', 1);
  if (night) {
    // A generic approach lighting system, highways, a town and a village: none of it is in the map data.
    const als: P[] = [];
    for (let u = -2400; u <= -100; u += 100) for (const v of [-6, 0, 6]) als.push([u, v]);
    for (let v = -48; v <= 48; v += 6) als.push([-1000, v]);
    lamps(als, '#fff4d6', 2);
    const rand = seeded(23);
    for (const road of HIGHWAYS) {
      lamps(along(road, 420), '#ff9c3f', 30, 1.8);
      // Traffic: headlamps and tail lamps here and there along it.
      const cars = along(road, 1700).filter(() => rand() < 0.45);
      lamps(cars.filter((_, i) => i % 2 === 0), '#eef3ff', 4, 1.6);
      lamps(cars.filter((_, i) => i % 2 === 1), '#e0453a', 4, 1.6);
    }
    for (const town of TOWNS) {
      lamps(townPoints(town, town.houses, rand), '#ffcf87', 16, 1.7);
      lamps(townPoints(town, Math.round(town.houses / 6), rand), '#dfe9ff', 28, 2);
    }
    // Lone farms between them.
    lamps(Array.from({ length: 70 }, () => fromCoast([-70000 + rand() * 140000, 2500 + rand() * 14000])).filter(([u, v]) => u < -3500 || u > 12500 || Math.abs(v) > 2600), '#c89a58', 14, 1.4);
  }
  if (approach && !night) {
    // A pale edge a few pixels wide at any range, so the runway can be picked up and lined up on from miles out.
    const sides: P[] = [];
    for (let u = 0; u <= L; u += 40) sides.push([u, -H], [u, H]);
    for (let v = -H; v <= H; v += 8) sides.push([0, v], [L, v]);
    const g = new THREE.BufferGeometry().setFromPoints(sides.map(p => v3(...rw(p), 1)));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 3, sizeAttenuation: false, fog: false })));
  }
  if (approach) {
    scene.add(mountains(night));
    if (!night) scene.add(houses());
  }

  for (const b of BUILDINGS) outline(scene, b.ring.map(rw), b.h, day, night ? 0x1b1d22 : 0xb8b2a2);
  if (!night) for (const v of VEHICLES) place(scene, v.kind === 'car' ? uaz(day) : ural(day, v.kind), rw([v.u, v.v]), 0, FT_PER_M);
  const flat = paint.build(), lamp = night ? landingLight(flat) : undefined;
  scene.add(flat);
  return { scene, camera, lamp };
});

function takeoff(s: Spec<'takeoff'>, box: Box): Shot {
  const w = runway(s.approach ?? '');
  // The HUD's horizon bar moves by the angle, the flat projection by its tangent: pitched so the two meet.
  attitude(w.camera, v3(...rw([s.u, s.v ?? 0]), s.eye), s.hdg ?? 0, Math.atan(s.pitch * RAD) / RAD);
  w.camera.rotation.z = -(s.roll ?? 0) * RAD;
  if (w.lamp) {
    const height = Math.max(0, s.eye - TAKEOFF_EYE), hdg = (s.hdg ?? 0) * RAD;
    w.lamp.at.value.copy(w.camera.position);
    w.lamp.ahead.value.set(Math.sin(hdg), -Math.cos(hdg));
    w.lamp.power.value = Math.min(1, Math.max(0, (180 - height) / 130));
    w.lamp.reach.value = 600 + height * 20;
  }
  frame(w.camera, HUD_F, box, 1, FAR);
  return w;
}

/* ------------------------------------------------------------------ Abu al-Duhur */

const FT_NM = 6076.12;
const base = once(() => {
  const { scene, camera } = hazy(0xb3a88a, 1 / 75000);
  const day = look('day'), ground = painter();
  const nm = (ring: P[]): P[] => ring.map(([e, n]) => [e * FT_NM, n * FT_NM]);
  ground.rect(-600000, -600000, 600000, 600000, '#7b6a4b', 0);
  for (const f of BASE_FIELDS) ground.poly(nm(f.ring), f.fill, 1);
  ground.poly(nm(AERODROME[0]), '#8a795a', 2);
  for (const r of APRONS) ground.poly(nm(r), '#9a958a', 3);
  for (const line of BASE_TAXIWAYS) ground.strip(nm(line), 75, '#5c574c', 4);
  for (const line of RUNWAYS) ground.strip(nm(line), 150, '#34332f', 5, false);
  for (const ring of HANGARS) outline(scene, nm(ring), 38, day, hex('#8a8172'));
  scene.add(ground.build());
  return { scene, camera };
});

export const airfieldWorld = () => base('').scene;

function airfield(box: Box): Shot {
  const w = base('');
  attitude(w.camera, v3(JET[0] * FT_NM, JET[1] * FT_NM, GROUND.agl), GROUND.heading, GROUND.pitch);
  frame(w.camera, HUD_F, box, NEAR, FAR);
  return w;
}

/* ------------------------------------------------------------------ the bandit */

/** Millimetres of HUD across the wings of a bandit with no pose of its own. */
const BANDIT_MM = 4.2, SPAN_M = 14.7;
/** Midway between the model's wingtips, which a posed bandit turns about. */
const TIPS = new THREE.Vector3(-4.95, -0.1, 0);
const bogey = once(() => {
  const { scene } = lit();
  const day = look('day', false), dark: Look = { ...day, mat: () => day.paint(0x2a303b) };
  const jet = new THREE.Group(), model = fighter(dark), tilted = new THREE.Group(), turned = new THREE.Group();
  jet.add(model);
  tilted.add(jet);
  turned.add(tilted);
  scene.add(turned);
  return { scene, camera: new THREE.PerspectiveCamera(), model, jet, tilted, turned };
});

function bandit(box: Box, pose?: BanditPose): Shot {
  const w = bogey('');
  const [, , width, height] = box;
  w.model.position.set(0, 0, 0);
  if (pose) {
    w.model.position.copy(TIPS).negate();
    w.jet.rotation.set(0, Math.PI / 2 + pose.yaw, 0);
    w.tilted.rotation.set(pose.tilt, 0, 0);
    w.turned.rotation.set(0, 0, pose.roll);
  } else {
    // Nose-on, a touch from above and to one side.
    w.jet.rotation.set(0.14, -Math.PI / 2 + 0.2, 0.1, 'YXZ');
    w.tilted.rotation.set(0, 0, 0);
    w.turned.rotation.set(0, 0, 0);
  }
  w.turned.position.set(0, 0, -(SPAN_M * HUD_F) / (pose?.span ?? BANDIT_MM));
  frame(w.camera, HUD_F, [-width / 2, -height / 2, width, height], 10, 20000);
  return w;
}

export const hudWorld = (s: Spec<'strike' | 'takeoff' | 'airfield' | 'bandit'>, box: Box) =>
  s.k === 'strike' ? strike(s, box) : s.k === 'takeoff' ? takeoff(s, box) : s.k === 'airfield' ? airfield(box) : bandit(box, s.pose);
