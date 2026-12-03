/**
 * What every outside view shares: the world axes, flat ground painted in layers, the light rig and a camera framed to
 * a box of the drawing it fills.
 *
 * Data is x east, y north, z up; three.js is x east, y up, z south. A model's nose (+x) is turned to a compass heading
 * by `place`.
 */
import * as THREE from 'three';

export type P = [number, number];
export const v3 = (x: number, y: number, z = 0) => new THREE.Vector3(x, z, -y);
export const FT_PER_M = 3.28084;
export const RAD = Math.PI / 180;

/** Put a model at (x, y) on the ground, nose on `heading`, scaled from metres into the world's unit. */
export function place(parent: THREE.Object3D, model: THREE.Object3D, [x, y]: P, heading: number, scale = 1, z = 0) {
  model.position.copy(v3(x, y, z));
  model.rotation.y = (90 - heading) * RAD;
  model.scale.setScalar(scale);
  parent.add(model);
  return model;
}

/**
 * Blends a translucent ground layer while keeping it in the opaque list. In the transparent list it would be painted
 * after the solids and, having no depth test, over them.
 */
const underSolids = (m: THREE.Material) => Object.assign(m, { transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });

/** Flat shapes on the ground. Higher layers paint over lower ones whatever the distance, so nothing flickers. */
export function painter() {
  const layers = new Map<string, { layer: number; color: number; opacity: number; pos: number[] }>();
  const poly = (ring: P[], color: THREE.ColorRepresentation, layer: number, opacity = 1) => {
    if (ring.length < 3) return;
    const hex = new THREE.Color(color).getHex(), key = `${layer}/${hex}/${opacity}`;
    const into = layers.get(key) ?? (layers.set(key, { layer, color: hex, opacity, pos: [] }), layers.get(key)!);
    const pts = ring.map(([x, y]) => new THREE.Vector2(x, y));
    for (const tri of THREE.ShapeUtils.triangulateShape(pts, [])) for (const i of tri) into.pos.push(ring[i][0], 0, -ring[i][1]);
  };
  const rect = (x0: number, y0: number, x1: number, y1: number, color: THREE.ColorRepresentation, layer: number, opacity = 1) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], color, layer, opacity);
  const disc = ([x, y]: P, r: number, color: THREE.ColorRepresentation, layer: number, opacity = 1, sides = 14) =>
    poly(Array.from({ length: sides }, (_, k): P => [x + r * Math.cos((k * 2 * Math.PI) / sides), y + r * Math.sin((k * 2 * Math.PI) / sides)]), color, layer, opacity);
  /** A road or taxiway: a strip `w` wide along a line, with round joints. */
  const strip = (line: P[], w: number, color: THREE.ColorRepresentation, layer: number, joints = true) => {
    line.slice(1).forEach((b, i) => {
      const a = line[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / len) * w / 2, ny = ((b[0] - a[0]) / len) * w / 2;
      poly([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], color, layer);
    });
    if (joints) line.slice(1, -1).forEach(q => disc(q, w / 2, color, layer));
  };
  const build = () => {
    const root = new THREE.Group();
    for (const { layer, color, opacity, pos } of layers.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: opacity < 1, opacity }));
      if (opacity < 1) underSolids(mesh.material);
      mesh.renderOrder = -1000 + layer;
      root.add(mesh);
    }
    return root;
  };
  return { poly, rect, disc, strip, build };
}

/** The scenes' light: sky and ground fill with one sun from above and to one side. */
export function lit(scene = new THREE.Scene()) {
  scene.add(new THREE.HemisphereLight(0xf4f8ff, 0xb5b8b0, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(10, 40, 25);
  scene.add(sun, sun.target);
  return { scene, sun };
}

/** Cast the sun's shadows onto the ground within `reach` of the origin, over the painted layers. */
export function shadows(scene: THREE.Scene, sun: THREE.DirectionalLight, reach: number) {
  sun.position.set(0.25, 1, 0.6).multiplyScalar(reach * 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: reach / 10, far: reach * 5 });
  sun.shadow.bias = -0.0004;
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(reach * 2, reach * 2).rotateX(-Math.PI / 2), underSolids(new THREE.ShadowMaterial({ opacity: 0.28, depthTest: false, depthWrite: false })));
  catcher.receiveShadow = true;
  catcher.renderOrder = -1;
  scene.add(catcher);
}

export interface Shot { scene: THREE.Scene; camera: THREE.PerspectiveCamera }
/** Box of the picture about the line of sight: [x, y, width, height], y down, in units of which `f` make a unit of tangent. */
export type Box = [number, number, number, number];

/** A flat projection that puts the box of the drawing on the picture, off-centre where the drawing is. */
export function frame(camera: THREE.PerspectiveCamera, f: number, [x, y, w, h]: Box, near: number, far: number) {
  const k = near / f;
  camera.near = near;
  camera.far = far;
  camera.projectionMatrix.makePerspective(x * k, (x + w) * k, -y * k, -(y + h) * k, near, far);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

/** Aim a camera from `eye` on a compass `heading`, nose `pitch` degrees above the horizon. */
export function attitude(camera: THREE.PerspectiveCamera, eye: THREE.Vector3, heading: number, pitch: number) {
  camera.position.copy(eye);
  camera.rotation.set(pitch * RAD, -heading * RAD, 0, 'YXZ');
}

/** A seeded generator, so a scene is the same every time. */
export const seeded = (seed: number) => { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; };

export const once = <T>(make: (key: string) => T) => {
  const made = new Map<string, T>();
  return (key: string) => made.get(key) ?? (made.set(key, make(key)), made.get(key)!);
};

/** Soft round puffs for smoke and fire. */
export function puff(parent: THREE.Object3D, at: THREE.Vector3, r: number, color: number, opacity: number) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
  m.position.copy(at);
  parent.add(m);
  return m;
}
export function empty(group: THREE.Group) {
  for (const m of [...group.children] as THREE.Mesh[]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); group.remove(m); }
}
