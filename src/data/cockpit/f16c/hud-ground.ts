import plan from '../../airfield-plans/abu-al-duhur.json' with { type: 'json' };
import { HUD_BOX, worldSlot } from '../world.ts';

/**
 * The ground seen through the HUD in the markpoint procedures: Abu al-Duhur air base 4 NM ahead, from the airfield's
 * map data (OpenStreetMap, `airfield-plans/abu-al-duhur.json`: runways, taxiways, aprons, hangars). This is the
 * layout; `scripts/three/hud-worlds.ts` draws it in 3D under the HUD's own symbology.
 *
 * Scene: the jet is level at 3,000 ft above the ground, heading 267° (the line of the runway), 4 NM east of the
 * midpoint of the southern runway. The HUD frame (boresight at 575, 52.4 in the p. 90 figure's pixels, 25.9 px a
 * degree, 3.0 px a mm) is the one `hud.ts` uses; the horizon is `PITCH` degrees below the boresight, where the
 * flight path marker sits in level flight. Texture fields are scattered by a seeded generator: they stand for
 * farmland and are not mapped.
 */
export const GROUND = { pitch: 3.74, heading: 267, agl: 3000, range: 4 } as const;
const B: [number, number] = [575, 52.4], DEG = 25.9;
/** The HUD's boresight (figure px) and px a degree, for symbols placed by angle such as the steerpoint diamond. */
export const HUD_FRAME = { bore: B, deg: DEG } as const;
const FT = 1 / 6076.12;
/** HUD px a unit of tangent: the world behind is a flat projection. */
const F = (DEG * 180) / Math.PI;
const H = (GROUND.heading * Math.PI) / 180;
const FWD: [number, number] = [Math.sin(H), Math.cos(H)];
const RIGHT: [number, number] = [Math.cos(H), -Math.sin(H)];
export const [LAT0, LON0] = [(35.732934 + 35.731725) / 2, (37.087827 + 37.120655) / 2];
export const NM_LAT = 60, NM_LON = 60 * Math.cos((LAT0 * Math.PI) / 180);
/** A point's east and north offset in NM from the southern runway's midpoint. */
export const en = ([lat, lon]: [number, number]): [number, number] => [(lon - LON0) * NM_LON, (lat - LAT0) * NM_LAT];
export const JET: [number, number] = [-GROUND.range * FWD[0], -GROUND.range * FWD[1]];

/** Where a ground point (east, north NM from the runway midpoint) is in the HUD, in the figure's pixels; undefined behind or beside the jet. */
export function groundPoint([e, n]: [number, number]): [number, number] | undefined {
  const dx = e - JET[0], dy = n - JET[1];
  const f = dx * FWD[0] + dy * FWD[1], r = dx * RIGHT[0] + dy * RIGHT[1];
  if (f < 0.25) return undefined;
  const tilt = (GROUND.pitch * Math.PI) / 180, h = GROUND.agl * FT;
  const ahead = f * Math.cos(tilt) - h * Math.sin(tilt), below = f * Math.sin(tilt) + h * Math.cos(tilt);
  return [B[0] + (r / ahead) * F, B[1] + (below / ahead) * F];
}
/** The runway midpoint (the markpoint's landmark), in the figure's pixels. */
export const MIDPOINT = groundPoint([0, 0])!;
/** Where the flight path marker sits in the level flight of the scene (on the horizon). */
export const FPM_AT: [number, number] = [B[0], B[1] + Math.tan((GROUND.pitch * Math.PI) / 180) * F];

interface Feature { type: string; line?: [number, number][]; rings?: [number, number][][] }
const features = plan.features as unknown as Feature[];
const of = (type: string) => features.filter(f => f.type === type);
const rings = (type: string) => of(type).flatMap(f => f.rings!.map(r => r.map(en)));

export const AERODROME = (plan.aerodrome.rings as unknown as [number, number][][]).map(r => r.map(en));
export const APRONS = rings('apron');
export const HANGARS = rings('hangar');
export const TAXIWAYS = of('taxiway').map(f => f.line!.map(en));
export const RUNWAYS = of('runway').map(f => f.line!.map(en));

/** Farmland patches, east and north NM: scattered by a seeded generator, so they are the same on every build. */
export const FIELDS: { ring: [number, number][]; fill: string }[] = (() => {
  let s = 7;
  const rand = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  const tones = ['#85704d', '#9a8458', '#6d6342', '#a08c60', '#66603f', '#7d7550'];
  return Array.from({ length: 70 }, () => {
    const f = 0.7 + rand() ** 1.6 * 9, r = (rand() - 0.5) * 2 * (0.35 * f + 0.4);
    const len = 0.12 + rand() * 0.5, wid = 0.08 + rand() * 0.3, tall = rand() < 0.5;
    const [dE, dN] = tall ? [wid, len] : [len, wid];
    const [e, n] = [JET[0] + f * FWD[0] + r * RIGHT[0], JET[1] + f * FWD[1] + r * RIGHT[1]];
    return { ring: [[e, n], [e + dE, n], [e + dE, n + dN], [e, n + dN]] as [number, number][], fill: tones[Math.floor(rand() * tones.length)] };
  });
})();

export const airfieldGround = () => worldSlot({ k: 'airfield' }, HUD_BOX);
