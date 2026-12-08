import { JET, GROUND } from './hud-ground.ts';

/**
 * Where the ground is on the F-16C's FCR ground map, shared by the format (`mfd-fcr-gm.ts`) and the radar picture
 * under it (`scripts/three/radar-ground.ts`). Pixels are those of the 660 px grid the MFD formats are traced on: the
 * jet at the bottom centre, 44.1 px a nautical mile on the 10 NM scale, the scanned sector's edges running out at 30°
 * to the horizontal from (245, 548) and (416.5, 548).
 */
export const GM_SCALE = 10;
export const GM_OWN: [number, number] = [330.75, 548];
export const GM_PX_NM = 441 / GM_SCALE;
export const GM_SECTOR = { left: 245, right: 416.5, bottom: 548 };
/** The square of the grid the picture covers: the MFD's glass. */
export const GM_GLASS = { x: 85, y: 85.5, size: 489 };

const H = (GROUND.heading * Math.PI) / 180;
const FWD = [Math.sin(H), Math.cos(H)], RIGHT = [Math.cos(H), -Math.sin(H)];

/** The pixel showing a ground point (NM east, north of the runway midpoint). */
export const gmPx = ([e, n]: [number, number]): [number, number] => {
  const dx = e - JET[0], dy = n - JET[1];
  return [GM_OWN[0] + (dx * RIGHT[0] + dy * RIGHT[1]) * GM_PX_NM, GM_OWN[1] - (dx * FWD[0] + dy * FWD[1]) * GM_PX_NM];
};
