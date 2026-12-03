/**
 * The shared look of the 3D scenes: untextured solids with a line-drawing outline, and the geometry helpers they are
 * built from. Lengths are in whatever unit the caller builds in; models are built with x forward, y up, z to the right.
 */
import * as THREE from 'three';

export const LINE = 0x1d1f22;

export const solid = (color: number, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...extra });
export const outline = (opacity = 0.55) => new THREE.LineBasicMaterial({ color: LINE, transparent: true, opacity });

/** Add a solid to `parent`, with its outline when `edges` is given. */
export function addSolid(parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, edges?: THREE.LineBasicMaterial) {
  const mesh = new THREE.Mesh(g, m);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  // The outline rides on its solid, so moving or turning the solid carries it along.
  if (edges) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 28), edges));
  return mesh;
}

/** Half-thickness of a symmetric NACA 4-digit section of thickness ratio t at chord fraction x (chord 1). */
export const halfThickness = (t: number, x: number) => 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
/** Symmetric aerofoil outline, chord 1, thickness ratio t: [along chord, across] round the section. */
export function aerofoil(t: number, n = 14): [number, number][] {
  const half = (x: number) => halfThickness(t, x);
  const xs = Array.from({ length: n + 1 }, (_, i) => (1 - Math.cos(Math.PI * i / n)) / 2);
  return [...xs.map(x => [x, half(x)] as [number, number]), ...xs.slice(1, -1).reverse().map(x => [x, -half(x)] as [number, number])];
}
/** Join closed sections (equal point counts) into a solid with end caps. */
export function loft(sections: THREE.Vector3[][]) {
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
export function section(le: THREE.Vector3, c: number, t: number, upright = false) {
  return aerofoil(t).map(([u, v]) => upright
    ? new THREE.Vector3(le.x - u * c, le.y, le.z + v * c)
    : new THREE.Vector3(le.x - u * c, le.y + v * c, le.z));
}
/** Mirror a geometry across the centre plane (z), keeping its faces outward. */
export function mirrored(g: THREE.BufferGeometry) {
  const m = g.clone();
  m.scale(1, 1, -1);
  const idx = m.index!;
  for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i + 1); idx.setX(i + 1, idx.getX(i + 2)); idx.setX(i + 2, a); }
  m.computeVertexNormals();
  return m;
}

/** A prism: the side profile (x, y) pushed across the width, centred on z. Facets stay flat, so edges outline cleanly. */
export function prism(profile: [number, number][], width: number) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(profile.map(([x, y]) => new THREE.Vector2(x, y))), { depth: width, bevelEnabled: false });
  g.translate(0, 0, -width / 2);
  return g;
}
export const box = (l: number, h: number, w: number, x: number, y: number, z = 0) => new THREE.BoxGeometry(l, h, w).translate(x, y, z);
/** A cylinder lying along x ('x') or across the model ('z'), or standing ('y'), centred at (x, y, z). */
export function drum(r: number, len: number, axis: 'x' | 'y' | 'z', x: number, y: number, z = 0, sides = 16) {
  const g = new THREE.CylinderGeometry(r, r, len, sides);
  if (axis === 'x') g.rotateZ(Math.PI / 2);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  return g.translate(x, y, z);
}
