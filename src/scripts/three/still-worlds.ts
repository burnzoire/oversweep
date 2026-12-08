/**
 * The seeker, pod and radar pictures that do not move: the Maverick's scenes (layout and cameras in
 * `data/cockpit/f16c/maverick-video.ts`), the targeting pod's air defence sites and steerpoint, the airfield of the
 * navigation preview and the radar's ground map (`radar-ground.ts`). World unit: metres. All illustrative.
 */
import * as THREE from 'three';
import { offRoads, type StillId, type Way } from '../../data/cockpit/world';
import { CAMERAS, SITES, shiftOf, type Placed, type Site, type StillCamera } from '../../data/cockpit/f16c/maverick-video';
import { addSolid, box as cuboid } from './kit';
import { look, shade, type Look, type View } from './looks';
import { radarGround } from './radar-ground';
import { PARKED, RADAR_VIEWS, SCENES, type RadarViewId } from '../../data/cockpit/f16c/gm-ground';
import { AERODROME, APRONS, HANGARS, RUNWAYS, TAXIWAYS } from '../../data/cockpit/f16c/hud-ground';
import { block, bmp2, chimney, fighter, house, sam, storageTank, su24, t72, trees, uaz, ural } from './models';
import { RAD, frame, lit, once, painter, place, seeded, shadows, v3, type P, type Shot } from './scenery';

/** Ground greys as the infrared sees them; the black-and-white TV sees the same land much lighter. */
const ground = (view: View, v: number) => {
  const g = view === 'mono' ? 140 + (v - 56) * 2.4 : 82 + (v - 56) * 1.7;
  const c = Math.round(Math.max(0, Math.min(255, g)));
  return shade(view === 'mono' ? 'day' : view, (c << 16) | (c << 8) | c);
};

/** A patchwork of fields from `south` to `north` of the origin, kept to its own seed: its edges close up with distance. */
function farmland(paint: ReturnType<typeof painter>, view: View, seed: number, south = -9000, north = 32000, west = -5000, east = 5000) {
  const rand = seeded(seed), tones = [52, 60, 46, 68, 56, 62];
  paint.rect(-90000, -90000, 90000, 90000, ground(view, 56), 0);
  // Strips of fields of uneven width, their edges a little askew so that they do not read as a chequerboard.
  for (let x = west, w = 0; x < east; x += w) {
    w = 140 + rand() * 300;
    for (let y = south - rand() * 300, h = 0; y < north; y += h) {
      h = 90 + rand() * 380;
      const j = () => (rand() - 0.5) * 50;
      paint.poly([[x + j(), y + j()], [x + w - 8 + j(), y + j()], [x + w - 8 + j(), y + h - 8 + j()], [x + j(), y + h - 8 + j()]], ground(view, tones[Math.floor(rand() * tones.length)]), 1);
    }
  }
}
/** The trees that do not stand on a road. */
const beside = <T extends { x: number; z: number; r: number }>(ways: Way[], at: T[]) => at.filter(t => offRoads(ways, t.x, -t.z, t.r * 1.2));

function scatter(count: number, seed: number, reach: number, keepClear: number) {
  const rand = seeded(seed);
  return Array.from({ length: count * 3 }, () => ({ x: (rand() - 0.5) * 2 * reach, z: (rand() - 0.5) * 2 * reach, y: 0, r: 2 + rand() * 2.5 }))
    .filter(t => Math.hypot(t.x, t.z) > keepClear && Math.abs(t.x) > 15 && Math.abs(t.z) > 15).slice(0, count);
}

/** One of the Maverick scenes' units. `grow` draws vehicles larger than life, as small as they are in the seeker. */
function unit(scene: THREE.Scene, view: Look, u: Placed, grow: number) {
  const [x, y] = u.at;
  if (u.unit === 't72') return place(scene, t72(view), u.at, u.heading, grow);
  if (u.unit === 'bmp2') return place(scene, bmp2(view), u.at, u.heading, grow);
  if (u.unit === 'ural') return place(scene, ural(view), u.at, u.heading, grow);
  if (u.unit === 'house') return place(scene, house(view, 12, 8, 4, { wall: 0xaaaaa2, roof: 0xd0d0c8 }), u.at, u.heading);
  if (u.unit === 'barn') return place(scene, house(view, 20, 10, 5, { wall: 0x8a8a82, roof: 0xc4c4be }), u.at, u.heading);
  if (u.unit === 'shed') return place(scene, house(view, 40, 12, 4, { wall: 0x7a7a72, roof: 0xb4b4ae }), u.at, u.heading);
  if (u.unit === 'chimney') return place(scene, chimney(view, 40, 2.2), u.at, 0);
  if (u.unit === 'kiln') {
    const kiln = new THREE.Group();
    kiln.add(block(view, 80, 24, 8, { wall: 0xb6b6ae, roof: 0xe2e2da }));
    // The firing chambers under the roof show as a row of warm vents.
    for (let i = 0; i < 9; i++) addSolid(kiln, cuboid(3.4, 1.8, 7, -32 + i * 8, 9.1, 0), view.mat(i % 4 === 2 ? 'hot' : 'warm'), view.edges);
    return place(scene, kiln, u.at, u.heading);
  }
  const rand = seeded(17), h = u.heading * RAD;
  scene.add(trees(view, Array.from({ length: 34 }, (_, i) => {
    const along = -60 + (i / 33) * 120, across = (rand() - 0.5) * 9;
    // A tree line holds the day's warmth and stands out from the fields behind its vehicles.
    return { x: x + Math.sin(h) * along + Math.cos(h) * across, y: 0, z: -(y + Math.cos(h) * along - Math.sin(h) * across), r: 3 + rand() * 1.8, color: view.view === 'whot' ? 0x66665f : undefined };
  })));
}

function dressed(view: View, reach: number) {
  const { scene, sun } = lit();
  shadows(scene, sun, reach);
  return { scene, paint: painter(), model: look(view), camera: new THREE.PerspectiveCamera() };
}
/** A camera at `eye` on `aim`, its picture `span` degrees across, shifted by `shift` px of 768. */
function aimAt(camera: THREE.PerspectiveCamera, eye: [number, number, number], aim: P, span: number, [sx, sy]: P = [0, 0]) {
  camera.position.copy(v3(...eye));
  camera.lookAt(v3(...aim));
  frame(camera, 384 / Math.tan((span * RAD) / 2), [-384 - sx, -384 - sy, 768, 768], 50, 400000);
}

function maverick(id: StillId, c: StillCamera) {
  const view: View = id.startsWith('mav-tv') ? 'mono' : 'whot';
  const w = dressed(view, 330), site: Site = SITES[c.site];
  farmland(w.paint, view, c.site === 'column' ? 3 : c.site === 'brickworks' ? 9 : 21, -12000, 32000, -12000, c.site === 'column' ? 5000 : 24000);
  for (const road of site.roads) w.paint.strip(road, site.roadWidth, ground(view, view === 'mono' ? 14 : 96), 3);
  if (c.site === 'brickworks') { w.paint.rect(66, 6, 182, 84, ground(view, 80), 2); }
  // The infrared seeker and the pod draw their vehicles alike, so the two pictures of a site agree.
  const grow = view === 'mono' ? 2.5 : 1.4;
  for (const u of site.units) unit(w.scene, w.model, u, grow);
  const rand = seeded(6);
  const far = Array.from({ length: 2600 }, () => ({ x: -9000 + rand() * 30000, y: 0, z: 9000 - rand() * 36000, r: 3 + rand() * 4 })).filter(t => Math.hypot(t.x, t.z) > 1500);
  w.scene.add(w.paint.build(), trees(w.model, beside(site.roads.map(line => ({ line, w: site.roadWidth })), [...scatter(150, 4, 1500, 190), ...far])));
  aimAt(w.camera, c.eye, c.aim, c.fov * c.k, shiftOf(id));
  return w;
}

const FT = 0.3048, NM = 1852;
/** The pod's eye: 20,000 ft up, `nm` slant range south of the site. */
const podEye = (nm: number): [number, number, number] => [0, -Math.sqrt((nm * NM) ** 2 - (20000 * FT) ** 2), 20000 * FT];

function airDefence(id: 'tgp-sa6' | 'tgp-sa11') {
  const far = id === 'tgp-sa11', w = dressed('whot', 500);
  farmland(w.paint, 'whot', far ? 41 : 33, -5000, 6000);
  const lane: Way = { line: [[-12000, -660], [-2000, -260], [2000, -180], [12000, 220]], w: 8 };
  w.paint.strip(lane.line, lane.w, ground('whot', 92), 3);
  // The radar in the middle, its launchers round it on bare earth, joined by tracks; far off they are only warm shapes.
  const ring = far ? 190 : 110, grow = far ? 4.5 : 2.8;
  const spots: P[] = far ? [[0, 0], [-ring, 60], [ring, -40]] : [[0, 0], [-ring, 40], [ring, 30], [-30, ring], [45, -ring]];
  spots.forEach((at, i) => {
    w.paint.disc(at, 30, ground('whot', 84), 4);
    if (i) w.paint.strip([[0, 0], at], 7, ground('whot', 76), 2);
    place(w.scene, sam(w.model, far ? 'sa11' : i ? 'sa6-launcher' : 'sa6-radar'), at, far ? 30 + i * 70 : i ? Math.atan2(at[0], at[1]) / RAD : 20, grow);
  });
  if (!far) for (const [at, heading] of [[[60, 55], 100], [[-65, -50], 15]] as [P, number][]) place(w.scene, ural(w.model), at, heading, grow);
  w.scene.add(w.paint.build(), trees(w.model, beside([lane], scatter(120, 8, 900, 210))));
  if (far) { w.scene.fog = new THREE.FogExp2(ground('whot', 74), 1 / 150000); }
  aimAt(w.camera, podEye(far ? 50 : 20), [0, 0], far ? 0.62 : 0.56);
  return w;
}

function steerpoint() {
  const w = dressed('whot', 330);
  farmland(w.paint, 'whot', 57, -5000, 6000);
  const main: Way = { line: [[-12000, -420], [-1500, -80], [-10, -4], [1500, 120], [12000, 610]], w: 9 };
  const north: Way = { line: [[-10, -4], [60, 220], [40, 1400], [210, 4000], [60, 12000]], w: 7 };
  w.paint.strip(main.line, main.w, ground('whot', 112), 3);
  w.paint.strip(north.line, north.w, ground('whot', 104), 3);
  w.paint.rect(24, -74, 96, -18, ground('whot', 82), 4);
  for (const [x, y, l, wd] of [[60, -18, 72, 1.5], [60, -74, 72, 1.5], [24, -46, 1.5, 56], [96, -46, 1.5, 56]]) addSolid(w.scene, cuboid(l, 3, wd, x, 1.5, -y), w.model.mat('wall'), w.model.edges);
  place(w.scene, house(w.model, 18, 9, 4), [48, -32], 90);
  place(w.scene, house(w.model, 12, 8, 3.5), [78, -56], 0);
  place(w.scene, uaz(w.model), [40, -58], 60, 2);
  w.scene.add(w.paint.build(), trees(w.model, beside([main, north], scatter(110, 12, 800, 120))));
  aimAt(w.camera, podEye(17), [0, 0], 0.5);
  return w;
}

function airfield() {
  const w = dressed('whot', 900);
  farmland(w.paint, 'whot', 77, -6000, 8000);
  const turned = (x: number, y: number): P => [x * 0.94 - y * 0.34, x * 0.34 + y * 0.94];
  const area = (x0: number, y0: number, x1: number, y1: number, tone: number, layer: number) => w.paint.poly([turned(x0, y0), turned(x1, y0), turned(x1, y1), turned(x0, y1)], ground('whot', tone), layer);
  area(-1350, -260, 1350, 330, 66, 2);
  area(-1200, -22, 1200, 23, 36, 4);
  for (let x = -1140; x < 1140; x += 90) area(x, -1, x + 45, 1, 150, 5);
  for (const x of [-1100, -380, 380, 1100]) area(x - 11, 22, x + 11, 150, 80, 3);
  area(-1100, 139, 1100, 161, 80, 3);
  area(-420, 160, 420, 290, 96, 3);
  for (const x of [-330, -230, -130]) place(w.scene, house(w.model, 56, 34, 9, { wall: 0x77776f, roof: 0x9a9a94 }), turned(x, 318), 70);
  place(w.scene, block(w.model, 14, 14, 24), turned(40, 320), 70);
  place(w.scene, block(w.model, 70, 22, 8), turned(160, 312), 70);
  for (const x of [250, 285]) place(w.scene, storageTank(w.model, 11, 9), turned(x, 262), 0);
  for (const x of [-300, -190, -80, 60]) place(w.scene, fighter(w.model), turned(x, 225), 160, 1, 2.6);
  for (const x of [120, 150, 190]) place(w.scene, ural(w.model, x === 150 ? 'bowser' : 'cargo'), turned(x, 195), 70, 1.4);
  w.scene.add(w.paint.build(), trees(w.model, scatter(130, 23, 1700, 480).filter(t => {
    // Back into the airfield's own axes: no trees inside its boundary.
    const u = t.x * 0.94 - t.z * 0.34, v = -t.x * 0.34 - t.z * 0.94;
    return Math.abs(u) > 1370 || v < -280 || v > 350;
  })));
  aimAt(w.camera, [0, -3900, 1900], [0, 90], 22);
  return w;
}

/** The radar's air base and parked Su-24s through the pod, from where the jet is, so the two sensors agree. */
function apron(span: number) {
  const w = dressed('whot', 330), jet = SCENES.strike.jet, aim = PARKED[1];
  const metres = ([e, n]: readonly number[]): P => [(e - aim[0]) * NM, (n - aim[1]) * NM];
  farmland(w.paint, 'whot', 91, -3000, 3000, -7000, 4000);
  for (const ring of AERODROME) w.paint.poly(ring.map(metres), ground('whot', 54), 2);
  for (const ring of APRONS) w.paint.poly(ring.map(metres), ground('whot', 82), 3);
  for (const line of TAXIWAYS) w.paint.strip(line.map(metres), 20, ground('whot', 70), 4);
  for (const line of RUNWAYS) w.paint.strip(line.map(metres), 45, ground('whot', 38), 5);
  for (const ring of HANGARS) {
    const walls = new THREE.ExtrudeGeometry(new THREE.Shape(ring.map(g => new THREE.Vector2(...metres(g)))), { depth: 16, bevelEnabled: false });
    addSolid(w.scene, walls.rotateX(-Math.PI / 2), w.model.mat('paint'), w.model.edges);
  }
  for (const spot of PARKED) place(w.scene, su24(w.model), metres(spot), 0);
  w.scene.add(w.paint.build());
  const eye = metres(jet);
  aimAt(w.camera, [eye[0], eye[1], SCENES.strike.agl * FT], [0, 0], span);
  return w;
}

const made = once(key => {
  const id = key as StillId;
  if (id === 'tgp-sa6' || id === 'tgp-sa11') return airDefence(id);
  if (id === 'tgp-stpt') return steerpoint();
  if (id === 'tgp-runway') return airfield();
  if (id === 'tgp-apron-wide' || id === 'tgp-apron-naro') return apron(id === 'tgp-apron-wide' ? 4.35 : 1);
  if (id in RADAR_VIEWS) return radarGround(RADAR_VIEWS[id as RadarViewId]);
  const seeker = id as keyof typeof CAMERAS;
  return maverick(seeker, CAMERAS[seeker]);
});

export const stillWorld = (id: StillId): Shot => made(id);
