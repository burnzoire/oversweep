/**
 * The flown parts of the JSOW procedure: a long level run at 25,000 ft whose held release is cued like CCRP, then a
 * second run on the target the pod picked out, released from inside the launch zone, with the wing that drops after a
 * single release. Paths, ranges, times and the amount of roll are illustrative.
 */
import { hudFont, jdamCue, type JdamCue } from '../data/cockpit/f16c/hud';
import { renderHudCue } from '../data/cockpit/render';
import { fromRelease, ground, makePath, type Fl } from '../data/cockpit/f16c/strike-flight';
import { onHud } from '../data/cockpit/f16c/strike-ground';
import { STEER_END, cueAt, flownReadings, onGlass, run } from './procedure-jdam';
import type { Frame } from './procedure-strike';

const NM = 6076.12, ALT = 25000, SPEED = 900;
const DLZ = { scale: 80, min: 5, max: 32, label: 'JIZ' };
type Point = [number, number];
const SITE: Point = [0, 0], DEPOT: Point = [-11000, 12000];
const sitePath = run(SITE, -40 * NM, 2.4, ALT, SPEED), depotPath = run(DEPOT, -150000, -3, ALT, SPEED);
/** `hold`: when the button goes down, 10 s before the cue reaches the marker; `rel`: the pair leaves at the edge of the zone. */
export const JSOW_T = { hold: 46.5, rel: 56.5 };
/** Seconds of flight left to the weapon as it leaves. */
const GLIDE = { site: 245, depot: 205 };
export const IMPACT_SECS = 10, ORBIT_SECS = 8;
const ORBIT_BANK = 30;

interface Look { ttr?: number; ttg?: number }
function frame(fl: Fl, target: Point, { ttr, ttg }: Look = {}): Frame {
  const td = onGlass(onHud(fl, fl.gam + fl.aoa, [target[0], target[1], 0]));
  const cue: JdamCue = { id: 'jsow-run', ...cueAt(fl, target), td, dlz: DLZ, ttr };
  return {
    r: {
      ...flownReadings(fl, target), 'hud.velocity': 370, 'hud.mach': 0.89,
      'hud.steerpoint': target === DEPOT ? 5 : 4, 'hud.steerpoint-distance': Math.round(ground(fl, target) / NM),
      'hud.ttg': Math.max(0, Math.round(ttg ?? ttr ?? ground(fl, target) / fl.v)),
    },
    x: { 'hud.harm-cues': 'jsow-run' }, artwork: { 'hud.harm-cues': renderHudCue(hudFont, jdamCue(cue)) },
  };
}

export const siteAt = (t: number) => frame(sitePath(t), SITE);
export const siteHeld = (t: number) => frame(sitePath(t), SITE, { ttr: JSOW_T.rel - t });
export const siteAway = frame(sitePath(JSOW_T.rel), SITE, { ttg: GLIDE.site });

export const depotAt = (t: number) => frame(depotPath(t), DEPOT);
export const depotAway = frame(depotPath(STEER_END), DEPOT, { ttg: GLIDE.depot });
/** The single release leaves the right wing heavy: it sinks, and the nose wanders off the line. */
const dropping = fromRelease(depotPath, STEER_END, [[0, 0]], [[0, 0], [1, 2], [4, 13], [20, 16]]);
export const WING_SECS = 6;
export const wingAt = (s: number) => frame(dropping(s), DEPOT, { ttg: GLIDE.depot - s });
const dropped = dropping(WING_SECS);
const trimmed: Fl = { ...dropped, roll: 0 };
export const trimmedFrame = frame(trimmed, DEPOT, { ttg: GLIDE.depot - 20 });
/** After the trim the jet rolls into a gentle turn to keep its distance from the target while the weapon flies. */
const turning = makePath({ start: trimmed, roll: [[0, 0], [4, ORBIT_BANK]] });
/** Seconds of weapon flight left `sec` seconds into the turn. */
export const orbitTtg = (sec: number) => GLIDE.depot - 20 - sec;
export const orbitAt = (sec: number) => frame(turning(sec), DEPOT, { ttg: orbitTtg(sec) });
/** The last seconds of the second weapon's flight, still turning: `s` runs up to 0 at the hit. */
export const impactAt = (s: number) => frame(turning(ORBIT_SECS + IMPACT_SECS + s), DEPOT, { ttg: Math.max(0, -s) });
/** What the pod sees `sec` seconds into the turn: slant range to the depot in NM, and the bearing the jet looks along. */
export const podLook = (sec: number) => {
  const f = turning(sec), dx = DEPOT[0] - f.x, dy = DEPOT[1] - f.y;
  return { nm: Math.hypot(Math.hypot(dx, dy), ALT) / NM, bearing: (Math.atan2(dx, dy) * 180) / Math.PI };
};
