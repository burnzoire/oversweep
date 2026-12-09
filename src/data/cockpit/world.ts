/**
 * A place in a cockpit drawing where an outside view goes: an empty group naming the view, which the page fills with a
 * picture rendered in 3D (`scripts/world-slots.ts`). The cockpit data stays free of three.js, so it still renders to
 * SVG at build time and in the tests.
 */
import type { RadarViewId } from './f16c/gm-ground.ts';

export type P3 = [number, number, number];
export type Sensor = 'whot' | 'bhot' | 'tv';
export type Aftermath = 'none' | 'blast' | 'burning';

/** World axes for all of these: feet, x east (or right of the approach), y north (or along it), z up. */
export type WorldSpec =
  | { k: 'strike'; at: P3; hdg: number; pitch: number; ridge: boolean; since: number; bomb?: P3; /** Rockets in flight: the launch point and the ground point they strike. */ rocket?: { from: P3; to: [number, number] } }
  | { k: 'takeoff'; u: number; eye: number; pitch: number; /** Feet right of runway 13's centreline, degrees right of its heading, and bank. */ v?: number; hdg?: number; roll?: number; /** A recovery to runway 13, by day or night: the sea off its threshold, and the threshold lit green. */ approach?: 'day' | 'night' }
  | { k: 'airfield' }
  | { k: 'depot'; jet: P3; aim: P3; fov: number; sensor: Sensor; aftermath: Aftermath; since: number; /** The pod's digital zoom: the video enlarged this many times without more detail. */ digital?: number }
  | { k: 'air'; fov: number; range: number; at: [number, number]; sensor: Sensor }
  | { k: 'still'; id: StillId }
  | { k: 'bandit'; pose?: BanditPose };

/**
 * A bandit seen from behind: `yaw` its nose swung left of straight away, `tilt` how far its back is turned to the eye,
 * `roll` its turn on the glass (counter-clockwise), all in radians; `span` the length its wingtip line covers, in the
 * drawing's units.
 */
export interface BanditPose { span: number; yaw: number; tilt: number; roll: number }

export type StillId =
  | 'mav-tv-wide' | 'mav-tv-bore' | 'mav-tv-narrow'
  | 'mav-ir-wide-boresight' | 'mav-ir-narrow-boresight' | 'tgp-ir-boresight'
  | 'mav-ir-wide-target' | 'mav-ir-narrow-target' | 'tgp-ir-target'
  | 'tgp-sa6' | 'tgp-sa11' | 'tgp-stpt' | 'tgp-runway' | 'tgp-apron-wide' | 'tgp-apron-naro'
  | RadarViewId;

const n = (v: number) => +v.toFixed(3);

/** The slot for `spec`, its picture to cover the box (x, y, width, height) in the drawing's units. */
export const worldSlot = (spec: WorldSpec, box: [number, number, number, number]) =>
  `<g data-world='${JSON.stringify(spec)}' data-box="${box.map(n).join(' ')}"></g>`;

/** HUD drawings are in mm about the boresight cross, at 25.9 px a degree in the guide figure's 3 px a mm. */
export const HUD_MM_DEG = 25.9 / 3;
/** The HUD world's focal length in the same mm: the camera is a flat projection, as a collimated combiner is. */
export const HUD_F = HUD_MM_DEG * 180 / Math.PI;
/** A box over the whole glass for a world that does not roll, [x, y, width, height] mm about the boresight. */
export const HUD_BOX: [number, number, number, number] = [-100, -20, 200, 160];
/** Half the side of the square drawn about the flight path marker for a rolling world: it covers the glass at any bank. */
export const HUD_ROLL_REACH = 150;

export interface Way { line: [number, number][]; w: number }
/** Whether a crown of radius `r` at a ground point stands clear of every road. */
export const offRoads = (ways: Way[], x: number, y: number, r: number) => ways.every(({ line, w }) => line.slice(1).every((b, i) => {
  const a = line[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) > w / 2 + r;
}));
