/**
 * The view from the F-16C pilot's eye for the HMCS procedures: the cockpit round the head, and outside it the country
 * and, in the air, a bandit. Drawn in two passes, the cockpit over the world, so one camera attitude serves both.
 *
 * Units are feet about the eye: x right, y up, z aft.
 */
import * as THREE from 'three';
import { AIR_ASPECT, FOV_V, MARK_AGL, VIEW_H, VIEW_W, vector, type Dir, type HelmetScene } from '../data/cockpit/f16c/helmet';
import { airframe, cockpit } from './three/f16c';
import { airfieldWorld } from './three/hud-worlds';
import { look } from './three/looks';
import { fighter } from './three/models';
import { FT_PER_M, RAD, lit, v3 } from './three/scenery';

const SKY = 0x86a9c9;
const NM_FT = 6076.12;

function inside() {
  const { scene } = lit();
  scene.add(airframe(), cockpit());
  return scene;
}

/** The ground carried out past the airfield world's square, so that the horizon is level all round from altitude. */
function horizon() {
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2500000, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7b6a4b, depthTest: false, depthWrite: false }));
  disc.renderOrder = -1001;
  return disc;
}

function outside(scene: HelmetScene) {
  const world = new THREE.Scene();
  const { scene: rig } = lit(world);
  rig.add(airfieldWorld().clone(), horizon());
  let eye: THREE.Vector3;
  if (scene.world === 'ground') {
    // The runway's midpoint, the world's origin, lies in the target's direction.
    const bearing = (scene.heading + scene.target[0]) * RAD;
    const flat = MARK_AGL / Math.tan(-scene.target[1] * RAD);
    eye = v3(-flat * Math.sin(bearing), -flat * Math.cos(bearing), MARK_AGL);
    world.fog = new THREE.FogExp2(0xb3a88a, 1 / 75000);
  } else {
    eye = v3(-3 * NM_FT, -6 * NM_FT, scene.altitude);
    world.fog = new THREE.FogExp2(0xb4c3cf, 1 / 160000);
    const jet = fighter({ ...look('day', false), mat: () => look('day', false).paint(0x2a303b) });
    const [x, y, z] = vector(scene.target);
    const turned = new THREE.Group();
    turned.add(jet);
    turned.position.set(x, y, z).multiplyScalar(scene.range).applyAxisAngle(new THREE.Vector3(0, 1, 0), -scene.heading * RAD).add(eye);
    // Crossing from right to left, banked toward the jet.
    turned.rotation.set(0, (90 - (scene.heading + scene.target[0] + AIR_ASPECT)) * RAD, 0);
    jet.rotation.x = -0.7;
    jet.scale.setScalar(FT_PER_M);
    world.add(turned);
  }
  return { world, eye };
}

export interface HelmetThree { canvas: HTMLCanvasElement; draw(head: Dir): void; resize(): void }

/** Throws if WebGL is unavailable. */
export function createHelmetThree(scene: HelmetScene): HelmetThree {
  const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
  renderer.autoClear = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(SKY);
  const canvas = renderer.domElement;
  const jet = inside();
  const { world, eye } = outside(scene);
  const near = new THREE.PerspectiveCamera(FOV_V, VIEW_W / VIEW_H, 0.1, 100);
  const far = new THREE.PerspectiveCamera(FOV_V, VIEW_W / VIEW_H, 20, 3000000);
  far.position.copy(eye);
  let last: Dir = [0, 0];
  const draw = (head: Dir) => {
    last = head;
    near.rotation.set(head[1] * RAD, -head[0] * RAD, 0, 'YXZ');
    far.rotation.set(head[1] * RAD, -(scene.heading + head[0]) * RAD, 0, 'YXZ');
    renderer.clear();
    renderer.render(world, far);
    renderer.clearDepth();
    renderer.render(jet, near);
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement ?? canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    draw(last);
  };
  canvas.addEventListener('webglcontextrestored', () => draw(last));
  return { canvas, draw, resize };
}
