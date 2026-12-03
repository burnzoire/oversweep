/**
 * KC-135R tanker seen from the receiving F-16's cockpit, built from plain
 * untextured solids with three.js and lit with shadows. Loaded only by the
 * air-refuelling procedure.
 *
 * Tanker axes: x forward (the nose at x = 0), y up, z toward the right wing;
 * lengths in metres. Overall dimensions are the published KC-135R ones
 * (length 41.5 m, span 39.9 m, fuselage 3.76 m across, wing sweep 35°,
 * dihedral 7°); the parts' shapes are drawn by eye.
 */
import * as THREE from 'three';

export type TankerView = 'rendezvous' | 'precontact' | 'approach' | 'contact' | 'disconnect' | 'back';
/** Director light lit in each row: 0 and 4 the red limit lights, 1 and 3 the green arrows or dashes, 2 the centre; undefined: row dark. Vertical runs D to U, longitudinal F to A. */
export interface TankerState { view: TankerView; vertical?: number; longitudinal?: number; /** Holding contact: the jet wanders a little and the boom follows it. */ hold?: boolean }

const BODY = 0xc4c8cd, DARK = 0x2a2d31, MARK = 0x5a5f66, STRIPE = 0xe0b021, GLASS = 0x1a1d22, LINE = 0x1d1f22;
const RED = 0xff2a1f, GREEN = 0x1fd14a, WHITE = 0xffffff;

const LENGTH = 41.5, R = 1.88;
/** Radius of the fuselage at station s (metres aft of the nose). */
function radius(s: number) {
  if (s < 5.5) return R * Math.pow(Math.max(0, 1 - Math.pow(1 - s / 5.5, 2.2)), 0.5);
  if (s < 27) return R;
  const t = Math.min(1, (s - 27) / (LENGTH - 27));
  return Math.max(0.16, R * Math.pow(1 - t * t, 0.6));
}
/** Height of the fuselage centre line at station s: the nose droops and the tail cone sweeps up under a near-level top. */
function centre(s: number) {
  const lost = R - radius(s);
  return s < 5.5 ? -lost * 0.45 : lost * 0.85;
}
/** Point on the fuselage skin: station s, angle a round from the top (positive toward the right), radius scale k. */
function skin(s: number, a: number, k = 1) {
  const r = radius(s) * k;
  return new THREE.Vector3(-s, centre(s) + r * Math.cos(a), r * Math.sin(a));
}
/** A patch of skin between stations s0..s1 and angles a0..a1 (whole fuselage, windows, the belly stripe). */
function skinPatch(s0: number, s1: number, a0: number, a1: number, k = 1, ns = 48, na = 32) {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= ns; i++) for (let j = 0; j <= na; j++) {
    const p = skin(s0 + (s1 - s0) * i / ns, a0 + (a1 - a0) * j / na, k);
    pos.push(p.x, p.y, p.z);
  }
  for (let i = 0; i < ns; i++) for (let j = 0; j < na; j++) {
    const a = i * (na + 1) + j, b = a + na + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Half-thickness of a symmetric NACA 4-digit section of thickness ratio t at chord fraction x (chord 1). */
const halfThickness = (t: number, x: number) => 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
/** Symmetric aerofoil outline, chord 1, thickness ratio t: [along chord, across] round the section. */
function aerofoil(t: number, n = 14): [number, number][] {
  const half = (x: number) => halfThickness(t, x);
  const xs = Array.from({ length: n + 1 }, (_, i) => (1 - Math.cos(Math.PI * i / n)) / 2);
  return [...xs.map(x => [x, half(x)] as [number, number]), ...xs.slice(1, -1).reverse().map(x => [x, -half(x)] as [number, number])];
}
/** Join closed sections (equal point counts) into a solid with end caps. */
function loft(sections: THREE.Vector3[][]) {
  const n = sections[0].length, pos: number[] = [], idx: number[] = [];
  for (const s of sections) for (const p of s) pos.push(p.x, p.y, p.z);
  for (let k = 0; k < sections.length - 1; k++) for (let i = 0; i < n; i++) {
    const a = k * n + i, b = k * n + (i + 1) % n, c = a + n, d = b + n;
    idx.push(a, b, c, b, d, c);
  }
  for (const [k, flip] of [[0, true], [sections.length - 1, false]] as const) {
    const mid = new THREE.Vector3();
    sections[k].forEach(p => mid.add(p));
    mid.divideScalar(n);
    const m = pos.length / 3;
    pos.push(mid.x, mid.y, mid.z);
    for (let i = 0; i < n; i++) {
      const a = k * n + i, b = k * n + (i + 1) % n;
      if (flip) idx.push(m, b, a); else idx.push(m, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** A lifting surface's section: leading edge at `le`, chord c along -x, thickness ratio t, lying flat (wing) or upright (fin). */
function section(le: THREE.Vector3, c: number, t: number, upright = false) {
  return aerofoil(t).map(([u, v]) => upright
    ? new THREE.Vector3(le.x - u * c, le.y, le.z + v * c)
    : new THREE.Vector3(le.x - u * c, le.y + v * c, le.z));
}
/** Mirror a geometry across the centre plane (z), keeping its faces outward. */
function mirrored(g: THREE.BufferGeometry) {
  const m = g.clone();
  m.scale(1, 1, -1);
  const idx = m.index!;
  for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i + 1); idx.setX(i + 1, idx.getX(i + 2)); idx.setX(i + 2, a); }
  m.computeVertexNormals();
  return m;
}

const GLYPHS: Record<string, [number, number][][]> = {
  U: [[[0, 1.4], [0, 0.25], [0.25, 0], [0.75, 0], [1, 0.25], [1, 1.4]]],
  S: [[[1, 1.15], [0.8, 1.4], [0.2, 1.4], [0, 1.15], [0, 0.95], [0.2, 0.75], [0.8, 0.65], [1, 0.45], [1, 0.25], [0.8, 0], [0.2, 0], [0, 0.25]]],
  '.': [[[0.5, 0], [0.5, 0.16]]],
  A: [[[0, 0], [0.5, 1.4], [1, 0]], [[0.2, 0.55], [0.8, 0.55]]],
  I: [[[0.5, 0], [0.5, 1.4]]],
  R: [[[0, 0], [0, 1.4], [0.75, 1.4], [1, 1.15], [1, 0.95], [0.75, 0.7], [0, 0.7]], [[0.55, 0.7], [1, 0]]],
  F: [[[0, 0], [0, 1.4], [1, 1.4]], [[0, 0.75], [0.75, 0.75]]],
  O: [[[0.25, 0], [0.75, 0], [1, 0.25], [1, 1.15], [0.75, 1.4], [0.25, 1.4], [0, 1.15], [0, 0.25], [0.25, 0]]],
  C: [[[1, 1.15], [0.75, 1.4], [0.25, 1.4], [0, 1.15], [0, 0.25], [0.25, 0], [0.75, 0], [1, 0.25]]],
  E: [[[1, 0], [0, 0], [0, 1.4], [1, 1.4]], [[0, 0.72], [0.8, 0.72]]],
  D: [[[0, 0], [0, 1.4], [0.65, 1.4], [1, 1.05], [1, 0.35], [0.65, 0], [0, 0]]],
};
/** Flat lettering in the xy plane, reading along +x, letters `h` high, centred on the origin. */
function lettering(text: string, h: number) {
  const k = h / 1.4, w = 0.2 * k, pitch = 1.45 * k, pos: number[] = [];
  const x0 = -((text.length - 1) * pitch + k) / 2;
  [...text].forEach((ch, i) => {
    for (const stroke of GLYPHS[ch] ?? []) for (let j = 0; j < stroke.length - 1; j++) {
      const [ax, ay] = stroke[j], [bx, by] = stroke[j + 1];
      const a = new THREE.Vector2(x0 + i * pitch + ax * k, ay * k - h / 2), b = new THREE.Vector2(x0 + i * pitch + bx * k, by * k - h / 2);
      const d = b.clone().sub(a).normalize().multiplyScalar(w / 2), nx = -d.y, ny = d.x;
      const q = [[a.x - d.x + nx, a.y - d.y + ny], [a.x - d.x - nx, a.y - d.y - ny], [b.x + d.x - nx, b.y + d.y - ny], [b.x + d.x + nx, b.y + d.y + ny]];
      for (const t of [0, 1, 2, 0, 2, 3]) pos.push(q[t][0], q[t][1], 0);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
/** US national insignia (star and bar), flat in the xy plane, `h` the roundel's diameter: the outline filled, the star cut out. */
function insignia(h: number) {
  const r = h / 2, bar = new THREE.Shape();
  bar.moveTo(-2 * r, -r / 3).lineTo(-r * 0.94, -r / 3).absarc(0, 0, r, Math.PI + 0.34, -0.34, false).lineTo(2 * r, -r / 3).lineTo(2 * r, r / 3)
    .lineTo(r * 0.94, r / 3).absarc(0, 0, r, 0.34, Math.PI - 0.34, false).lineTo(-2 * r, r / 3).closePath();
  const star = new THREE.Path();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.38 : r * 0.95;
    if (i) star.lineTo(rr * Math.cos(a), rr * Math.sin(a)); else star.moveTo(rr * Math.cos(a), rr * Math.sin(a));
  }
  star.closePath();
  bar.holes.push(star);
  return new THREE.ShapeGeometry(bar, 24);
}

interface Built { root: THREE.Group; boom: THREE.Group; inner: THREE.Group; beacons: THREE.Mesh[]; vertical: THREE.Mesh[]; longitudinal: THREE.Mesh[] }

function build(): Built {
  const root = new THREE.Group();
  const mat = (color: number, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...extra });
  const body = mat(BODY), dark = mat(DARK), glass = mat(GLASS, { roughness: 0.3 }), mark = mat(MARK, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), stripe = mat(STRIPE, { polygonOffset: true, polygonOffsetFactor: -2 });
  const edges = new THREE.LineBasicMaterial({ color: LINE, transparent: true, opacity: 0.55 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = root, outline = true) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    if (outline) parent.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 28), edges));
    return mesh;
  };

  add(skinPatch(0, LENGTH, -Math.PI, Math.PI, 1, 96, 48), body, root, false);
  add(skinPatch(2.3, 3.7, -1.05, 1.05, 1.006, 8, 16), glass, root, false);
  const pod = add(new THREE.SphereGeometry(0.75, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), body, root, false);
  pod.scale.set(2.4, 0.9, 1);
  pod.rotation.z = Math.PI;
  pod.position.set(-34.4, centre(34.4) - radius(34.4) + 0.25, 0);
  const podGlass = add(new THREE.BoxGeometry(0.5, 0.06, 0.9), glass, root, false);
  podGlass.position.set(-35.3, centre(34.4) - radius(34.4) - 0.36, 0);
  podGlass.rotation.z = -0.35;

  // Wings: root inside the fuselage, a kink at the inboard engine (the trailing edge straightens), tip. Low-set, 35° sweep, 7° dihedral.
  const wingLe = (z: number) => -14.2 - (z - 1.2) * Math.tan(35 * Math.PI / 180) * 1.06;
  const wingY = (z: number) => -1.15 + (z - 1.2) * Math.tan(7 * Math.PI / 180);
  const wingAt = (z: number, c: number, t: number) => section(new THREE.Vector3(wingLe(z), wingY(z), z), c, t);
  const WING: [z: number, c: number, t: number][] = [[1.2, 9.4, 0.15], [7.4, 5.7, 0.12], [19.95, 2.4, 0.09]];
  const wing = loft(WING.map(([z, c, th]) => wingAt(z, c, th)));
  /** Chord and thickness ratio of the wing at span z (positive). */
  const wingSection = (z: number) => {
    const k = z < WING[1][0] ? 0 : 1, [z0, c0, t0] = WING[k], [z1, c1, t1] = WING[k + 1], f = (z - z0) / (z1 - z0);
    return [c0 + (c1 - c0) * f, t0 + (t1 - t0) * f];
  };
  /** Lay a flat marking on the wing skin at span z (sign gives the wing), chord fraction u, upper or lower surface, following sweep and dihedral. */
  const onWing = (m: THREE.Object3D, z: number, u: number, under: boolean) => {
    const span = (zz: number) => {
      const s = Math.abs(zz), [c, th] = wingSection(s);
      return new THREE.Vector3(wingLe(s) - u * c, wingY(s) + (under ? -1 : 1) * (halfThickness(th, u) * c + 0.03), zz);
    };
    const p = span(z);
    // Reading toward -z under the wing and +z on top keeps the marking's face outward.
    const reading = span(z + 0.5).sub(span(z - 0.5)).normalize().multiplyScalar(under ? -1 : 1);
    const fwd = new THREE.Vector3(1, 0, 0).addScaledVector(reading, -reading.x).normalize();
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(reading, fwd, reading.clone().cross(fwd)));
    m.position.copy(p);
  };
  add(wing, body); add(mirrored(wing), body);
  const tail = loft([
    section(new THREE.Vector3(-34.6, centre(36) + 0.15, 0.5), 4.6, 0.11),
    section(new THREE.Vector3(-34.6 - 5.7 * Math.tan(35 * Math.PI / 180), centre(36) + 0.15 + 5.7 * 0.12, 6.15), 1.6, 0.09),
  ]);
  add(tail, body); add(mirrored(tail), body);
  const finBase = centre(33) + radius(33) - 0.3;
  add(loft([
    section(new THREE.Vector3(-37.4, finBase + 7.6, 0), 2.9, 0.09, true),
    section(new THREE.Vector3(-33.2, finBase + 2, 0), 6.4, 0.1, true),
    section(new THREE.Vector3(-30.6, finBase, 0), 9.2, 0.1, true),
  ]), body);

  // CFM56 (F108) engines on forward-swept pylons, inboard and outboard on each wing.
  const nacelle = new THREE.LatheGeometry([
    [0.82, 0], [0.98, 0.25], [1.06, 1.1], [1.02, 3.3], [0.86, 3.9], [0.7, 4.3], [0.62, 4.9], [0.32, 5.7], [0.05, 5.9],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 32);
  nacelle.rotateZ(Math.PI / 2);
  const fan = new THREE.CircleGeometry(0.8, 32); fan.rotateY(Math.PI / 2);
  for (const z of [7.4, 12.7]) for (const side of [1, -1]) {
    const x = wingLe(z) + 3.4, y = wingY(z) - 1.55;
    const n = add(nacelle, body); n.position.set(x, y, side * z);
    const f = add(fan, dark, root, false); f.position.set(x - 0.25, y, side * z);
    const pylon = add(new THREE.BoxGeometry(4.6, 1.3, 0.34), body); pylon.position.set(x - 3.2, y + 0.95, side * z); pylon.rotation.z = 0.1;
  }

  // Markings, low-visibility dark grey: titles forward, star and bar aft and on the wings, the yellow lateral centre line stripe under the belly.
  for (const side of [1, -1]) {
    const title = add(lettering('U.S. AIR FORCE', 0.55), mark, root, false);
    title.position.set(-9.5, 0.75, side * (Math.sqrt(R * R - 0.75 ** 2) + 0.02));
    title.rotation.y = side > 0 ? 0 : Math.PI;
    const star = add(insignia(1.4), mark, root, false);
    star.position.set(-29, centre(29), side * (radius(29) + 0.03));
    star.rotation.y = side > 0 ? 0 : Math.PI;
  }
  // Star and bar on top of the left wing and under the right; USAF under the left.
  onWing(add(insignia(1.9), mark, root, false), -15.5, 0.45, false);
  onWing(add(insignia(1.9), mark, root, false), 15.5, 0.45, true);
  onWing(add(lettering('USAF', 1.3), mark, root, false), -14.5, 0.45, true);
  add(skinPatch(3.2, 32, Math.PI - 0.11, Math.PI + 0.11, 1.003, 60, 2), stripe, root, false);

  const bulb = (color: number, r: number, at: THREE.Vector3) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color }));
    m.position.copy(at); root.add(m); return m;
  };
  const beacons = [bulb(RED, 0.16, skin(16.5, 0, 1.03)), bulb(RED, 0.16, skin(19.5, Math.PI, 1.03))];
  bulb(RED, 0.12, new THREE.Vector3(wingLe(19.95) - 0.6, wingY(19.95), -20.05));
  bulb(GREEN, 0.12, new THREE.Vector3(wingLe(19.95) - 0.6, wingY(19.95), 20.05));
  bulb(WHITE, 0.1, new THREE.Vector3(-LENGTH - 0.05, centre(LENGTH), 0));

  // Director lights: two panels under the forward fuselage either side of the stripe, read by the receiver below and behind.
  // Left: vertical (D forward, U aft), arrows; right: longitudinal (F forward, A aft), dashes. Cells 0 and 4 red, 1 to 3 green.
  const panel = (a: number, letters: [string, string], arrows: boolean) => {
    const g = new THREE.Group();
    const s0 = 8.2, s1 = 10.9;
    g.position.copy(skin((s0 + s1) / 2, a, 1.01));
    // Panel axes: +y forward, +x to the tanker's right as the receiver sees it from behind and below, +z into the skin.
    const fwd = new THREE.Vector3(1, 0, 0), inward = new THREE.Vector3(0, -Math.cos(a), -Math.sin(a));
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fwd.clone().cross(inward), fwd, inward));
    root.add(g);
    const base = add(new THREE.BoxGeometry(0.42, s1 - s0, 0.06), dark, g, false);
    base.position.z = 0.02;
    const cells: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const y = (s1 - s0) / 2 - 0.55 - i * 0.4;
      let geo: THREE.BufferGeometry;
      if (arrows && i !== 2) {
        const tri = new THREE.Shape(), down = i < 2;
        tri.moveTo(-0.14, down ? 0.1 : -0.1).lineTo(0.14, down ? 0.1 : -0.1).lineTo(0, down ? -0.12 : 0.12).closePath();
        geo = new THREE.ShapeGeometry(tri);
      } else geo = new THREE.PlaneGeometry(0.3, 0.09);
      const cell = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i === 0 || i === 4 ? RED : GREEN, side: THREE.DoubleSide }));
      cell.position.set(0, y, -0.015);
      g.add(cell); cells.push(cell);
    }
    letters.forEach((t, k) => {
      const l = new THREE.Mesh(lettering(t, 0.2), new THREE.MeshBasicMaterial({ color: 0xe8e8e8, side: THREE.DoubleSide }));
      l.position.set(0, k ? -(s1 - s0) / 2 + 0.17 : (s1 - s0) / 2 - 0.17, -0.015);
      g.add(l);
    });
    return cells;
  };
  const vertical = panel(Math.PI + 0.42, ['D', 'U'], true);
  const longitudinal = panel(Math.PI - 0.42, ['F', 'A'], false);

  // Flying boom, hinged under the tail cone: outer tube with the V ruddevators, the telescoping inner tube with its extension bands, the nozzle.
  const boom = new THREE.Group();
  boom.position.set(-37.4, centre(37.4) - radius(37.4) + 0.1, 0);
  root.add(boom);
  const tube = (r0: number, r1: number, len: number, m: THREE.Material, parent: THREE.Object3D, x: number) => {
    const g = new THREE.CylinderGeometry(r1, r0, len, 20); g.rotateZ(Math.PI / 2);
    const t = add(g, m, parent, false); t.position.x = x; return t;
  };
  add(new THREE.SphereGeometry(0.42, 16, 10), body, boom, false);
  tube(0.34, 0.27, 8.4, body, boom, -4.2);
  for (const side of [1, -1]) {
    const rv = loft([section(new THREE.Vector3(0.5, 0, 0.2), 1.1, 0.1), section(new THREE.Vector3(0.2, 0, 2.2), 0.6, 0.09)]);
    const r = add(side > 0 ? rv : mirrored(rv), body, boom);
    r.position.x = -6.6;
    r.rotation.x = side * 0.62;
  }
  const inner = new THREE.Group();
  boom.add(inner);
  tube(0.17, 0.17, 6, body, inner, 3);
  const bands: [number, number, number][] = [[RED, 0.6, 1.4], [STRIPE, 1.4, 2.2], [GREEN, 2.2, 3.0]];
  for (const [c, a, b] of bands) tube(0.175, 0.175, b - a, mat(c), inner, (a + b) / 2);
  tube(0.2, 0.12, 0.45, dark, inner, -0.2);
  return { root, boom, inner, beacons, vertical, longitudinal };
}

interface Pose { eye: [number, number, number]; look: [number, number, number]; fov: number; pitch: number; ext: number; yaw?: number }
/** Camera (the receiver pilot's eye) and boom per view: pitch below horizontal and yaw (degrees), telescope extension (m). */
const POSES: Record<TankerView, Pose> = {
  rendezvous: { eye: [-420, -140, 60], look: [-20, 0, 0], fov: 9, pitch: 4, ext: 0 },
  precontact: { eye: [-61, -8.6, 0], look: [-24, -1, 0], fov: 52, pitch: 30, ext: 0 },
  approach: { eye: [-50.5, -8.6, 0.9], look: [-22, -1.4, 0], fov: 58, pitch: 30, ext: 1 },
  contact: { eye: [-45.4, -6.4, 0.9], look: [-30, -0.2, 0], fov: 68, pitch: 30, ext: 3.2 },
  disconnect: { eye: [-46.4, -6.9, 0.9], look: [-30, -0.2, 0], fov: 68, pitch: 22, ext: 0 },
  back: { eye: [-61, -8.6, 0], look: [-24, -1, 0], fov: 52, pitch: 18, ext: 0 },
};
const MOVE_MS = 1600;
/** Seconds of hold over which the wander grows from nothing, so the hold starts from the contact position. */
const SETTLE_S = 2.5;
/** Nozzle tip distance from the boom hinge with the telescope in: outer tube plus the nozzle. */
const BOOM_IN = 8.4 + 0.425;
/** The jet's wander about the contact position (m): slow swings of unrelated periods, so the pattern does not visibly repeat. */
function wander(s: number): [number, number, number] {
  const w = (period: number, phase = 0) => Math.sin(2 * Math.PI * s / period + phase);
  return [0.45 * w(6.3) + 0.2 * w(2.9, 1), 0.4 * w(5.1, 0.7) + 0.15 * w(2.3), 0.25 * w(7.7, 2)];
}
/** Director light that corrects a deviation of d (m): positive d lights cells 0 and 1 (D, or F), so pass the fore-aft deviation negated. */
const cue = (d: number) => d > 0.75 ? 0 : d > 0.3 ? 1 : d < -0.75 ? 4 : d < -0.3 ? 3 : 2;

export interface TankerScene {
  set(s: TankerState): void;
  /** Seconds into the hold: places the jet on its wander and the boom on the jet. */
  at(seconds: number): void;
}

/** Draw the tanker into `host` (sized by CSS); `onLights` hears the director lights change while the jet holds contact, as `at` moves it. Throws if WebGL is unavailable. */
export function mountTanker(host: HTMLElement, onLights?: (vertical?: number, longitudinal?: number) => void): TankerScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe6edf3);
  scene.fog = new THREE.Fog(0xe6edf3, 300, 1400);
  scene.add(new THREE.HemisphereLight(0xf4f8ff, 0xb5b8b0, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(10, 40, 25);
  sun.target.position.set(-20, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 120 });
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);

  const t = build();
  scene.add(t.root);
  const camera = new THREE.PerspectiveCamera(50, 1.6, 0.3, 3000);

  let from: Pose = POSES.rendezvous, to: Pose = POSES.rendezvous, start = 0, frame = 0, hold = false, clock = 0, settleFrom = 0;
  let shown: [number | undefined, number | undefined] = [undefined, undefined];
  const look = new THREE.Vector3(...to.look);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rad = Math.PI / 180;
  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  function pose(k: number) {
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    const v = (a: number[], b: number[]) => a.map((x, i) => lerp(x, b[i], e)) as [number, number, number];
    camera.position.set(...v(from.eye, to.eye));
    camera.lookAt(look.set(...v(from.look, to.look)));
    camera.fov = lerp(from.fov, to.fov, e);
    camera.updateProjectionMatrix();
    t.boom.rotation.z = lerp(from.pitch, to.pitch, e) * rad;
    t.boom.rotation.y = lerp(from.yaw ?? 0, to.yaw ?? 0, e) * rad;
    t.inner.position.x = -8.4 - lerp(from.ext, to.ext, e);
  }
  const tipOf = (p: Pose) => {
    const l = BOOM_IN + p.ext;
    return t.boom.position.clone().add(new THREE.Vector3(-l * Math.cos(p.pitch * rad), -l * Math.sin(p.pitch * rad), 0));
  };
  /** Move the jet by its wander and steer the boom so the nozzle stays in the receptacle. */
  function keepStation(s: number) {
    const d = new THREE.Vector3(...wander(s)).multiplyScalar(Math.min(1, Math.max(0, (s - settleFrom) / SETTLE_S)));
    camera.position.set(...to.eye).add(d);
    camera.lookAt(look.set(...to.look).add(d));
    const arm = tipOf(to).add(d).sub(t.boom.position);
    t.boom.rotation.set(0, Math.atan2(arm.z, -arm.x), Math.atan2(-arm.y, Math.hypot(arm.x, arm.z)));
    t.inner.position.x = -8.4 - (arm.length() - BOOM_IN);
    const v = cue(d.y), l = cue(-d.x);
    if (v !== shown[0] || l !== shown[1]) { show(v, l); onLights?.(v, l); }
  }
  const draw = () => renderer.render(scene, camera);
  const visible = () => !document.hidden && host.isConnected && host.offsetParent !== null;
  function tick(now: number) {
    const k = reduced.matches ? 1 : Math.min(1, (now - start) / MOVE_MS);
    if (k >= 1 && hold) settleFrom = Math.min(settleFrom, clock);
    if (k < 1 || !hold) pose(k); else keepStation(clock);
    draw();
    frame = k < 1 ? requestAnimationFrame(tick) : 0;
  }
  const lit = (cells: THREE.Mesh[], on?: number) => cells.forEach((c, i) => {
    const m = c.material as THREE.MeshBasicMaterial, base = i === 0 || i === 4 ? RED : GREEN;
    m.color.set(i === on ? base : new THREE.Color(base).multiplyScalar(0.18).getHex());
  });
  const show = (v?: number, l?: number) => { shown = [v, l]; lit(t.vertical, v); lit(t.longitudinal, l); };
  show();

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  };
  new ResizeObserver(resize).observe(host);
  setInterval(() => {
    if (reduced.matches || !visible()) return;
    const on = Math.floor(performance.now() / 500) % 2 === 0;
    t.beacons.forEach(b => (b.visible = on));
    if (!frame) draw();
  }, 250);

  pose(1);
  return {
    set(s) {
      const next = POSES[s.view];
      if (!(s.hold && hold && next === to)) show(s.vertical, s.longitudinal);
      if (s.hold && !hold) clock = settleFrom = 0;
      hold = !!s.hold && !reduced.matches;
      if (next !== to) {
        cancelAnimationFrame(frame);
        from = { eye: camera.position.toArray() as Pose['eye'], look: look.toArray() as Pose['look'], fov: camera.fov, pitch: t.boom.rotation.z / rad, yaw: t.boom.rotation.y / rad, ext: -8.4 - t.inner.position.x };
        to = next; start = performance.now();
        // The wander builds up from wherever the clock is when the move ends.
        settleFrom = Infinity;
        frame = requestAnimationFrame(tick);
      } else if (!frame) {
        if (hold) keepStation(clock); else pose(1);
        draw();
      }
    },
    at(seconds) {
      clock = seconds;
      if (!hold || frame) return;
      keepStation(clock);
      if (visible()) draw();
    },
  };
}
