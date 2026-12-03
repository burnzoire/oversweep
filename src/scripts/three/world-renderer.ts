/** Draws any outside view into a picture, with one WebGL context shared by every slot on the page. */
import * as THREE from 'three';
import type { WorldSpec } from '../../data/cockpit/world';
import { hudWorld } from './hud-worlds';
import { podWorld } from './pod-worlds';
import type { Box } from './scenery';
import { stillWorld } from './still-worlds';

let renderer: THREE.WebGLRenderer | undefined;
function context() {
  if (renderer) return renderer;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, logarithmicDepthBuffer: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

/** Whether the browser has taken the WebGL context away; it then renders nothing, silently, until it gives it back. */
export const lost = () => context().getContext().isContextLost();

/** Throws if WebGL is unavailable. */
export function start(restored: () => void) {
  context().domElement.addEventListener('webglcontextrestored', restored);
}

/** The picture of `spec` over `box`, `width` px wide. */
export function picture(spec: WorldSpec, box: Box, width: number): Promise<Blob> {
  const r = context();
  const shot = spec.k === 'still' ? stillWorld(spec.id) : spec.k === 'depot' || spec.k === 'air' ? podWorld(spec, box) : hudWorld(spec, box);
  r.setSize(width, Math.round((width * box[3]) / box[2]), false);
  r.setClearColor(0, 0);
  r.render(shot.scene, shot.camera);
  if (lost()) return Promise.reject(new Error('WebGL context lost'));
  return new Promise((resolve, reject) => r.domElement.toBlob(b => (b ? resolve(b) : reject(new Error('No picture'))), 'image/webp', 0.92));
}
