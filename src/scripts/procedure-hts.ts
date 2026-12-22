/**
 * F-16C HARM Targeting System (HTS) familiarization on the shared cockpit panels.
 *
 * The panels move their own controls and report each move as `cockpit:change`;
 * this script owns the procedure. The MFD and DED only report presses, so what
 * a press does to them lives here: the right MFD's HAD page (one tactical
 * picture in the states the steps pass through, see `mfd-had.ts`) and the DED
 * page, sent back with `cockpit:indicate`. Every step changes a display, so
 * each waits for the reader to confirm what it shows.
 */
import { ACM_FRAME_SECS, ACM_LOCKS, acmScanPage } from '../data/cockpit/f16c/mfd-fcr-gun';
import { HMCS_ALIGN_SLEW } from '../data/cockpit/f16c/hmcs-view';
import { showStep, type Slots } from './procedure-layout';
import { scrubKeys } from './procedure-player';
import { startHelmetView, type HelmetView } from './helmet-view';
import { AIR, GROUND_MARK, between, type Dir, type HelmetScene, type HelmetState } from '../data/cockpit/f16c/helmet';

import { HAD_SLEW, HADH, HADX } from '../data/cockpit/f16c/mfd-had';
import { MAV_D_SLEW3, MAV_D_SLEW7, MAV_SLEW } from '../data/cockpit/f16c/mfd-maverick';
import { TGP_SLEW_B, TGP_SLEW_G, TGP_SLEW_J, TGP_SLEW_T, GB_LASE_S, GB_STOP_S, gbImpactPage, gbRange, jsImpactPage } from '../data/cockpit/f16c/mfd-tgp';
import { AIM_SLEW, FCR_SLEW, aimFcr } from '../data/cockpit/f16c/mfd-fcr';
import { TWO_SLEW } from '../data/cockpit/f16c/mfd-fcr-two';
import { SHOT_SLEW } from '../data/cockpit/f16c/mfd-fcr-shots';
import { GUN_RADAR, GUN_VISUAL, type GunMoment } from '../data/cockpit/f16c/gun-scene';
import { SRM_SLEW } from '../data/cockpit/f16c/mfd-fcr-srm';
import { FCR_SHOT, NP_SHOT, type SrmMoment } from '../data/cockpit/f16c/aim9-scene';
import { DT_SHOT, TWS_SHOT, type Moment as ShotMoment } from '../data/cockpit/f16c/aim120-multi-scene';
import { GM_FIX_SLEW, GM_SLEW, GT_SLEW, GX_SLEW, SE_SLEW } from '../data/cockpit/f16c/mfd-fcr-gm';
import { SCENE_MOTIONS, sampleScene, sceneFrame, type SceneFrame, type SceneMotion } from '../data/cockpit/f16c/aim120-scene';
import { aimCue, boreAwayCue, ccrpCue, hudFont, hudPx, markCue } from '../data/cockpit/f16c/hud';
import { BOMB_HUD, BOMB_X, ccip, ccrp, groundOf, popup, rocket, studyFrame, studyView, toss, type Frame as StrikeFrame } from './procedure-strike';
import { JDAM_SLEW, STEER_END, jdamPre, jdamVis, visBeforeFrame, visSlewFrame, wcmdPre, JDAM_CUED } from './procedure-jdam';
import { IMPACT_SECS, JSOW_T, ORBIT_SECS, WING_SECS, depotAt, depotAway, impactAt, orbitAt, orbitTtg, podLook, siteAt, siteAway, siteHeld, trimmedFrame, wingAt } from './procedure-jsow';
import { FPM_AT, GROUND, HUD_FRAME, MIDPOINT } from '../data/cockpit/f16c/hud-ground';
import { FCR_DRIFT, FIX_DRIFT, HSD_BULL, HSD_BULL_SLEW, HSD_HEADING, JET, NAV_TO_3, SPT, bearingRange } from '../data/cockpit/f16c/mfd-hsd';
import { mfdDisplay } from '../data/cockpit/f16c/mfd';
import { T as TO_T, TAKEOFF, takeoffAt, takeoffHud } from '../data/cockpit/f16c/takeoff-motion';
import { takeoffGround } from '../data/cockpit/f16c/takeoff-ground';
import { LEGS as AP, START as AP_START, autopilotReadings, steerpointOnHud, type Leg as ApLeg, type State as ApState, type Steerpoint } from '../data/cockpit/f16c/autopilot-motion';
import { ILS, PATTERN, STRAIGHT_IN, approachEhsi, approachHud, ilsHud, indexerLight, sight, type Flight } from '../data/cockpit/f16c/approach-motion';
import { renderHudCue, renderMfdPage } from '../data/cockpit/render';

interface StepDo { control: string; to: string; on?: 'press' | 'release'; /** ms it must be held before the press counts (a long press), when the next step lets go. */ hold?: number; /** The step is the hold itself: it counts once held, and this is said if let go early. */ early?: string; /** Presses it takes (each short of the last shows `after['<step>-<n>']`). */ times?: number; /** Positions the control passes on the way to `to`. */ through?: string[] }
interface Typing { keys: string[]; pages: string[] }
interface Step { id: string; panels: string[]; hints?: string[]; do?: StepDo; also?: StepDo[]; type?: Typing; confirm?: string; /** A knob turned until the scenario's `knob` reading shows `to`, `per` units a click. */ turn?: { control: string; to: number; per: number } }
interface Config { slots?: Slots[];  aircraft: string; model: string; initial: Record<string, string>; labels: Record<string, string>; names: Record<string, string>; orders: Record<string, string[]>; steps: Step[] }
/** `pod`: ms of pod warm-up left (-1 off); `cur`: the HAD cursor while it is slewed by hand (page units); the rest name pages. */
interface State { /** Lamps lit (`panel.lamp`). */ lit: string[]; pod: number; /** The running warm-up (index into the scenario's). */ wk: number; mfd: string; left: string; ded: string; cur: [number, number]; /** Pages of other panels' indicators (`hud.master-arm`), by indicator. */ x: Record<string, string>; /** Other panels' number readings (`hud.slant-range`), by indicator. */ r?: Record<string, number>; scene?: SceneFrame; artwork?: Record<string, string>; /** The jet on the pattern diagram: feet along and right of the runway, heading right of it. */ jet?: [number, number, number]; /** Pages shown on every other half second, for a flashing indication. */ blink?: { ded?: string; x?: Record<string, string> } | null; helmet?: HelmetState }
type Pages = Partial<Pick<State, 'mfd' | 'left' | 'ded' | 'x' | 'r' | 'scene' | 'artwork' | 'lit' | 'jet' | 'blink'>> & { helmet?: Partial<HelmetState> };

/**
 * What each procedure's steps do to the displays. `after`: the pages once a step's moves are made; `slew`: the step
 * whose cursor is steered by hand (from page `on`, drawn as `free`, ending on `done` once on `target`); `scans`: a
 * step that plays pages in turn, one per HTS scan, before its button is offered.
 */
/** A step done by turning the head to within `reach` degrees of `at`. */
interface HeadTurn { step: string; at: Dir; reach: number; done: string; then?: Pages }
interface Scenario {
  initial: Pages; after: Record<string, Pages>;
  /** The helmet view panel: its scene, its state as the procedure starts and the steps done by looking. */
  helmet?: { scene: HelmetScene; start: HelmetState; looks: HeadTurn[] };
  /** The country behind the HUD, drawn from the full readings each time the displays are redrawn. */
  ground?: (readings: Record<string, number>) => string;
  /** `display`: the MFD the cursor is on (the right one unless named); `what`: the prompt's name for the thing steered onto. */
  slew: Slew | Slew[];
  /**
   * A warm-up the step that starts it waits out (the HTS pod's 30 s by default): its button counts down the jet's
   * `secs`, compressed to `ms`; `busy` and `ready` are the prompts; `after` the pages once it is over.
   */
  warm?: Warm | Warm[];
  /**
   * A step with timed pages or interpolated scene frames. The timeline is in seconds; `ms` is real
   * milliseconds per interval for pages, or the full playback duration for a scene.
   */
  scans?: Scan | Scan[];
  /** Pages a step shows as it opens (a look step that adds a teaching overlay). */
  enter?: Record<string, Pages>;
  /** The display a step's `type` keys write to, where it is not the DED. */
  typeOn?: Record<string, 'left' | 'mfd'>;
  /** The reading a step's `turn` knob sets. */
  knob?: string;
  /** Controls that move by themselves once a step's move is made (a switch that trips). */
  trips?: Record<string, Record<string, string>>;
  /** Controls that move by themselves as a step opens, in a procedure the reader only watches. */
  moves?: Record<string, Record<string, string>>;
  /**
   * A knob turned by hand to a setting (ANT ELEV): each position shows `page` with `{pos}` replaced by the position id,
   * on the `display` MFD; the step is done while the knob is at one of `ok`. Later steps' pages may name `{dial}`,
   * the position it was left at. `near`: the prompt when the knob is off `ok`.
   */
  dial?: Dial | Dial[];
}
interface Dial { step: string; control: string; page: string; ok: string[]; /** Positions where the thing looked for shows, but off `ok`. */ seen: string[]; display: 'left' | 'right'; prompt: string; near: string; done: string }
/** A slew: from page `on` (drawn as `free` while slewed), ending on `done` once the cursor is within `reach` of `target`. Several may run, one per step. */
interface Slew { /** For an MFD slew whose page changes with the cursor (a readout that follows it): the `free` page with the cursor at `at`, redrawn as it moves. */ page?: (at: [number, number]) => Parameters<typeof renderMfdPage>[2]; /** A display other than the MFDs whose cursor is slewed (`hmcs-view.display`): its pages are in `x`. */ panel?: string; /** Moved by dragging that display (or the arrow keys on it), as the head moves, not with the RDR CURSOR switch. */ drag?: boolean; /** What the reader is told to do, in place of the RDR CURSOR prompt. */ prompt?: string; /** For a `hud` slew with a `cue`: the HUD readings with it at `at`. */ readings?: (at: [number, number]) => Record<string, number>; /** For a `hud` slew of something other than the mark cue: what is drawn with it at `at`. */ cue?: (at: [number, number]) => Parameters<typeof renderHudCue>[1]; /** The HUD mark cue is slewed (on the HUD's `harm-cues` pages: `on` caged, `free` while moving, `done` on the target) rather than an MFD cursor; `cur` and `box` are HUD figure pixels. */ hud?: boolean; /** What the prompt calls the thing moved (the cursor, by default). */ noun?: string; /** Whether the thing steered is a cursor (the FCR's, on the left MFD) rather than crosshairs. */ cursor?: boolean; step: string; on: string; free: string; done: string; target: [number, number]; start: [number, number]; reach: number; speed: number; box: [number, number, number, number]; display?: 'left' | 'right'; what?: string; along?: [number, number]; freeOnMove?: boolean; /** Pages once the target is reached. */ then?: Pages }
/**
 * `advance`: the step has no button; it moves on by itself when the playback ends.
 * `hold`: the playback runs only while the reader holds this control (pausing when it is let go, with `holdPrompt`), and its
 * Play button and scrubber stay off until it has played through.
 */
interface ScanTiming { step: string; secs: number[]; ms: number; caption: string; display?: 'left' | 'right'; prompt?: string; advance?: boolean; /** The playback waits for the step's own control and then plays through whether or not it is held. */ fire?: boolean; hold?: { control: string; to: string }; holdPrompt?: string }
/** Whether a control is at a position now (the trigger the reader is still holding). */
type Held = (control: string, to: string) => boolean;
type Scan = ScanTiming & (
  | { pages: (string | Pages)[]; motion?: never; sample?: never }
  | { motion: SceneMotion; pages?: never; sample?: never }
  | { sample: (seconds: number, held: Held) => Pages; pages?: never; motion?: never }
);
interface Warm { step: string; secs: number; ms: number; busy: string; ready: string; label: string; after?: Pages }

const aimScan = (step: keyof typeof SCENE_MOTIONS, caption: string, prompt: string): Scan => {
  const motion = SCENE_MOTIONS[step];
  return { step, motion, secs: motion.keyframes.map(key => key.seconds), ms: motion.ms, caption, prompt };
};

const boreAway: Scan = {
  step: 'away',
  secs: SCENE_MOTIONS.away.keyframes.map(key => key.seconds),
  ms: SCENE_MOTIONS.away.ms,
  caption: 'of playback',
  prompt: 'Watch the smoke trail. Replay it or drag through it below.',
  sample(seconds) {
    const cue = boreAwayCue(sampleScene(SCENE_MOTIONS.away, seconds).trail);
    return { x: { 'hud.harm-cues': cue.id }, artwork: { 'hud.harm-cues': renderHudCue(hudFont, cue) } };
  },
};

// The flight path stays on the horizon in this level-flight scene.
const levelHud = (pitch: number) => ({ 'hud.pitch': pitch, 'hud.fpm-elevation': -pitch });

const HUD_CAP = { 'hud.altitude': 28000, 'hud.velocity': 370, 'hud.mach': 0.92, 'hud.heading': 360, 'hud.pitch': 0, 'hud.roll': 0, 'hud.fpm-azimuth': 0, 'hud.fpm-elevation': 0, 'hud.steerpoint-azimuth': 0, 'hud.steerpoint-elevation': -24.7, 'hud.steering-cue': 0, 'hud.slant-range': 11, 'hud.steerpoint-distance': 10, 'hud.steerpoint': 1, 'hud.ttg': 65, 'hud.radar-alt': 27000 };

// HUD mark: the jet 4 NM short of the runway midpoint, level at 3,000 ft above the ground (3,820 ft on the altimeter, the field at 820 ft).
// The steerpoint diamond sits where the selected steerpoint is: steerpoint 3 on the horizon, 34 NM out and a little left, or the markpoint on the ground ahead.
const diamond = (to: [number, number], agl: number = GROUND.agl) => {
  const { brg, nm } = bearingRange(JET.start, to);
  const az = ((brg - HSD_HEADING + 540) % 360) - 180, h = agl / 6076.12, rad = Math.PI / 180;
  // Placed by the same flat projection as the ground behind the glass (`groundPoint`), so it stays on its landmark.
  const f = nm * Math.cos(az * rad), tilt = GROUND.pitch * rad, ahead = f * Math.cos(tilt) - h * Math.sin(tilt);
  if (ahead <= 0) return { az, down: GROUND.pitch + Math.atan(h / nm) / rad, nm };
  return { az: (nm * Math.sin(az * rad)) / ahead / rad, down: (f * Math.sin(tilt) + h * Math.cos(tilt)) / ahead / rad, nm };
};
const steering = (az: number, nm: number) => ({ 'hud.steering-cue': +az.toFixed(1), 'hud.steering': +az.toFixed(0), 'hud.steerpoint-distance': Math.round(nm), 'hud.slant-range': +nm.toFixed(1), 'hud.ttg': Math.round((nm / 330) * 3600) });
const hudDiamond = (to: [number, number], n: number) => {
  const d = diamond(to);
  return { 'hud.steerpoint-azimuth': +d.az.toFixed(1), 'hud.steerpoint-elevation': -+d.down.toFixed(1), ...steering(d.az, d.nm), 'hud.steerpoint': n };
};
const HUD_MARK = { 'hud.altitude': 3820, 'hud.velocity': 350, 'hud.mach': 0.57, 'hud.heading': HSD_HEADING, 'hud.roll': 0, 'hud.fpm-azimuth': 0, 'hud.g': 1, 'hud.max-g': 2.4, 'hud.radar-alt': GROUND.agl, ...levelHud(GROUND.pitch), ...hudDiamond(SPT[3], 3) };
// Navigation updates: the HUD mark scene with steerpoint 4 on the runway midpoint, drawn where the drifted INS puts it until a fix.
const FIX_HUD = { ...HUD_MARK, ...hudDiamond(FIX_DRIFT, 4) };
const FIXED_HUD = hudDiamond(SPT.mark, 4);
const HUD_NAV = { 'hud.screen': 'on', 'hud.ground': 'airfield', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'none', 'hud.soi': 'off', 'hud.slant-range-source': 'b' };
/** The steerpoint diamond slewed by hand to `at` (HUD figure px), with the steering and range to the ground under it. */
const diamondAt = ([x, y]: [number, number]) => {
  const az = (x - HUD_FRAME.bore[0]) / HUD_FRAME.deg, down = (y - HUD_FRAME.bore[1]) / HUD_FRAME.deg;
  const rad = Math.PI / 180, tilt = GROUND.pitch * rad, h = GROUND.agl / 6076.12, d = down * rad;
  const fwd = (h * (Math.cos(tilt) + d * Math.sin(tilt))) / Math.max(d * Math.cos(tilt) - Math.sin(tilt), 0.001);
  const side = az * rad * (fwd * Math.cos(tilt) - h * Math.sin(tilt));
  return { 'hud.steerpoint-azimuth': +az.toFixed(2), 'hud.steerpoint-elevation': -+down.toFixed(2), ...steering(Math.atan2(side, fwd) / rad, Math.min(Math.hypot(fwd, side), 99)) };
};
const driftAt: [number, number] = (() => { const d = diamond(FIX_DRIFT); return [HUD_FRAME.bore[0] + d.az * HUD_FRAME.deg, HUD_FRAME.bore[1] + d.down * HUD_FRAME.deg]; })();
// Takeoff: an AB takeoff from the start of Batumi's runway 13 (takeoff-motion.ts). Every frame redraws the ground behind the HUD.
const WHEELS = ['landing-gear.wheels-nose', 'landing-gear.wheels-left', 'landing-gear.wheels-right'];
const NWS_LIT = 'ar-nws-indicator.ar-nws';
const ENGINE = (rpm: number, noz: number, ftit: number, oil: number) => ({ 'engine-instruments.rpm': rpm, 'engine-instruments.noz-pos': noz, 'engine-instruments.ftit': ftit, 'engine-instruments.oil': oil, 'hyd-pressure.hyd-a': 3000, 'hyd-pressure.hyd-b': 3000 });
const TAKEOFF_STEERPOINT = { 'hud.steerpoint-distance': 20, 'hud.slant-range': 20, 'hud.steerpoint': 1, 'hud.ttg': 0 };
let lastTakeoff: { key: number; pages: Pages } | undefined;
/** One frame of the roll: the readings, the ground behind the HUD and the lamps (the gear lights follow its travel; NWS stays lit until it is disengaged). */
const takeoffPages = (seconds: number, nws: boolean): Pages => {
  const key = Math.round(seconds * 30) * 2 + (nws ? 1 : 0);
  if (lastTakeoff?.key === key) return lastTakeoff.pages;
  const f = takeoffAt(Math.round(seconds * 30) / 30);
  const transit = f.gear < 1 && f.gear > 0;
  const lit = [...(f.gear >= 1 ? WHEELS : []), ...(transit ? ['landing-gear.gear-handle-light'] : []), ...(nws ? [NWS_LIT] : [])];
  const r = { ...takeoffHud(f), ...TAKEOFF_STEERPOINT, 'hud.ttg': Math.round((20 / Math.max(f.kt, 150)) * 3600) };
  const pages = { r, lit, artwork: { 'hud.ground': takeoffGround({ u: f.u, eye: TAKEOFF.eye + f.agl, pitch: f.pitch }) } };
  lastTakeoff = { key, pages };
  return pages;
};
const rollScan = (step: string, from: number, to: number, nws: boolean, caption: string, prompt: string): Scan => ({ step, secs: [from, to], ms: (to - from) * 1000, caption, prompt, sample: s => takeoffPages(s, nws) });
const FRAME0 = takeoffAt(0);
// The recoveries to Batumi's runway 13 (approach-motion.ts): straight-in, the overhead pattern and the night ILS.
interface Look { gear?: boolean; nws?: boolean; ehsi?: 'tacan' | 'ils'; night?: boolean; ils?: 'mode' | 'loc' | 'on'; plan?: boolean; brakes?: boolean; transit?: boolean }
/** How far ahead of a turn the ILS steering circle calls for its bank (s). */
const STEER_LEAD = 1.5;
/** One frame of a recovery: the readings, the ground behind the HUD and the lamps (the AoA indexer always, the gear lights with the gear down, NWS once engaged). */
const recoveryPages = (flight: Flight, seconds: number, o: Look): Pages => {
  const t = Math.round(seconds * 30) / 30, f = flight.at(t);
  const lit = [...(o.gear ? WHEELS : []), `aoa-indexer.${indexerLight(f.aoa)}`, ...(o.nws ? [NWS_LIT] : []), ...(o.transit ? ['landing-gear.gear-handle-light'] : [])];
  const r = { ...approachHud(f), 'hud.alow': 200, ...(o.ehsi ? approachEhsi(f, o.ehsi) : {}), ...(o.ils ? ilsHud(f, o.ils === 'on', flight.at(t + STEER_LEAD).roll) : {}) };
  return {
    r, lit, x: { 'hud.gear-cues': o.gear ? 'down' : 'none', ...(o.ils ? { 'hud.ils-cues': o.ils } : {}), ...(o.brakes ? { 'landing-gear.speed-brake': 'open' } : {}) },
    artwork: { 'hud.ground': takeoffGround({ ...sight(f), approach: o.night ? 'night' : 'day' }) },
    ...(o.plan ? { jet: [f.u, f.v, f.hdg] as [number, number, number] } : {}),
  };
};
/** A playback from `from` to `to` seconds of a flight; `look` may change as it plays. */
const flightScan = (step: string, flight: Flight, from: number, to: number, ms: number, prompt: string, look: Look | ((t: number) => Look)): Scan => ({
  // To the scrubber's step, so that dragging to the end reaches it.
  step, secs: [+from.toFixed(2), +to.toFixed(2)], ms, caption: 'of the flight', prompt: `${prompt} Replay it or drag through it below.`, sample: s => recoveryPages(flight, s, typeof look === 'function' ? look(s) : look),
});
/** From the overrun to clear of the runway. */
const rolloutScans = (flight: Flight, o: Look): Scan[] => {
  const T = flight.T;
  return [
    flightScan('flare', flight, T.flare, T.touch - 0.5, 4000, 'Watch the marker move down the runway as the nose comes up.', o),
    flightScan('touchdown', flight, T.touch - 0.5, T.touch + 1.5, 4000, 'Watch the main wheels touch.', o),
    flightScan('aerobrake', flight, T.touch + 1.5, T.lower, 7000, 'Watch the speed fall with the nose held up.', o),
    flightScan('nose', flight, T.lower, T.noseDown, 4000, 'Watch the horizon rise as the nose comes down.', o),
    flightScan('brakes', flight, T.noseDown, T.speedbrake, 3000, 'Watch the speed fall under the wheel brakes.', o),
    flightScan('slow-30', flight, T.speedbrake, T.nws, 6000, 'Watch the jet slow to taxi speed.', o),
    flightScan('exit', flight, T.nws, T.corner, 10000, 'Watch the jet roll toward the exit and slow (the long roll is speeded up).', { ...o, nws: true }),
    flightScan('turn-off', flight, T.corner, T.end, Math.round((T.end - T.corner) * 650), 'Watch the jet turn off the runway.', { ...o, nws: true }),
  ];
};
const HUD_RECOVERY = { 'hud.screen': 'on', 'hud.ground': 'takeoff', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'none', 'hud.soi': 'off', 'hud.slant-range-source': 'b' };
/** The displays as a recovery opens. */
const recoveryStart = (flight: Flight, o: Look, x: Record<string, string> = {}): Pages => {
  const p = recoveryPages(flight, 0, o);
  return { mfd: 'off', left: 'off', ded: 'off', ...p, x: { ...HUD_RECOVERY, 'landing-gear.speed-brake': 'closed', ...p.x, ...x } };
};
/** The EHSI's readings in the route procedure (heading and course 270°): steerpoint 2, 22 NM dead ahead; steerpoint 3, 40 NM on 285°. */
const ROUTE_EHSI = {
  2: { 'ehsi.heading': 270, 'ehsi.heading-set': 270, 'ehsi.course': 270, 'ehsi.course-set': 270, 'ehsi.bearing': 270, 'ehsi.range': 22, 'ehsi.deviation': 0 },
  3: { 'ehsi.heading': 270, 'ehsi.heading-set': 270, 'ehsi.course': 270, 'ehsi.course-set': 270, 'ehsi.bearing': NAV_TO_3.brg, 'ehsi.range': NAV_TO_3.nm, 'ehsi.deviation': 2.5 },
};
const EHSI_ON = { 'ehsi.screen': 'on', 'ehsi.mode': 'nav', 'ehsi.to-from': 'none', 'ehsi.notice': 'none', 'ehsi.warning': 'none' };
/** The gear, speed brake and runway steps that every flown recovery shares; `look` is the displays at that moment. */
const gearAfter = (flight: Flight, t: number, o: Look): Record<string, Pages> => {
  const down = recoveryPages(flight, t, { ...o, gear: true });
  return { gear: down, 'brakes-open': { x: { 'landing-gear.speed-brake': 'open' } }, nws: { lit: recoveryPages(flight, flight.T.nws, { gear: true, nws: true }).lit } };
};
const straightScenario = (): Scenario => {
  const F = STRAIGHT_IN, T = F.T, tcn: Look = { ehsi: 'tacan' }, config = T.course + 6, slowed = T.course + 36;
  const start = recoveryStart(F, tcn, EHSI_ON);
  return {
    // On the course as found, 100, the desired course lies far to the right.
    initial: { ...start, r: { ...start.r, 'ehsi.course': 100, 'ehsi.course-set': 100, 'ehsi.deviation': 2.5 } },
    after: {
      'mode-1': { x: { 'ehsi.mode': 'nav-pls' } }, mode: { x: { 'ehsi.mode': 'tcn', 'ehsi.to-from': 'to' } },
      course: { r: { 'ehsi.course': 124, 'ehsi.course-set': 124, 'ehsi.deviation': approachEhsi(F.at(0), 'tacan')['ehsi.deviation'] } },
      ...gearAfter(F, config, tcn),
    },
    slew: [],
    scans: [
      flightScan('intercept', F, 0, T.turn, 8000, 'Watch the deviation bar come in.', tcn),
      flightScan('turn', F, T.turn, config, 8000, 'Watch the turn onto the course.', tcn),
      flightScan('slow', F, config, slowed, 8000, 'Watch the speed come back and the nose rise.', { ...tcn, gear: true }),
      flightScan('glide', F, slowed, T.glide + 14, 10000, 'Watch the marker ease down as the threshold reaches the dashed line.', { ...tcn, gear: true }),
      flightScan('approach', F, T.glide + 14, T.flare, 12000, 'Watch the runway come up (speeded up).', { ...tcn, gear: true }),
      ...rolloutScans(F, { gear: true }),
    ],
  };
};
const patternScenario = (): Scenario => {
  const F = PATTERN, T = F.T, plan: Look = { plan: true }, down: Look = { plan: true, gear: true, brakes: true };
  const gearAt = T.breakEnd + 2, spacing = T.breakEnd + 8;
  return {
    initial: recoveryStart(F, plan, { 'landing-gear.speed-brake': 'closed' }),
    after: {},
    slew: [],
    scans: [
      flightScan('initial', F, 0, T.breakStart, 7000, 'Watch the run up the runway.', plan),
      { ...flightScan('break', F, T.breakStart, T.breakEnd, 10000, 'Watch the level break.', { ...plan, brakes: true }), fire: true },
      { ...flightScan('downwind', F, T.breakEnd, spacing, 6000, 'Watch the gear lights come on downwind.', s => ({ plan: true, brakes: true, gear: s >= gearAt, transit: s < gearAt })), fire: true },
      { ...flightScan('spacing', F, spacing, T.lead, 6000, 'Watch the speed come back toward the base point.', down), fire: true },
      flightScan('base', F, T.lead, T.base + 10, 8000, 'Watch the nose lower and the turn begin.', down),
      flightScan('final-turn', F, T.base + 10, T.rollout - 2, 10000, 'Watch the runway swing into view.', down),
      flightScan('final', F, T.rollout - 2, T.rollout + 10, 6000, 'Watch the wings roll level on final.', down),
      flightScan('land', F, T.rollout + 10, T.touch + 3, 12000, 'Watch the flare and touchdown.', down),
    ],
  };
};
const ilsScenario = (): Scenario => {
  const F = ILS, T = F.T, config = T.course + 6, slowed = T.course + 46;
  // The jet starts within the localizer's reception, so its symbols come up with the PLS mode.
  const nav: Look = { ehsi: 'ils', night: true }, loc: Look = { ...nav, ils: 'loc' }, both: Look = { ...nav, ils: 'on', gear: true };
  // Until a PLS mode is selected the EHSI shows the way to the field.
  return {
    initial: { ...recoveryStart(F, { ehsi: 'tacan', night: true }, { ...EHSI_ON, 'hud.ils-cues': 'none' }), ded: 'cni' },
    after: {
      tils: { ded: 'ils-tils' }, 'frq-field': { ded: 'ils-frq' }, 'crs-field': { ded: 'ils-crs' },
      pls: { ...recoveryPages(F, 0, loc), x: { 'ehsi.mode': 'nav-pls', 'hud.ils-cues': 'loc' } },
      ...gearAfter(F, config, loc),
    },
    slew: [],
    scans: [
      flightScan('intercept', F, 0, T.turn, 8000, 'Watch the deviation bar start to move.', loc),
      flightScan('capture', F, T.turn, config, 8000, 'Watch the turn onto the localizer.', loc),
      flightScan('slow', F, config, slowed, 8000, 'Watch the speed come back, level under the glideslope.', { ...both }),
      flightScan('glide', F, slowed, T.glide + 16, 10000, 'Watch the glideslope bar come down to the marker.', both),
      flightScan('approach', F, T.glide + 16, T.dh, 14000, 'Watch the lights come up out of the dark (speeded up).', both),
      flightScan('decide', F, T.dh, T.flare, 5000, 'Watch the runway at the decision height.', both),
      ...rolloutScans(F, { gear: true, night: true, ils: 'mode' }),
    ],
  };
};
// GBU-12 run-in: level at 15,000 ft (13,700 ft above the target) at 400 knots on a 030 heading, steerpoint 4 the depot's junction 10 NM ahead.
const GBU_HUD = {
  'hud.altitude': 15000, 'hud.velocity': 400, 'hud.mach': 0.78, 'hud.heading': 30, 'hud.roll': 0, 'hud.fpm-azimuth': 0, 'hud.g': 1, 'hud.max-g': 2.4, 'hud.radar-alt': 13700,
  ...levelHud(GROUND.pitch), 'hud.steerpoint-azimuth': 0, 'hud.steerpoint-elevation': -17, 'hud.steering-cue': 0, 'hud.steering': 0, 'hud.steerpoint': 4, 'hud.steerpoint-distance': 10, 'hud.slant-range': 10, 'hud.ttg': 75,
};
/** One frame of the CCRP run-in on its own cue page `carrier`: the steering line `sl` degrees off the marker, `ttr` seconds to release (gone once `released`). */
const ccrpFrame = (carrier: string, sl: number, ttr: number, released = false, hud: Record<string, number> = {}): Pages => ({
  x: { 'hud.harm-cues': carrier }, r: { 'hud.ttg': Math.max(0, Math.round(ttr)), ...hud },
  artwork: { 'hud.harm-cues': released ? '' : renderHudCue(hudFont, ccrpCue({ id: carrier, sl, ttr, tll: '20' })) },
});
// Centring the steering line: roll into a right bank, hold it while the line closes, then roll the wings level as it reaches the marker.
const STEER_LINE = 2.4, STEER_BANK = 22, STEER_ROLL = { in: 1.2, hold: 3.2, out: 1.4 };
const steerBank = (s: number) => {
  const { in: a, hold: h, out: o } = STEER_ROLL;
  return STEER_BANK * Math.max(0, Math.min(s / a, 1, (a + h + o - s) / o));
};
const steerTurned = (s: number, step = 0.05) => { let t = 0; for (let k = 0; k < s; k += step) t += steerBank(k + step / 2) * Math.min(step, s - k); return t; };
const STEER_TOTAL = steerTurned(STEER_ROLL.in + STEER_ROLL.hold + STEER_ROLL.out);
const steerFrame = (s: number): Pages => {
  const left = STEER_LINE * (1 - steerTurned(s) / STEER_TOTAL);
  return ccrpFrame('ccrp-steer', Math.max(0, left), 34 - s, false, { 'hud.roll': +steerBank(s).toFixed(1), 'hud.heading': 30 + (STEER_LINE - left) });
};
// The AIM-120 shots at several targets: the pages each step leaves, from the shot's moments (aim120-multi-scene.ts).
const shotAt = (set: 'dtx' | 'twx', m: ShotMoment, sms?: string, mode?: string): Pages => ({
  left: `${set}-${m.id}`, ...(sms ? { mfd: sms } : {}),
  x: { 'hud.harm-cues': `mrm-${set}-${m.id}`, ...(mode ? { 'hud.master-mode': mode } : {}), 'hud.slant-range-source': 'f' },
  r: { 'hud.heading': m.hdg, 'hud.slant-range': m.view.nm! },
});
const shotStart = (set: 'dtx' | 'twx'): Pick<Scenario, 'initial'> & { after: Record<string, Pages> } => ({
  initial: { left: `${set}-msl`, mfd: 'sms-msl', ded: 'cni', x: { 'hud.screen': 'on', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'none', 'hud.slant-range-source': 'b' }, r: { ...HUD_CAP, ...levelHud(3.75) } },
  after: {
    msl: { x: { 'hud.master-mode': 'mrm4', 'hud.harm-cues': 'mrm-bore' } },
    arm: { left: `${set}-rdy`, mfd: 'sms-msl-rdy', x: { 'hud.master-arm': 'arm' } },
    soi: { left: `${set}-soi` }, range: { left: `${set}-80` },
  },
});
const dtShot = (): Scenario => {
  const { initial, after } = shotStart('dtx'), at = (id: string, sms?: string, mode?: string) => shotAt('dtx', DT_SHOT[id], sms, mode);
  return {
    initial,
    after: {
      ...after, bug: { ...at('bugged'), left: 'dtx-sam' }, second: { left: 'dtx-bugged' },
      shoot: at('fox-1', 'sms-msl-3', 'mrm3'), swap: at('swap-1'), 'shoot-2': at('fox-2', 'sms-msl-2', 'mrm2'),
    },
    enter: { turn: at('turned-1'), close: at('rpi-1'), 'turn-2': at('rpi-2'), crank: at('cranked'), support: at('first-active'), active: at('all-active') },
    slew: [
      { step: 'slew', on: 'dtx-80', free: 'dtx-free', done: 'dtx-lead', display: 'left', cursor: true, what: 'lead', ...SHOT_SLEW.lead },
      { step: 'slew-wing', on: 'dtx-sam', free: 'dtx-sam-free', done: 'dtx-sam-wing', display: 'left', cursor: true, what: 'wingman', ...SHOT_SLEW.wing },
    ],
  };
};
const twsShot = (): Scenario => {
  const { initial, after } = shotStart('twx'), at = (id: string, sms?: string, mode?: string) => shotAt('twx', TWS_SHOT[id], sms, mode);
  const slewTo = (step: string, on: string, what: string, k: keyof typeof SHOT_SLEW): Slew => ({ step, on: `twx-${on}`, free: `twx-${k}-free`, done: `twx-${k}`, display: 'left', cursor: true, what, ...SHOT_SLEW[k] });
  return {
    initial,
    after: {
      ...after, 'mode-1': { left: 'twx-vsr' }, mode: { left: 'twx-search' },
      'sys-lead': { left: 'twx-sys-lead' }, 'sys-wing': { left: 'twx-sys-wing' }, 'sys-trail': { left: 'twx-sys-trail' },
      bug: at('bugged'), shoot: at('fox-1', 'sms-msl-3', 'mrm3'), step: at('swap-1'), 'shoot-2': at('fox-2', 'sms-msl-2', 'mrm2'),
      'step-2': at('swap-2'), 'shoot-3': at('fox-3', 'sms-msl-1', 'mrm1'),
    },
    enter: { tracks: { left: 'twx-tracks' }, turn: at('turned-1'), close: at('rpi-1'), 'turn-2': at('rpi-2'), 'turn-3': at('rpi-3'), crank: at('cranked'), support: at('first-active'), active: at('all-active') },
    slew: [slewTo('slew', 'tracks', 'lead’s track', 'lead'), slewTo('slew-wing', 'sys-lead', 'wingman’s track', 'wing'), slewTo('slew-trail', 'sys-wing', 'third track', 'trail')],
  };
};
const srmStart = (x: Record<string, string> = {}): Pick<Pages, 'x' | 'r'> => ({
  x: { 'hud.screen': 'on', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'none', 'hud.slant-range-source': 'b', 'hud.declutter': 'none', ...x }, r: { ...HUD_CAP, ...levelHud(1) },
});
const srmHud = (cue: string, mode?: string): Record<string, string> => ({ 'hud.harm-cues': cue, ...(mode ? { 'hud.master-mode': mode } : {}) });
const srmAtMoment = (left: string, cue: string, m: SrmMoment, x: Record<string, string> = {}): Pages => ({
  left, x: { 'hud.harm-cues': cue, 'hud.slant-range-source': 'f', ...x }, r: { 'hud.heading': m.hdg, 'hud.slant-range': m.nm },
});
const radarSlew = (set: 'sw' | 'swp', bandit: keyof typeof SRM_SLEW): Slew =>
  ({ step: 'slew', on: `${set}-soi`, free: `${set}-free`, done: `${set}-on`, display: 'left', cursor: true, what: 'contact', ...SRM_SLEW[bandit] });
const aim9Fcr = (): Scenario => {
  const at = (id: keyof typeof FCR_SHOT, x: Record<string, string> = {}) => srmAtMoment(`sw-${id}`, `srm-fcr-${id}`, FCR_SHOT[id], x);
  return {
    initial: { left: 'sw-msl', mfd: 'sms-msl', ded: 'cni', ...srmStart() },
    after: {
      msl: { x: srmHud('mrm-bore', 'mrm4') }, type: { mfd: 'sms9-warm', x: srmHud('srm-bore', 'srm2') }, cool: { mfd: 'sms9-cool' },
      arm: { left: 'sw-rdy', mfd: 'sms9-rdy', x: { 'hud.master-arm': 'arm' } }, soi: { left: 'sw-soi' }, bug: at('bugged'),
      uncage: { x: srmHud('srm-fcr-uncaged') }, shoot: { ...at('fired', { 'hud.master-mode': 'srm1' }), mfd: 'sms9-fired' },
    },
    enter: { turn: at('turned'), zone: at('zone'), stt: at('stt') },
    slew: radarSlew('sw', 'lm'),
  };
};
const aim9Uncued = (): Scenario => {
  const at = (id: keyof typeof NP_SHOT, x: Record<string, string> = {}) => srmAtMoment(`swp-${id}`, `srm-np-${id}`, NP_SHOT[id], x);
  return {
    initial: { left: 'swp-msl', mfd: 'sms-msl', ded: 'cni', ...srmStart({ 'hud.harm-cues': 'scene-bandit' }) },
    after: {
      msl: { x: srmHud('mrm-bore-bandit', 'mrm4') }, type: { mfd: 'sms9p', x: srmHud('srm-np-sight', 'srm2') },
      arm: { left: 'swp-rdy', mfd: 'sms9p-rdy', x: { 'hud.master-arm': 'arm' } }, soi: { left: 'swp-soi' }, bug: at('bugged'),
      uncage: { x: srmHud('srm-np-uncaged') }, shoot: { ...at('fired', { 'hud.master-mode': 'srm1' }), mfd: 'sms9p-fired' },
    },
    enter: { aim: at('aim'), close: at('close') },
    slew: radarSlew('swp', 'np'),
  };
};
const aim9Tgp: Scenario = {
  initial: { left: 'sms-msl', mfd: 'tg-aa-off', ded: 'cni', ...srmStart({ 'hud.laser': 'none' }) },
  after: {
    msl: { x: srmHud('mrm-bore', 'mrm4') }, type: { left: 'sms9-warm', x: srmHud('srm-bore', 'srm2') }, cool: { left: 'sms9-cool' },
    arm: { left: 'sms9-rdy', x: { 'hud.master-arm': 'arm' } }, soi: { mfd: 'tg-aa-soi' }, mt: { mfd: 'tg-aa-mt' }, slew: { mfd: 'tg-aa-mt-on' },
    point: { mfd: 'tg-aa-trk', x: srmHud('srm-tgp-point') }, laser: { mfd: 'tg-aa-arm', x: { 'hud.laser': 't' } },
    range: { mfd: 'tg-aa-lase', x: { 'hud.slant-range-source': 'l' }, r: { 'hud.slant-range': 6 } },
    uncage: { x: srmHud('srm-tgp-uncaged') }, shoot: { left: 'sms9-fired', x: srmHud('srm-tgp-fired', 'srm1') },
  },
  enter: { close: { mfd: 'tg-aa-close', x: srmHud('srm-tgp-turned'), r: { 'hud.heading': 6, 'hud.slant-range': 3 } } },
  slew: [],
};
const aim9Helmet: Scenario = {
  initial: { mfd: 'menu-blank', ded: 'cni', ...srmStart({ 'hmcs-view.display': 'hv-off' }) },
  after: {
    hmcs: { x: { 'hmcs-view.display': 'hv-nav' } },
    dgft: { mfd: 'sms9x', x: { 'hmcs-view.display': 'hv-dgft', ...srmHud('gun-setup-x', 'dgft'), 'hud.declutter': 'gun' } },
    bore: { mfd: 'sms9x-bore', x: { 'hmcs-view.display': 'hv-bore', 'hud.harm-cues': 'gun-empty' } },
    arm: { mfd: 'sms9x-rdy', x: { 'hmcs-view.display': 'hv-arm', 'hud.master-arm': 'arm' } },
    uncage: { x: { 'hmcs-view.display': 'hv-track' } },
    shoot: { mfd: 'sms9x-fired', x: { 'hmcs-view.display': 'hv-away' } },
  },
  enter: { look: { x: { 'hmcs-view.display': 'hv-look', 'hud.harm-cues': 'gun-empty' } }, aim: { x: { 'hmcs-view.display': 'hv-on' } } },
  slew: [],
};
const hmcsAlignment = (): Scenario => {
  const view = (id: string, hud = false): Pages => ({ x: { 'hmcs-view.display': `hv-align-${id}`, 'hud.harm-cues': hud ? 'hmcs-align' : 'none', 'hud.declutter': hud ? 'blank' : 'none' } });
  const on = (ded: string, id: string): Pages => ({ ded, ...view(id, true) });
  const off = (ded: string): Pages => ({ ded, ...view('done') });
  const slew = { panel: 'hmcs-view.display', what: 'HUD cross' } as const;
  return {
    initial: { mfd: 'menu-blank', ded: 'cni', x: { ...HUD_NAV, 'hud.ground': 'none', 'hmcs-view.display': 'hv-align-ground' }, r: { ...HUD_CAP, 'hud.altitude': 820, 'hud.velocity': 0, 'hud.mach': 0, 'hud.radar-alt': 0, 'hud.steerpoint-azimuth': 6, 'hud.steerpoint-elevation': -1 } },
    after: {
      'align-page': { ded: 'hmcs-align' },
      'coarse-start': on('hmcs-align-coarse', 'ready'),
      'coarse-accept': off('hmcs-align-azel'),
      'azel-start': on('hmcs-align-azel-on', 'azel'),
      'azel-accept': off('hmcs-align-roll'),
      'roll-start': on('hmcs-align-roll-on', 'roll'),
      'roll-accept': off('hmcs-align'),
      rtn: { ded: 'cni' },
    },
    scans: [{ step: 'enable', secs: [0, 1, 4], ms: 1500, fire: true, caption: 'of the alignment', prompt: 'Hold your head still until ALIGN OK. Replay it or drag through it below.',
      pages: [view('aligning', true), view('aligning', true), view('ok', true)] }],
    slew: [
      { ...slew, step: 'coarse', drag: true, noun: 'coarse cross', prompt: 'Drag the helmet view until the two crosses cover each other.', on: 'hv-align-ready', free: 'hv-align-ready', done: 'hv-align-ready-on', ...HMCS_ALIGN_SLEW.coarse },
      { ...slew, step: 'azel', noun: 'DX/DY cross', on: 'hv-align-azel', free: 'hv-align-azel', done: 'hv-align-azel-on', ...HMCS_ALIGN_SLEW.azel },
      { ...slew, step: 'roll', noun: 'DROLL cross', on: 'hv-align-roll', free: 'hv-align-roll', done: 'hv-align-roll-on', ...HMCS_ALIGN_SLEW.roll },
    ],
  };
};
const radarAcm = (): Scenario => {
  const start = gunStart();
  const hud = (cue: string): Pages => ({ x: { 'hud.harm-cues': cue, 'hud.declutter': 'gun', 'hud.master-mode': 'dgft' } });
  const quiet: Pages = { left: 'acm-norad', artwork: {}, ...hud('acm-norad') };
  const sweep = (sub: '20' | '60' | 'slew', t: number): Pages => ({ left: `acm-${sub}`, ...hud(`acm-${sub}`), artwork: { 'left-mfd.display': renderMfdPage(mfdDisplay, 'display', acmScanPage(sub, t, sub === 'slew' ? [ACM_LOCKS.slew.az, 0] : undefined)) } });
  const track = (sub: '20' | '60' | 'bore' | 'slew'): Pages => ({ left: `acm-stt-${sub}`, artwork: {}, ...hud(`acm-stt-${sub}`) });
  const search = (step: string, secs: number, sample: (t: number) => Pages, caption: string): Scan => ({ step, secs: [0, secs], ms: secs * 1000, fire: true, caption, prompt: 'Watch the radar search. Replay it or drag through it below.', sample });
  const bore: Pages = { left: 'acm-bore', artwork: {}, ...hud('acm-bore') };
  return {
    // The bandits' tracks are drawn for a jet heading north.
    initial: { ...start, r: { ...start.r, 'hud.heading': 360 } },
    after: {
      dgft: { left: 'acm-norad-not-soi', artwork: {}, ...hud('acm-norad') },
      soi: { left: 'acm-norad' },
      off20: quiet, off60: quiet, 'off-bore': quiet, 'off-slew': quiet,
      out: { left: 'gun-crm', artwork: {}, x: { 'hud.harm-cues': 'none', 'hud.declutter': 'none', 'hud.master-mode': 'nav' } },
    },
    scans: [
      search('s20', ACM_FRAME_SECS[20], t => sweep('20', t), 'of one search frame'),
      search('s60', ACM_FRAME_SECS[60] + 1, t => (t < ACM_FRAME_SECS[60] ? sweep('60', t) : track('60')), 'of the search'),
      search('bore', 2, t => (t < 1.5 ? bore : track('bore')), 'of the search'),
      search('slew', ACM_FRAME_SECS.slew + 1, t => (t < ACM_FRAME_SECS.slew ? sweep('slew', t) : track('slew')), 'of the search'),
    ],
    slew: [],
  };
};
/** Easing back from 300 to 285 over 30 s: the ETA walks from 10:14:15 to 10:15:00. */
const timeOverSteerpoint = (): Scenario => {
  const flying = (t: number): Record<string, number> => ({ 'hud.velocity': Math.round(300 - t / 2), 'hud.mach': +(0.69 - t / 1000).toFixed(2), 'hud.eta': 36855 + 15 * Math.floor(t / 10), 'hud.steerpoint-distance': Math.round(69 - 0.11 * t), 'hud.slant-range': +(69 - 0.11 * t).toFixed(1) });
  const ded = (t: number) => (t >= 30 ? 'crus-tos-on-time' : t >= 20 ? 'crus-tos-on-20' : t >= 10 ? 'crus-tos-on-10' : 'crus-tos-on');
  return {
    initial: { ded: 'tos-cni', x: { ...HUD_NAV, 'hud.ground': 'none', 'hud.tos': 'off' }, r: { ...HUD_CAP, ...levelHud(2), 'hud.altitude': 23000, 'hud.heading': 87, 'hud.steerpoint': 5, 'hud.tos-speed': 285, 'hud.radar-alt': 21500, 'hud.ttg': 590, 'hud.steerpoint-elevation': -5, ...flying(0) } },
    after: {
      stpt: { ded: 'tos-stpt' }, 'field-1': { ded: 'tos-stpt-lat' }, 'field-2': { ded: 'tos-stpt-lon' }, 'field-3': { ded: 'tos-stpt-elev' }, field: { ded: 'tos-stpt-tos' }, back: { ded: 'tos-cni' }, crus: { ded: 'crus-rng' }, 'seq-1': { ded: 'crus-home' }, 'seq-2': { ded: 'crus-edr' }, seq: { ded: 'crus-tos' },
      enable: { ded: 'crus-tos-on', x: { 'hud.tos': 'on' } },
    },
    scans: { step: 'slow', secs: [0, 30], ms: 8000, caption: 'of slowing down', prompt: 'Watch the pointer meet the caret and the ETA walk later. Replay it or drag through it below.', sample: t => ({ ded: ded(t), r: flying(t) }) },
    slew: [],
  };
};
const helmetStart: HelmetState = { head: [0, 0], on: false, mode: 'NAV', ellipse: false, locked: false, cue: 'none' };
const hmcsLock: Scenario = {
  initial: { left: 'gun-crm' },
  helmet: {
    scene: AIR, start: helmetStart,
    looks: [
      { step: 'look', at: AIR.target, reach: 4, done: 'Lock.', then: { left: 'hmcs-stt', helmet: { locked: true, ellipse: false } } },
      { step: 'ahead', at: [17, 3], reach: 5, done: 'The line leads back to the target.' },
    ],
  },
  after: {
    hmcs: { helmet: { on: true } }, dgft: { left: 'gun-norad', helmet: { mode: 'DGFT' } }, soi: { left: 'gun-soi' },
    bore: { left: 'hmcs-bore' }, cue: { left: 'hmcs-bore-cued', helmet: { ellipse: true } },
  },
  // The head turned far enough round to see the aircraft called, then back for the switches.
  enter: { call: { helmet: { head: [38, 4] } }, hmcs: { helmet: { head: [24, 2] } } },
  slew: [],
};
// Steerpoint 3 from 2.5 NM east of the runway heading 212°: 32.5 NM out, 50° right, so past the edge of the HUD.
const HMCS_MARK_STPT = { 'hud.steerpoint-azimuth': 15, 'hud.steering-cue': 10, 'hud.steering': 50, 'hud.steerpoint-distance': 33, 'hud.slant-range': 32.5, 'hud.ttg': 355 };
const hmcsMark: Scenario = {
  initial: { ded: 'cni-3', x: { ...HUD_NAV, 'hud.ground': 'none' }, r: { ...HUD_MARK, ...HMCS_MARK_STPT, 'hud.heading': GROUND_MARK.heading } },
  helmet: { scene: GROUND_MARK, start: { ...helmetStart, head: [24, 0] }, looks: [{ step: 'look', at: GROUND_MARK.target, reach: 2.2, done: 'The cross is on the runway.' }] },
  after: {
    hmcs: { helmet: { on: true } },
    mark: { ded: 'mark-hud', x: { 'hud.master-mode': 'vis', 'hud.soi': 'on', 'hud.harm-cues': 'mark-caged' }, helmet: { mode: 'VIS' } },
    soi: { x: { 'hud.soi': 'off', 'hud.harm-cues': 'none' }, helmet: { cue: 'cross' } },
    pin: { helmet: { cue: 'ground', head: GROUND_MARK.target } },
    store: { ded: 'mark-hud-26' },
    select: { ded: 'mark-hud-26-stpt', helmet: { steerpoint: 26, cue: 'none' } },
  },
  enter: { pin: { helmet: { head: GROUND_MARK.target } } },
  slew: [],
};
const gunStart = (x: Record<string, string> = {}): Pages => ({
  left: 'gun-crm', mfd: 'menu-blank', ded: 'cni', ...srmStart(x),
  r: { ...HUD_CAP, ...levelHud(1), 'hud.altitude': 15000, 'hud.velocity': 420, 'hud.mach': 0.8, 'hud.heading': 90, 'hud.g': 1 },
});
const gunHud = (cue: string, m: GunMoment): Pages => ({ x: { 'hud.harm-cues': cue, 'hud.declutter': 'gun', 'hud.master-mode': 'dgft' }, r: { 'hud.g': m.g } });
const gunDogfight = (cue: string, m: GunMoment): Pages => ({ left: 'gun-norad', mfd: 'sms9d', ...gunHud(cue, m) });
const gunArm: Pages = { mfd: 'sms9d-rdy', x: { 'hud.master-arm': 'arm' } };
const gunRadar = (): Scenario => {
  const at = (id: keyof typeof GUN_RADAR): Pages => ({ left: `gun-stt-${id}`, ...gunHud(`gun-r-${id}`, GUN_RADAR[id]) });
  return {
    initial: gunStart({ 'hud.harm-cues': 'scene-bandit' }),
    after: { dgft: gunDogfight('gun-r-norad', GUN_RADAR.norad), arm: gunArm, soi: { left: 'gun-soi' }, lock: at('lock'), shoot: { ...at('fire'), mfd: 'sms9d-fired' } },
    enter: { plane: at('plane'), pipper: at('pipper') },
    slew: [],
  };
};
const gunVisual = (): Scenario => {
  const at = (id: keyof typeof GUN_VISUAL) => gunHud(`gun-v-${id}`, GUN_VISUAL[id]);
  return {
    initial: gunStart(),
    after: {
      list: { ded: 'list' }, man: { ded: 'man' }, span: { ded: 'man-done' }, rtn: { ded: 'cni' },
      dgft: gunDogfight('gun-v-norad', GUN_VISUAL.norad), arm: gunArm, shoot: { ...at('fire'), mfd: 'sms9d-fired' },
    },
    enter: { plane: at('plane'), range: at('tips') },
    slew: [],
  };
};
const airSetup = (): Scenario => {
  const full = (mode: string, cue: string): Record<string, string> => ({ 'hud.declutter': 'none', 'hud.master-mode': mode, 'hud.harm-cues': cue });
  const aa: Pages = { left: 'gun-crm', mfd: 'sms-aam-rdy', x: full('mrm4', 'mrm-bore') };
  const msl: Pages = { mfd: 'sms-msl-rdy', x: full('mrm4', 'mrm-bore') };
  return {
    initial: gunStart(),
    after: {
      arm: { x: { 'hud.master-arm': 'arm' } }, aa, msl, type: { mfd: 'sms9-rdy', x: full('srm2', 'srm-bore') }, back: msl,
      dgft: { left: 'gun-norad', mfd: 'sms9d-cool', ...gunHud('gun-setup', { ...GUN_RADAR.norad }) }, center: aa,
    },
    slew: [],
  };
};
// INS alignment. A playback shows each frame from its second on; every frame names the same displays, so scrubbing back restores them.
const timed = (step: string, frames: [number, Pages][], ms: number, prompt: string): Scan => ({
  step, secs: [frames[0][0], frames[frames.length - 1][0]], ms, caption: 'of the alignment', prompt: `${prompt} Replay it or drag through it below.`,
  sample: s => [...frames].reverse().find(([at]) => at <= s + 1e-6)![1],
});
/** The cue takes the maximum G readout's place. */
const insCue = (cue: 'none' | 'align' | 'stby' | 'man' | 'nav', maxG: number): Pages => ({ x: { 'hud.align': cue }, r: { 'hud.max-g': cue === 'none' ? maxG : NaN } });
const insFrame = (ded: string, cue: Parameters<typeof insCue>[0]): Pages => ({ ded, ...insCue(cue, NaN) });
const insEhsi = (heading: number, range = 24, bearing = heading) => ({ 'ehsi.heading': heading, 'ehsi.heading-set': heading, 'ehsi.course': heading, 'ehsi.course-set': heading, 'ehsi.bearing': bearing, 'ehsi.range': range, 'ehsi.deviation': 0 });
const ehsiToPoint = (to: [number, number]) => { const { brg, nm } = bearingRange(JET.start, to); return insEhsi(HSD_HEADING, +nm.toFixed(1), Math.round(brg)); };
const INS_HUD = { 'hud.screen': 'on', 'hud.ground': 'none', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'none', 'hud.soi': 'off', 'hud.align': 'none', 'hud.nav-data': 'shown' };
const ATT_ON = { 'ehsi.warning': 'att', 'ehsi.steering': 'hidden', 'hud.nav-data': 'hidden' };
const ATT_OFF = { 'ehsi.warning': 'none', 'ehsi.steering': 'shown', 'hud.nav-data': 'shown' };

const insAlignNorm = (): Scenario => {
  const parked = { 'hud.velocity': 0, 'hud.altitude': 191, 'hud.heading': 232, 'hud.g': 1, 'hud.mach': 0, 'hud.pitch': 0, 'hud.roll': 0, 'hud.fpm-azimuth': 0, 'hud.fpm-elevation': 0, 'hud.radar-alt': 0, 'hud.max-g': 1, 'hud.steerpoint': 1, 'hud.steerpoint-distance': 24, 'hud.slant-range': 24, 'hud.ttg': 0, 'hud.steering-cue': 0, 'hud.steering': 0, 'hud.steerpoint-azimuth': 0, 'hud.steerpoint-elevation': -3 };
  const flashing = { ded: 'align-norm-10-off', x: { 'hud.align': 'none' } };
  return {
    initial: { ded: 'cni', x: { ...INS_HUD, ...EHSI_ON, 'ehsi.warning': 'inu', 'ehsi.steering': 'hidden', 'hud.nav-data': 'hidden', 'altimeter.pneu': 'hidden' }, r: { ...parked, ...insEhsi(232), 'altimeter.altitude': 191, 'altimeter.baro': 29.97 } },
    after: {
      knob: { ded: 'align-norm-start' }, 'to-lng': { ded: 'align-norm-lon' }, 'to-alt': { ded: 'align-norm-alt' },
      nav: { ded: 'align-norm-nav', blink: null, x: { 'hud.align': 'none', ...ATT_OFF }, r: { 'hud.max-g': 1 } },
    },
    scans: [
      timed('rdy', [[48, { ...insFrame('align-norm-alt-done', 'none'), r: { 'hud.max-g': 1 } }], [72, { ...insFrame('align-norm-70', 'none'), r: { 'hud.max-g': 1 } }], [96, insFrame('align-norm-rdy', 'align')]], 5000, 'Watch the status count down to 62.'),
      timed('fine', [[96, { ...insFrame('align-norm-rdy', 'align'), blink: null }], [186, { ...insFrame('align-norm-40', 'align'), blink: null }], [336, { ...insFrame('align-norm-20', 'align'), blink: null }], [474, { ...insFrame('align-norm-10', 'align'), blink: flashing }]], 7000, 'Watch the status count down to 10.'),
    ],
    slew: [],
  };
};
const insAlignInflight = (): Scenario => {
  const cruise = { ...HUD_CAP, 'hud.altitude': 15000, 'hud.velocity': 350, 'hud.mach': 0.68, 'hud.heading': 232, 'hud.g': 1, 'hud.max-g': 2.1, 'hud.radar-alt': 15000, 'hud.steerpoint-elevation': -8, 'hud.steerpoint-distance': 24, 'hud.slant-range': 24, 'hud.ttg': 197 };
  return {
    initial: { ded: 'cni', x: { ...INS_HUD, ...EHSI_ON }, r: { ...cruise, ...insEhsi(232) } },
    after: {
      knob: { ded: 'align-gps-algn', ...insCue('stby', 2.1), x: { 'hud.align': 'stby', ...ATT_ON } },
      seq: { ded: 'align-gps-99' },
      nav: { x: { 'hud.align': 'none', ...ATT_OFF }, r: { 'hud.max-g': 2.1 } },
    },
    scans: [
      timed('heading', [[0, insFrame('align-gps-99', 'stby')], [20, insFrame('align-gps-97', 'align')]], 4000, 'Watch STBY give way to ALIGN.'),
      timed('complete', [[20, insFrame('align-gps-97', 'align')], [80, insFrame('align-gps-45', 'align')], [140, insFrame('align-gps-10', 'nav')]], 6000, 'Watch the status count down.'),
    ],
    slew: [],
  };
};
const insAlignNoGps = (): Scenario => ({
  initial: { left: 'gm-fix-not-soi', ded: 'cni-4', x: { ...HUD_NAV, ...EHSI_ON, 'hud.align': 'none', 'hud.nav-data': 'shown' }, r: { ...HUD_MARK, ...hudDiamond(FCR_DRIFT, 4), ...ehsiToPoint(FCR_DRIFT) } },
  after: {
    knob: { ded: 'align-nogps-algn', r: { 'hud.max-g': NaN }, x: { 'hud.align': 'stby', ...ATT_ON } },
    seq: { ded: 'align-nogps-98' }, rtn: { ded: 'cni-4' }, fix: { ded: 'fix-hud' }, sensor: { ded: 'fix-fcr' }, soi: { left: 'gm-fix' },
    hold: { left: 'gm-fix-ftt', ded: 'fix-fcr-delta' },
    enter: { left: 'gm-fix-done', ded: 'fix-fcr-done', x: { 'hud.nav-data': 'shown' }, r: { ...FIXED_HUD, ...ehsiToPoint(SPT.mark) } },
    nav: { x: { 'hud.align': 'none', ...ATT_OFF }, r: { 'hud.max-g': 2.4 } },
  },
  scans: [
    timed('man', [[0, insCue('stby', NaN)], [20, insCue('man', NaN)]], 4000, 'Watch STBY give way to MAN.'),
    timed('wait', [[20, { ded: 'align-nogps-98' }], [40, { ded: 'align-nogps-85' }], [60, { ded: 'align-nogps-75' }]], 5000, 'Watch the status count down to 75.'),
    timed('complete', [[90, { ded: 'fix-fcr-done', ...insCue('man', NaN) }], [140, { ded: 'fix-fcr-done', ...insCue('nav', NaN) }]], 4000, 'Watch MAN give way to NAV.'),
  ],
  slew: { step: 'slew', on: 'gm-fix', free: 'gm-fix-free', done: 'gm-fix-on', display: 'left', freeOnMove: true, what: 'runways’ midpoint', ...GM_FIX_SLEW },
});

const SCENARIOS: Record<string, Scenario> = {
  'ins-align-norm': insAlignNorm(),
  'ins-align-inflight': insAlignInflight(),
  'ins-align-nogps': insAlignNoGps(),
  'air-setup': airSetup(),
  'gun-radar': gunRadar(),
  'gun-visual': gunVisual(),
  'aim9-fcr': aim9Fcr(),
  'aim9-tgp': aim9Tgp,
  'aim9-helmet': aim9Helmet,
  'hmcs-lock': hmcsLock,
  'hmcs-mark': hmcsMark,
  'aim9-bore': aim9Uncued(),
  'aim120-two': dtShot(),
  'aim120-tws': twsShot(),
  // F-16C air-to-air radar (mfd-fcr.ts): the FCR on the left MFD; a CAP at 28,000 ft heading 360°, the CAP point 10 NM ahead.
  'fcr-tws': {
    initial: { left: 'tw-rws', mfd: 'menu-blank', ded: 'cni' },
    after: {
      'mode-1': { left: 'tw-vsr' }, mode: { left: 'tw-search' },
      'sys-lead': { left: 'tw-lead-sys' }, 'sys-wing': { left: 'tw-two-sys' }, bug: { left: 'tw-bug-lead' }, step: { left: 'tw-bug-wing' },
      'back-1': { left: 'tw-two-sys' }, 'back-2': { left: 'tw-down' }, 'back-3': { left: 'tw-purged' }, back: { left: 'tw-rws-end' },
    },
    // The tracks have formed by the time the step opens.
    enter: { tracks: { left: 'tw-tracks' } },
    slew: [
      { step: 'slew-lead', on: 'tw-tracks', free: 'tw-cur-free', done: 'tw-cur-lead', display: 'left', cursor: true, what: 'lead’s track', ...TWO_SLEW.lead },
      { step: 'slew-wing', on: 'tw-lead-sys', free: 'tw-wing-free', done: 'tw-cur-wing', display: 'left', cursor: true, what: 'wingman’s track', ...TWO_SLEW.wing },
    ],
  },
  'fcr-two': {
    initial: { left: 'dt-start', mfd: 'menu-blank', ded: 'cni' },
    after: { bug: { left: 'dt-sam' }, second: { left: 'dt-dtsam' }, swap: { left: 'dt-swap' }, stt: { left: 'dt-stt' } },
    // Two and a half minutes on, inside 10 NM of the lead: the radar has gone to DTT.
    enter: { close: { left: 'dt-dtt' } },
    slew: { step: 'slew', on: 'dt-sam', free: 'dt-free', done: 'dt-wing', display: 'left', cursor: true, what: 'wingman', ...TWO_SLEW.wing },
  },
  'fcr-rws': {
    initial: { left: 'fcr-not-soi', mfd: 'menu-blank', ded: 'cni' },
    after: { soi: { left: 'fcr-40' }, 'range-up': { left: 'fcr-80' }, a3: { left: 'fcr-80-a3-center' }, bars: { left: 'fcr-80-a3-low-2b' } },
    dial: {
      step: 'tilt', control: 'throttle.ant-elev', page: 'fcr-80-a3-{pos}', ok: ['d5'], seen: ['d10', 'd15', 'd20', 'd25', 'd30'], display: 'left',
      prompt: 'Press and drag down on the ANT ELEV knob to tilt the volume down, watching 10° left, 25 NM out.',
      near: 'Too far down: the floor of the volume is now well below the ground. Drag back up until the caret is one notch under level.',
      done: 'The single shows, and the group is still in the volume.',
    },
    slew: { step: 'slew', on: 'fcr-80-a3-d5', free: 'fcr-80-a3-low-free', done: 'fcr-80-a3-low', display: 'left', cursor: true, what: 'low single', ...FCR_SLEW.low },
  },
  'fcr-vsr': {
    initial: { left: 'fcr-80', mfd: 'menu-blank', ded: 'cni' },
    after: { vsr: { left: 'fcr-vsr' }, stt: { left: 'fcr-vsr-stt' }, drop: { left: 'fcr-vsr-far' } },
    slew: { step: 'slew', on: 'fcr-vsr', free: 'fcr-vsr-free', done: 'fcr-vsr-far', display: 'left', cursor: true, what: 'far contact', ...FCR_SLEW.far },
  },
  aim120: {
    // The radar procedures' CAP: the FCR (not SOI) on the left MFD, the SMS on the right; NAV, master arm off.
    initial: { left: 'fcr-not-soi', mfd: 'sms-msl', ded: 'cni', x: { 'hud.screen': 'on', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'none', 'hud.slant-range-source': 'b' }, r: { ...HUD_CAP, ...levelHud(sceneFrame('bugged').aircraft.pitch) } },
    after: {
      msl: { left: 'fcr-msl', x: { 'hud.master-mode': 'mrm4', 'hud.harm-cues': 'mrm-bore' } },
      arm: { left: 'fcr-msl-rdy', mfd: 'sms-msl-rdy', x: { 'hud.master-arm': 'arm' } },
      soi: { left: 'fcr-msl-soi' }, range: { left: 'fcr-msl-80' },
      bug: { scene: sceneFrame('bugged'), x: { 'hud.slant-range-source': 'f' } },
      shoot: { scene: sceneFrame('launched'), mfd: 'sms-msl-3', x: { 'hud.master-mode': 'mrm3' } },
    },
    slew: { step: 'slew', on: 'fcr-msl-80', free: 'fcr-msl-80-free', done: 'fcr-msl-80-lead', display: 'left', cursor: true, what: 'lead contact', ...AIM_SLEW },
    scans: [
      aimScan('turn', 'of playback', 'Watch the turn on the HUD and radar. Replay it or drag through it below.'),
      aimScan('close', 'after the turn', 'Watch the missile scale on the FCR and the HUD as the range closes. Replay it or drag through it below.'),
      aimScan('away', 'of playback', 'Watch the smoke trail grow toward the target. Replay it or drag through it below.'),
      aimScan('crank', 'of playback', 'Watch the HUD and radar through the turn. Replay it or drag through it below.'),
      aimScan('support', 'after the launch', 'Watch the timer count down under the missile scale. Replay it or drag through it below.'),
    ],
  },
  'aim120-bore': {
    // The CAP, a bandit in sight 5° right: the SMS on the right MFD; NAV, master arm off; the radar not tracking.
    initial: { mfd: 'sms-aam', ded: 'cni', x: { 'hud.screen': 'on', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'scene-bandit', 'hud.slant-range-source': 'b' }, r: HUD_CAP },
    after: {
      'a-a': { x: { 'hud.master-mode': 'mrm4', 'hud.harm-cues': 'mrm-bore-bandit' } },
      bore: { mfd: 'sms-aam-bore' },
      arm: { mfd: 'sms-aam-bore-rdy', x: { 'hud.master-arm': 'arm' } },
      shoot: { mfd: 'sms-aam-bore-3', x: { 'hud.master-mode': 'mrm3' } },
    },
    enter: { aim: { x: { 'hud.harm-cues': 'mrm-bore-on' }, r: { 'hud.heading': 5, 'hud.pitch': 6, 'hud.fpm-elevation': -2 } } },
    slew: [],
    scans: boreAway,
  },
  'fcr-bug': {
    initial: { left: 'fcr-80-a3-lead', mfd: 'menu-blank', ded: 'cni', x: { 'hud.screen': 'on', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'none', 'hud.slant-range-source': 'b' }, r: { 'hud.altitude': 28000, 'hud.velocity': 370, 'hud.mach': 0.92, 'hud.heading': 360, 'hud.pitch': 0, 'hud.roll': 0, 'hud.fpm-azimuth': 0, 'hud.fpm-elevation': 0, 'hud.steerpoint-azimuth': 0, 'hud.steerpoint-elevation': -24.7, 'hud.steering-cue': 0, 'hud.slant-range': 11, 'hud.steerpoint-distance': 10, 'hud.steerpoint': 1, 'hud.ttg': 65, 'hud.radar-alt': 27000 } },
    after: {
      bug: { left: 'fcr-sam', x: { 'hud.harm-cues': 'aa-tll', 'hud.slant-range-source': 'f' }, r: { 'hud.slant-range': 45 } },
      stt: { left: 'fcr-stt' }, back: { left: 'fcr-sam-turned' },
      reject: { left: 'fcr-rws-turned', x: { 'hud.harm-cues': 'none', 'hud.slant-range-source': 'b' }, r: { 'hud.slant-range': 11 } },
    },
    // The turn onto the collision course: the picture as the step opens.
    enter: { turn: { left: 'fcr-sam-turned', x: { 'hud.harm-cues': 'aa-td' }, r: { 'hud.heading': 347, 'hud.steerpoint-azimuth': 13 } } },
    slew: [],
  },
  markpoints: {
    // The right MFD shows the HSD (60 NM, depressed), steerpoint 3 selected; the DED the CNI page.
    initial: { mfd: 'hsd-start', ded: 'cni-3' },
    after: {
      mark: { ded: 'mark-hud' }, ofly: { ded: 'mark-ofly' }, store: { ded: 'mark-26', mfd: 'hsd-marked' },
      select: { ded: 'mark-26-stpt', mfd: 'hsd-mark-sel' }, rtn: { ded: 'cni-26' }, range: { mfd: 'hsd-mark-30' },
    },
    // Flying on: the picture moves as each step opens.
    enter: { overfly: { mfd: 'hsd-over' }, 'fly-on': { mfd: 'hsd-on' } },
    slew: [],
  },
  'time-over-steerpoint': timeOverSteerpoint(),
  bullseye: {
    // A CAP heading 087, bullseye off: the CNI page, the HSD on the right MFD, the jet at bullseye 230, 31.
    initial: { mfd: 'hsd-bull-off', ded: 'cni-2', x: { ...HUD_NAV, 'hud.bullseye': 'off', 'hud.ground': 'none' }, r: { 'hud.altitude': 25000, 'hud.velocity': 350, 'hud.mach': 0.85, 'hud.steerpoint-azimuth': 15, 'hud.steering-cue': 10, 'hud.heading': HSD_BULL.heading, 'hud.roll': 0, 'hud.fpm-azimuth': 0, 'hud.bullseye-bearing': 230, 'hud.bullseye-range': 31, 'hud.steerpoint': 2, 'hud.steerpoint-distance': 26, 'hud.slant-range': 26.1, 'hud.radar-alt': 23600 } },
    after: {
      list: { ded: 'list' }, misc: { ded: 'misc' }, bull: { ded: 'bull-off' },
      on: { ded: 'bull-on', mfd: 'hsd-bull-on', x: { 'hud.bullseye': 'on' } },
      rtn: { ded: 'cni-2' }, soi: { mfd: 'hsd-bull-soi' },
    },
    slew: { step: 'slew', on: 'hsd-bull-soi', free: 'hsd-bull-free', done: 'hsd-bull-call', what: 'called group', ...HSD_BULL_SLEW },
  },
  'hsd-route': {
    // Heading 270, route 1 with steerpoint 2 selected 22 NM ahead: the HSD at 60 NM on the right MFD, the CNI page, the EHSI in NAV.
    initial: { mfd: 'hsd-nav-60', ded: 'cni-2', x: EHSI_ON, r: ROUTE_EHSI[2] },
    after: {
      'range-down': { mfd: 'hsd-nav-30' }, 'range-out-1': { mfd: 'hsd-nav-60' }, 'range-out': { mfd: 'hsd-nav-120' },
      centre: { mfd: 'hsd-nav-cen' }, depress: { mfd: 'hsd-nav-120' },
      cntl: { mfd: 'hsd-nav-cntl' }, 'nav1-off': { mfd: 'hsd-nav-cntl-off' }, 'nav1-on': { mfd: 'hsd-nav-cntl' }, 'rings-off': { mfd: 'hsd-nav-cntl-norings' }, 'rings-on': { mfd: 'hsd-nav-cntl' }, back: { mfd: 'hsd-nav-120' },
      'sel-next': { ded: 'cni-3', mfd: 'hsd-nav-120-3', r: ROUTE_EHSI[3] },
    },
    slew: [],
  },
  'markpoint-manual': {
    initial: { mfd: 'hsd-manual-start', ded: 'cni-3' },
    after: {
      mark: { ded: 'mark-hud' },
      'lat-field': { ded: 'mark-manual-lat-0' },
      'lon-field': { ded: 'mark-manual-lon-0' },
      'elev-field': { ded: 'mark-manual-elev-0' },
      'leave-mark': { ded: 'cni-3', mfd: 'hsd-manual-saved' },
      recall: { ded: 'mark-manual-saved' },
      'edit-elev-1': { ded: 'mark-manual-saved-lat' },
      'edit-elev-2': { ded: 'mark-manual-saved-lon' },
      'edit-elev': { ded: 'mark-manual-correction-0' },
      'focus-sensor-1': { ded: 'mark-manual-corrected-lon' },
      'focus-sensor-2': { ded: 'mark-manual-corrected-lat' },
      'focus-sensor': { ded: 'mark-manual-corrected' },
      select: { ded: 'mark-manual-selected', mfd: 'hsd-manual-selected' },
      rtn: { ded: 'cni-26' },
    },
    slew: [],
  },
  'markpoint-hud': {
    // As the OFLY procedure's, but the jet is still 4 NM short of the runway and the HUD is the sensor; steerpoint 3 selected.
    initial: { mfd: 'hsd-start', ded: 'cni-3', x: { 'hud.screen': 'on', 'hud.ground': 'airfield', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'none', 'hud.soi': 'off', 'hud.slant-range-source': 'b' }, r: HUD_MARK },
    after: {
      mark: { ded: 'mark-hud', x: { 'hud.master-mode': 'vis', 'hud.soi': 'on', 'hud.harm-cues': 'mark-caged' } },
      store: { ded: 'mark-hud-26', mfd: 'hsd-hud-marked' },
      select: { ded: 'mark-hud-26-stpt', mfd: 'hsd-hud-sel', r: hudDiamond(SPT.mark, 26) },
      range: { mfd: 'hsd-hud-30' },
    },
    slew: { hud: true, step: 'slew', on: 'mark-caged', free: 'mark-free', done: 'mark-on', noun: 'mark cue', what: 'runway’s midpoint', target: MIDPOINT, start: FPM_AT, reach: 7, speed: 170, box: [395, 70, 755, 415] },
  },
  'markpoint-fcr': {
    // As the HUD mark's scene, the jet 4 NM short of the runway: the radar in ground map on the left MFD, the HSD on the right, steerpoint 3 selected.
    initial: { left: 'gm-not-soi', mfd: 'hsd-start', ded: 'cni-3' },
    after: {
      soi: { left: 'gm' }, hold: { left: 'gm-ftt' }, mark: { ded: 'mark-fcr' },
      store: { ded: 'mark-fcr-26', mfd: 'hsd-hud-marked' },
      select: { ded: 'mark-fcr-26-stpt', mfd: 'hsd-hud-sel' },
    },
    slew: { step: 'slew', on: 'gm', free: 'gm-free', done: 'gm-on', display: 'left', freeOnMove: true, what: 'runways’ midpoint', ...GM_SLEW },
  },
  'fcr-gm': {
    initial: { left: 'gx-not-soi', mfd: 'gx-pod' },
    after: {
      soi: { left: 'gx-far' }, range: { left: 'gx' }, snowplow: { left: 'gx-sp' }, 'snowplow-off': { left: 'gx' },
      freeze: { left: 'gx-fz' }, unfreeze: { left: 'gx' }, exp: { left: 'gx-exp' }, dbs1: { left: 'gx-dbs1' }, dbs2: { left: 'gx-dbs2' },
      hold: { left: 'gx-ftt' }, xr: { mfd: 'gx-pod-xr' }, narrow: { mfd: 'gx-pod-naro' }, reject: { left: 'gx-dbs2-on' }, norm: { left: 'gx-done' }, cz: { left: 'gx' },
    },
    slew: { step: 'slew', on: 'gx-dbs2', free: 'gx-dbs2-free', done: 'gx-dbs2-on', display: 'left', freeOnMove: true, what: 'parked aircraft', ...GX_SLEW },
  },
  'fcr-gmt': {
    initial: { left: 'gt-not-soi' },
    after: {
      soi: { left: 'gt-gm' }, menu: { left: 'gt-menu' }, gmt: { left: 'gt' }, cntl: { left: 'gt-cntl' }, 'mtr-high': { left: 'gt-cntl-hi' },
      'mtr-low': { left: 'gt-cntl' }, history: { left: 'gt-cntl-his' }, 'cntl-exit': { left: 'gt' }, exp: { left: 'gt-exp' },
      track: { left: 'gt-track' }, reject: { left: 'gt-exp-on' },
    },
    slew: { step: 'slew', on: 'gt-exp', free: 'gt-exp-free', done: 'gt-exp-on', display: 'left', freeOnMove: true, what: 'lead vehicle', ...GT_SLEW },
  },
  'fcr-sea': {
    initial: { left: 'se-not-soi' },
    after: {
      soi: { left: 'se-gm' }, menu: { left: 'se-menu' }, sea: { left: 'se' }, exp: { left: 'se-exp' },
      hold: { left: 'se-ftt' }, reject: { left: 'se-exp' },
    },
    slew: { step: 'slew', on: 'se', free: 'se-free', done: 'se-on', display: 'left', freeOnMove: true, what: 'ship', ...SE_SLEW },
  },
  'markpoint-tgp': {
    initial: { left: 'tgp-mark-runway', mfd: 'hsd-start', ded: 'cni-3' },
    enter: { recall: { ded: 'mark-tgp-next', mfd: 'hsd-hud-marked' } },
    after: {
      mark: { ded: 'mark-tgp' },
      recall: { ded: 'mark-tgp-26' },
      select: { ded: 'mark-tgp-selected', mfd: 'hsd-hud-sel' },
      rtn: { ded: 'cni-26' },
    },
    slew: [],
  },
  'fix-hud': {
    initial: { ded: 'cni-4', x: HUD_NAV, r: FIX_HUD },
    after: {
      fix: { ded: 'fix-hud' }, soi: { x: { 'hud.soi': 'on' } },
      enter: { ded: 'fix-hud-done', r: FIXED_HUD }, rtn: { ded: 'cni-4' },
    },
    slew: { hud: true, step: 'slew', on: 'none', free: 'none', done: 'fix-on', noun: 'steerpoint diamond', what: 'runway’s midpoint', target: MIDPOINT, start: driftAt, cue: () => ({ id: 'none', art: '', texts: [], keepHeading: true }), readings: diamondAt, then: { ded: 'fix-hud-delta' }, reach: 7, speed: 170, box: [395, 70, 755, 415] },
  },
  'fix-fcr': {
    initial: { left: 'gm-fix-not-soi', ded: 'cni-4', x: HUD_NAV, r: { ...HUD_MARK, ...hudDiamond(FCR_DRIFT, 4) } },
    after: {
      fix: { ded: 'fix-hud' }, seq: { ded: 'fix-fcr' }, soi: { left: 'gm-fix' },
      hold: { left: 'gm-fix-ftt', ded: 'fix-fcr-delta' },
      enter: { left: 'gm-fix-done', ded: 'fix-fcr-done', r: FIXED_HUD },
    },
    slew: { step: 'slew', on: 'gm-fix', free: 'gm-fix-free', done: 'gm-fix-on', display: 'left', freeOnMove: true, what: 'runways’ midpoint', ...GM_FIX_SLEW },
  },
  'acal-ralt': {
    // The INS altitude reads 115 ft low, so the diamond is drawn above its point until the calibration.
    initial: { ded: 'cni-4', x: HUD_NAV, r: { ...HUD_MARK, ...FIXED_HUD, 'hud.steerpoint-elevation': -+diamond(SPT.mark, GROUND.agl - 115).down.toFixed(1) } },
    after: {
      acal: { ded: 'acal-auto' }, man: { ded: 'acal-man' }, freeze: { ded: 'acal-man-frozen' },
      enter: { ded: 'acal-man-done', r: FIXED_HUD }, rtn: { ded: 'cni-4' },
    },
    slew: [],
  },
  'straight-in': straightScenario(),
  'pattern-entry': patternScenario(),
  'ils-landing': ilsScenario(),
  takeoff: {
    // Lined up on runway 13, brakes held, NWS engaged (the AR/NWS light), the HUD on in NAV, the engine at idle.
    initial: {
      mfd: 'off', left: 'off', ded: 'off', lit: [...WHEELS, NWS_LIT],
      x: { 'hud.screen': 'on', 'hud.ground': 'takeoff', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'none', 'hud.soi': 'off', 'hud.slant-range-source': 'b' },
      r: { ...takeoffHud(FRAME0), ...TAKEOFF_STEERPOINT, 'hud.ttg': 480, ...ENGINE(68, 98, 570, 30) },
      artwork: { 'hud.ground': takeoffGround({ u: FRAME0.u, eye: TAKEOFF.eye, pitch: FRAME0.pitch }) },
    },
    enter: { 'run-up': { r: ENGINE(90, 30, 650, 45) } },
    after: {
      nws: { lit: WHEELS },
      gear: { lit: ['landing-gear.gear-handle-light'] },
    },
    slew: [],
    scans: [
      rollScan('release', 0, TO_T.thrust, true, 'after the brakes come off', 'The brakes are off and the jet starts to move. Watch the HUD, or replay it below.'),
      rollScan('to70', TO_T.thrust, TO_T.v70, true, 'after the brakes come off', 'Watch the airspeed climb to 70 knots. Replay it or drag through it below.'),
      rollScan('accel', TO_T.v70, TO_T.rotate, false, 'after the brakes come off', 'Watch the airspeed climb to the rotation speed. Replay it or drag through it below.'),
      rollScan('rotate', TO_T.rotate, TO_T.positive, false, 'after the brakes come off', 'Watch the nose come up and the jet leave the runway. Replay it or drag through it below.'),
      { step: 'gear-check', secs: [TO_T.positive, TO_T.gearDone], ms: (TO_T.gearDone - TO_T.positive) * 1000, caption: 'after the brakes come off', prompt: 'Watch the gear light and the airspeed while the gear comes up. Replay it or drag through it below.', sample: s => takeoffPages(s, false) },
      rollScan('climb', TO_T.gearDone, TO_T.gearDone + 3, false, 'after the brakes come off', 'Watch the altitude continue to rise. Replay the climb or drag through it below.'),
    ],
  },
  hts: {
    // The SOI starts on the left MFD, which shows the targeting pod (Slave, on the selected steerpoint).
    initial: { mfd: 'menu-blank', left: 'tgp-soi', ded: 'cni' },
    after: {
      'select-had': { mfd: 'had-not-soi' }, soi: { mfd: 'had', left: 'tgp' }, thrt: { mfd: 'had-thrt' }, 'thrt-back': { mfd: 'had' },
      designate: { mfd: 'had-designated', left: 'tgp-sa6' }, 'sead-ded': { ded: 'sead' }, reject: { mfd: 'had-hover', ded: 'cni', left: 'tgp' },
      exp1: { mfd: 'had-exp1' }, exp2: { mfd: 'had-exp2' }, norm: { mfd: 'had-hover' },
    },
    slew: { step: 'slew', on: 'had', free: 'had-free', done: 'had-hover', ...HAD_SLEW },
  },
  'hts-targeting': {
    initial: { mfd: 'hadx', left: 'tgp', ded: 'cni' },
    after: {
      list: { ded: 'list' }, misc: { ded: 'misc' }, 'hts-page': { ded: 'hts-1' }, 'next-entry': { ded: 'hts-2' }, 'ded-rtn': { ded: 'cni' },
      thrt: { mfd: 'had-thrt' }, 'class-1': { mfd: 'had-thrt-c1' }, 'class-2': { mfd: 'had-thrt-man' }, 'thrt-back': { mfd: 'hadx' },
      cntl: { mfd: 'hadx-cntl' }, nav2: { mfd: 'hadx-cntl-nav2' }, 'cntl-back': { mfd: 'hadx-n' },
      range: { mfd: 'hadx-60' }, cen: { mfd: 'hadx-cen' }, dep: { mfd: 'hadx-60' },
      designate: { mfd: 'hadx-des', left: 'tgp-sa11' }, 'step-6': { mfd: 'hadx-t-des6', left: 'tgp-sa6-near' }, 'step-11': { mfd: 'hadx-t11', left: 'tgp-sa11-near' },
      'tgp-soi': { mfd: 'hadx-t-notsoi', left: 'tgp-sa11-soi' },
      track: { mfd: 'hadx-t-tracked', left: 'tgp-sa11-track' },
    },
    slew: { step: 'slew', on: 'hadx-60', free: 'hadx-60-free', done: 'hadx-60-hover', ...HADX.slew },
    // One page per HTS scan as the radar moves off the nose (the scan cycle time with only MAN in the scan: 0:08, compressed).
    enter: { bearings: { mfd: 'hadx-des-aid' }, 'step-6': { mfd: 'hadx-t11' } },
    // The bearing lines are drawn 4 NM apart: about 29 s at 490 kt (the guide gives no timings; illustrative).
    scans: { step: 'turn', pages: ['hadx-t5', 'hadx-t4', 'hadx-t3', 'hadx-t2'], secs: [0, 29, 59, 88], ms: 2600, caption: 'after the turn' },
  },
  'harm-shot': {
    // The jet's HAD is SOI after the turn; the left MFD shows the SMS format; the HUD is on, master arm off, in NAV.
    initial: { mfd: 'hadh', left: 'sms-ag88-off', ded: 'cni', x: { 'hud.screen': 'on', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'none' }, r: { 'hud.steerpoint-distance': 19, 'hud.slant-range': 19.5 } },
    after: {
      'a-g': { x: { 'hud.master-mode': 'harm' } },
      'master-arm': { x: { 'hud.master-arm': 'arm' } },
      power: { left: 'sms-ag88' }, wpn: { left: 'wpn-has' },
      // Designating moves steerpoint 4 onto the radar (p. 539), about 44 NM away; the HUD's range fields follow it.
      designate: { mfd: 'hadh-des', left: 'wpn-pos-handoff', x: { 'hud.master-mode': 'harm' }, r: { 'hud.steerpoint-distance': 44, 'hud.slant-range': 44.1 } },
      release: { left: 'wpn-pos-flight', x: { 'hud.harm-cues': 'none' } },
    },
    slew: { step: 'slew', on: 'hadh', free: 'hadh-free', done: 'hadh-hover', ...HADH.slew },
    // Pages a step shows as it opens: closing on the radar, then the HUD cues as the jet climbs into the missile zone.
    enter: { fly: { mfd: 'hadh-close', x: { 'hud.harm-cues': 'amz' }, r: { 'hud.steerpoint-distance': 12, 'hud.slant-range': 12.1 } }, mmz: { x: { 'hud.harm-cues': 'mmz' } } },
  },
  'maverick-pre': {
    // The left MFD shows the SMS format, AG65 selected; the HUD is on, in NAV, master arm off.
    initial: { left: 'sms-ag65-off', ded: 'cni', x: { 'hud.screen': 'on', 'hud.master-arm': 'none', 'hud.master-mode': 'nav' } },
    after: {
      'a-g': { x: { 'hud.master-mode': 'bore' } },
      'master-arm': { x: { 'hud.master-arm': 'arm' } },
      power: { left: 'sms-ag65-on' }, wpn: { left: 'wpn-mav-bore' },
      pre: { left: 'wpn-mav-pre-notsoi', x: { 'hud.master-mode': 'pre' } }, soi: { left: 'wpn-mav-pre' },
      fov: { left: 'wpn-mav-narrow' }, lock: { left: 'wpn-mav-track' }, release: { left: 'wpn-mav-7' },
    },
    // The seeker is slewed by hand: the picture moves under the crosshairs until the lead tank is there.
    slew: { step: 'slew', on: 'wpn-mav-pre', free: 'wpn-mav-pre', done: 'wpn-mav-pre', display: 'left', what: 'tank', ...MAV_SLEW },
    // The 3-minute warm-up (guide p. 675), compressed.
    warm: { step: 'power', secs: 180, ms: 6000, label: 'Warming up…', busy: 'The Mavericks are warming up: 3 minutes in the jet, a few seconds here.', ready: 'The 3 minutes are up: the Mavericks are in standby, ready to use. Continue.', after: { left: 'sms-ag65' } },
  },
  // GBU-12 laser delivery (CCRP) on the way to a fuel depot: the pod on the right MFD, the SMS on the left (mfd-sms-bomb.ts, mfd-tgp.ts).
  'gbu12-tgp': {
    initial: {
      left: 'sms-gb12-ccip', mfd: 'gb-slave', ded: 'cni',
      x: { 'hud.screen': 'on', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'none', 'hud.soi': 'on', 'hud.laser': 'none', 'hud.slant-range-source': 'b' },
      r: GBU_HUD,
    },
    after: {
      'lasr-rtn': { ded: 'cni' },
      'a-g': { x: { 'hud.master-mode': 'ccip' } },
      'sub-mode': { left: 'sms-gb12-ccrp', x: { 'hud.master-mode': 'ccrp', 'hud.harm-cues': 'ccrp-off' } },
      'master-arm': { left: 'sms-gb12-rdy', x: { 'hud.master-arm': 'arm' } },
      'laser-arm': { mfd: 'gb-armed', x: { 'hud.laser': 'l' } },
      'tgp-soi': { mfd: 'gb-soi', x: { 'hud.soi': 'off' } },
      track: { mfd: 'gb-trk', x: { 'hud.slant-range-source': 't' } },
      'narrow-1': { mfd: 'gb-wxr' }, narrow: { mfd: 'gb-narrow' },
      hold: { x: { 'hud.harm-cues': 'ccrp-fall', 'hud.slant-range-source': 'l' }, r: { 'hud.ttg': 10 }, artwork: {} },
      lase: { mfd: 'gb-lase', artwork: {}, x: { 'hud.slant-range-source': 'l' }, r: { 'hud.slant-range': gbRange(GB_LASE_S) } },
      'lase-stop': { mfd: 'gb-stop', artwork: {}, x: { 'hud.slant-range-source': 't' }, r: { 'hud.slant-range': gbRange(GB_STOP_S) } },
      'bda-1': { mfd: 'gb-nxr' }, bda: { mfd: 'gb-bda', artwork: {} },
      safe: { mfd: 'gb-off', left: 'sms-gb12-away', artwork: {}, x: { 'hud.laser': 'none' } },
    },
    // Closer to the target, 34 s from the release point.
    enter: { 'ccrp-look': { mfd: 'gb-run', artwork: {}, x: { 'hud.harm-cues': 'ccrp-off' }, r: { 'hud.slant-range': 9, 'hud.steerpoint-distance': 9, 'hud.ttg': 34 } } },
    slew: { step: 'tgp-slew', on: 'gb-soi', free: 'gb-slew', done: 'gb-slew', freeOnMove: true, ...TGP_SLEW_G },
    scans: [
      // Fly the marker onto the steering line: the line starts 2.4° right and closes as the jet turns, with the time to release running down.
      {
        step: 'steer', secs: [0, 6], ms: 6000, caption: 'of playback', prompt: 'Bank right until the flight path marker is nearly on the steering line, then level the wings. Replay it or drag through it below.',
        sample: steerFrame,
      },
      // The solution cue falls in the last 10 s, and the bomb goes when it reaches the marker.
      {
        step: 'release', secs: [0, 10], ms: 6000, caption: 'to release', prompt: 'Keep holding the release button and the marker on the line. Replay it or drag through it below.',
        sample: s => ({ ...ccrpFrame('ccrp-run', 0, 10 - s, s >= 10), left: s >= 10 ? 'sms-gb12-away' : 'sms-gb12-rdy' }),
      },
      // The jet flies straight on after the release, the pod tracking: seconds counted from the release.
      {
        step: 'turn', secs: [0, GB_LASE_S], ms: 7000, caption: 'after the release', prompt: 'Fly straight on with the pod tracking. Replay it or drag through it below.',
        sample: s => ({ mfd: 'gb-impact', artwork: { 'right-mfd.display': renderMfdPage(mfdDisplay, 'display', gbImpactPage(s, false)) }, x: { 'hud.slant-range-source': 't' }, r: { 'hud.slant-range': gbRange(s) } }),
      },
      // The laser is on from 12 s before the hit; the picture turns over as the jet passes the target, and the bomb hits just after.
      {
        step: 'impact', secs: [GB_LASE_S, GB_STOP_S], ms: 8000, advance: true, caption: 'after the release', prompt: 'Keep the trigger held and watch the pod flip as you pass the target, and the hit just after.',
        hold: { control: 'stick.trigger', to: 'first' }, holdPrompt: 'The laser is off. Pull the trigger to the first detent and hold it: the bomb needs the laser until the hit, so the run waits.',
        sample: (s, held) => {
          const lasing = held('stick.trigger', 'first');
          return { mfd: 'gb-impact', artwork: { 'right-mfd.display': renderMfdPage(mfdDisplay, 'display', gbImpactPage(s, lasing)) }, x: { 'hud.slant-range-source': lasing ? 'l' : 't' }, r: { 'hud.slant-range': gbRange(s) } };
        },
      },
    ],
  },
  // Targeting pod familiarization on the right MFD: power, modes, tracking, sensors, laser, LST, IR pointer, A-A (mfd-tgp.ts).
  tgp: {
    initial: {
      left: 'sms-gb12-ccip', mfd: 'tg-off', ded: 'cni',
      x: { 'hud.screen': 'on', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'none', 'hud.soi': 'on', 'hud.laser': 'none', 'hud.slant-range-source': 'b' },
      r: GBU_HUD,
    },
    after: {
      power: { mfd: 'tg-ibit' }, menu: { mfd: 'tg-menu' }, ag: { mfd: 'tg-slave' }, ovrd: { mfd: 'tg-ovrd' }, 'ovrd-off': { mfd: 'tg-slave' },
      soi: { mfd: 'tg-soi', x: { 'hud.soi': 'off' } },
      area: { mfd: 'tg-area', x: { 'hud.slant-range-source': 't' } }, 'narrow-1': { mfd: 'tg-wxr' }, narrow: { mfd: 'tg-narrow' }, point: { mfd: 'tg-point' }, wt: { mfd: 'tg-point-wt' }, inr: { mfd: 'tg-inr' }, reacquire: { mfd: 'tg-point-wt' },
      bhot: { mfd: 'tg-bhot' }, tv: { mfd: 'tg-tv' }, 'pip-1': { mfd: 'tg-tv-wide' }, pip: { mfd: 'tg-pip' }, whot: { mfd: 'tg-whot' },
      'xr-on': { mfd: 'tg-xr-proc' }, 'xr-off': { mfd: 'tg-point-wt' }, declutter: { mfd: 'tg-declutter' }, 
      cntl: { mfd: 'tg-cntl' }, mgc: { mfd: 'tg-cntl-mgc' }, 'cntl-back': { mfd: 'tg-point-wt' },
      'lasr-field-1': { ded: 'lasr-lst' }, 'lasr-field': { ded: 'lasr-mode' }, 'lasr-trng': { ded: 'lasr-trng' }, 'lasr-rtn': { ded: 'cni' },
      'laser-arm': { mfd: 'tg-n-trng' }, fire: { mfd: 'tg-n-fire', x: { 'hud.slant-range-source': 'l' } },
      'laser-off': { mfd: 'tg-n-point', x: { 'hud.laser': 'none' } },
      'mt-on': { mfd: 'tg-mt-on' }, 'mt-add': { mfd: 'tg-mt-1' }, 'mt-cycle': { mfd: 'tg-mt-3' }, 'mt-off': { mfd: 'tg-n-point' },
      'slave-back': { mfd: 'tg-n-slave', x: { 'hud.slant-range-source': 'b' } }, cz: { mfd: 'tg-n-zero' },
      'lst-on': { mfd: 'tg-lst-1' }, 'lst-off': { mfd: 'tg-lst-off', x: { 'hud.harm-cues': 'none' } }, 'lst-point': { mfd: 'tg-n-point', x: { 'hud.slant-range-source': 't' } },
      'ptr-on': { mfd: 'tg-ptr', x: { 'hud.laser': 'p' } }, 'ptr-fire': { mfd: 'tg-ptr-fire', x: { 'hud.laser': 'none', 'hud.harm-cues': 'ptr-fire' } },       'ptr-off': { mfd: 'tg-n-point', x: { 'hud.laser': 'none' } },
      'declutter-release': { mfd: 'tg-point-wt' }, 'fire-stop': { mfd: 'tg-n-trng', x: { 'hud.slant-range-source': 't' } },
      'ptr-release': { mfd: 'tg-ptr', x: { 'hud.laser': 'p', 'hud.harm-cues': 'none' } },
      mask: { mfd: 'tg-n-point', x: { 'hud.harm-cues': 'none' } },
      'aa-menu': { mfd: 'tg-menu' }, 'aa-select': { mfd: 'tg-aa' }, 'aa-track': { mfd: 'tg-aa-point' }, 'aa-menu2': { mfd: 'tg-menu' }, 'aa-back': { mfd: 'tg-n-zero' },
      stow: { mfd: 'tg-ovrd' }, 'power-off': { mfd: 'tg-off' },
    },
    // Airborne from step 3; the jet closes to 7.2 NM for the laser.
    enter: {
      'lasr-open': { mfd: 'tg-n-point', r: { 'hud.slant-range': 7.2, 'hud.steerpoint-distance': 7, 'hud.ttg': 54 } },
    },
    slew: { step: 'tgp-slew', on: 'tg-soi', free: 'tg-slew', done: 'tg-slew', freeOnMove: true, ...TGP_SLEW_G },
    // 12 minutes of initialization, compressed (guide p. 486, 504).
    warm: { step: 'power', secs: 720, ms: 7000, label: 'Initializing…', busy: 'The pod is initializing: about 12 minutes in the jet, a few seconds here.', ready: 'Initialization is complete: the pod is in standby. Continue.', after: { mfd: 'tg-stby' } },
    dial: [{
      step: 'zoom', control: 'throttle.man-rng', page: 'tg-zoom-{pos}', ok: ['p50', 'p60', 'p70', 'p80', 'p90', 'p100'], seen: ['p10', 'p20', 'p30', 'p40'], display: 'right',
      prompt: 'Press and drag on the MAN RNG knob to turn it up and enlarge the picture.',
      near: 'The picture is only a little larger. Turn the knob further.',
      done: 'The picture is enlarged: the zoom setting at the top reads above 2X.',
    }, {
      step: 'zoom-out', control: 'throttle.man-rng', page: 'tg-zoom-{pos}', ok: ['p0'], seen: ['p10', 'p20', 'p30', 'p40'], display: 'right',
      prompt: 'Turn the MAN RNG knob all the way back down.',
      near: 'Nearly there. Turn the knob fully down.',
      done: 'The zoom setting at the top reads 1.0X.',
    }],
    scans: [
      { step: 'xr-wait', secs: [0, 2, 4], ms: 1800, caption: 'of processing', prompt: 'Watch the picture while the XR processing runs. Replay it or drag through it below.', pages: [{ mfd: 'tg-xr-proc' }, { mfd: 'tg-xr-proc' }, { mfd: 'tg-xr-done' }] },
      {
        step: 'lst-scan', secs: [0, 2, 4, 6, 8], ms: 1600, caption: 'of searching', prompt: 'Watch the search, detection and track. Replay it or drag through it below.',
        pages: [{ mfd: 'tg-lst-1', x: { 'hud.harm-cues': 'none' } }, { mfd: 'tg-lst-2', x: { 'hud.harm-cues': 'none' } }, { mfd: 'tg-lst-1', x: { 'hud.harm-cues': 'none' } }, { mfd: 'tg-lst-det', x: { 'hud.harm-cues': 'none' } }, { mfd: 'tg-lst-trk', x: { 'hud.harm-cues': 'tisl' } }],
      },
      {
        step: 'mask', secs: [0, 5, 10], ms: 2200, caption: 'of the turn', prompt: 'Watch the pod as the turret reaches the fuselage. Replay it or drag through it below.',
        pages: [{ mfd: 'tg-n-point', x: { 'hud.harm-cues': 'none' } }, { mfd: 'tg-mask-warn', x: { 'hud.harm-cues': 'mask' } }, { mfd: 'tg-mask', x: { 'hud.harm-cues': 'mask' } }],
      },
    ],
  },
  'maverick-handoff': {
    // The pod is on the right MFD, slaved to steerpoint 3; the left MFD shows the SMS format, AG65 (D) selected; NAV, master arm off.
    initial: { mfd: 'tgp-b', left: 'sms-d-off', ded: 'cni', x: { 'hud.screen': 'on', 'hud.master-arm': 'none', 'hud.master-mode': 'nav' } },
    after: {
      'a-g': { x: { 'hud.master-mode': 'bore' } }, 'master-sim': { x: { 'hud.master-arm': 'sim' } },
      power: { left: 'sms-d-on' }, pre: { left: 'sms-d-pre', x: { 'hud.master-mode': 'pre' } }, wpn: { left: 'wpn-d-b-wide' }, fov: { left: 'wpn-d-b-narrow' },
      'tgp-soi': { mfd: 'tgp-b-soi' }, 'wpn-soi': { mfd: 'tgp-b-on', left: 'wpn-d-b' },
      lock: { left: 'wpn-d-b-track' }, break: { left: 'wpn-d-b-slaved' },
      step: { left: 'wpn-d-b7-wide', mfd: 'tgp-b-on7' }, fov7: { left: 'wpn-d-b7' }, lock7: { left: 'wpn-d-b7-track' }, break7: { left: 'wpn-d-b7-slaved' },
      'cz-soi': { mfd: 'tgp-b-on7-soi', left: 'wpn-d-b7-notsoi' }, cz: { mfd: 'tgp-b-cz', left: 'wpn-d-b7-cz' }, sms: { left: 'sms-d-pre7' }, 'power-off': { left: 'sms-d-pre-off' },
      'power-on': { left: 'sms-d-pre-on' },
      wpn2: { left: 'wpn-d-t-wide' }, fov2: { left: 'wpn-d-t' }, 'tgp-soi2': { mfd: 'tgp-t-soi' },
      release: { left: 'wpn-d-t-3', mfd: 'tgp-t-3' },
    },
    // Steerpoint 5 selected on the way to the target: the pod slews to it.
    enter: { 'power-on': { mfd: 'tgp-t' } },
    slew: [
      { step: 'tgp-slew', on: 'tgp-b-soi', free: 'tgp-b-soi-cz', done: 'tgp-b-soi-cz', freeOnMove: true, ...TGP_SLEW_B },
      { step: 'mav-slew', on: 'wpn-d-b', free: 'wpn-d-b', done: 'wpn-d-b', display: 'left', ...MAV_D_SLEW3 },
      { step: 'slew7', on: 'wpn-d-b7', free: 'wpn-d-b7', done: 'wpn-d-b7', display: 'left', ...MAV_D_SLEW7 },
      { step: 'tgp-slew2', on: 'tgp-t-soi', free: 'tgp-t-soi-cz', done: 'tgp-t-soi-cz', freeOnMove: true, ...TGP_SLEW_T },
    ],
    // The 3-minute warm-up (guide p. 675), compressed, once to boresight and again before the shot.
    warm: [
      { step: 'power', secs: 180, ms: 6000, label: 'Warming up…', busy: 'The Mavericks are warming up: 3 minutes in the jet, a few seconds here.', ready: 'The 3 minutes are up: the Mavericks are in standby. Continue.', after: { left: 'sms-d' } },
      { step: 'power-on', secs: 180, ms: 6000, label: 'Warming up…', busy: 'The Mavericks are warming up again: 3 minutes in the jet, a few seconds here.', ready: 'The 3 minutes are up: the Mavericks are ready. Continue.', after: { left: 'sms-d-pre-rdy' } },
    ],
    // The correlator's handoff, letter by letter (the guide gives no timings; illustrative).
    scans: {
      step: 'handoff', secs: [0, 1, 3, 4], ms: 1400, caption: 'after the pod stops', prompt: 'Watch the letter over station 7 on either format. Replay it or drag through it below.',
      pages: [{ left: 'wpn-d-t-1', mfd: 'tgp-t-1' }, { left: 'wpn-d-t-2', mfd: 'tgp-t-2' }, { left: 'wpn-d-t-T', mfd: 'tgp-t-T' }, { left: 'wpn-d-t-C', mfd: 'tgp-t-C' }],
    },
  },
};

// Unguided bombs (CCIP, CCRP, offset pop-up, loft): the SMS page on the left MFD, and the HUD cues and the country behind them
// drawn from one flight path per procedure (procedure-strike.ts); every playback is a span of that path.
/** A flown frame as the pages to show, with more pages over it. */
const flown = (f: StrikeFrame, more: Pages = {}): Pages => ({ ...more, x: { ...more.x, ...f.x }, r: { ...more.r, ...f.r }, artwork: f.artwork });
/** A playback of the path from `t0` to `t1`: its clock runs from 0 (the path's own time is `t0 + s`). */
const span = (step: string, t0: number, t1: number, frameAt: (t: number) => Pages, o: { ms: number; caption: string; prompt: string; hold?: Scan['hold']; holdPrompt?: string; fire?: boolean }): Scan => ({
  step, secs: [0, +(t1 - t0).toFixed(2)], ms: o.ms, caption: o.caption, prompt: o.prompt, ...(o.fire ? { fire: true } : {}), ...(o.hold ? { hold: o.hold, holdPrompt: o.holdPrompt } : {}), sample: s => frameAt(t0 + s),
});
const diveRun = span('dive', 0, ccip.t1, t => flown(ccip.frame(t)), { ms: 2500, caption: 'of playback', prompt: 'Hold the dive until the pipper comes onto the glass. Replay it or drag through it below.' });
const HOLD_RELEASE = { hold: { control: 'stick.weapon-release', to: 'in' }, holdPrompt: 'The release button is up. Press and hold it: the jet releases only while you hold it, so the run waits.' } as const;
/** For a held release whose weapons take target data first. */
const HOLD_DATA = { ...HOLD_RELEASE, holdPrompt: 'The release button is up. Press and hold it again: the run waits. In the jet, letting go once the weapons are taking their data can leave a hung store.' } as const;
const AWAY_PROMPT = 'Level out and roll into the turn away. Replay it or drag through it below.';
/** The release run: the last 10 s to the bomb coming off, gated on the button. */
const releaseRun = (key: string, sub: 'ccip' | 'ccrp', tRel: number, frameAt: (t: number) => StrikeFrame, step = 'release', from = 'rdy', to = 'away'): Scan =>
  span(step, tRel - 10, tRel, t => flown(frameAt(t), { left: `sms-${key}-${sub}-${t >= tRel - 0.001 ? to : from}` }), { ms: 6000, caption: 'to release', prompt: 'Keep holding the release button and the marker on the line. Replay it or drag through it below.', ...HOLD_RELEASE });
const awayRun = (step: string, key: string, sub: 'ccip' | 'ccrp', frameAt: (s: number) => StrikeFrame, last = 'away'): Scan =>
  span(step, 0, 5, s => flown(frameAt(s), { left: `sms-${key}-${sub}-${last}` }), { ms: 5000, caption: 'after the release', prompt: AWAY_PROMPT });
/** The wing drop and trim of the cluster procedures: `level` is the HUD once clear, the right wing then sinking. */
const IMPACT_AFTER = 4;
/** A JSOW HUD frame with the pod beside it: `sec` seconds into the turn, `ttg` seconds before the hit (negative after it). */
const jsPod = (f: StrikeFrame, sec: number, ttg: number, mfd = 'js-impact') => {
  const look = podLook(sec), g = flown(f, { mfd });
  return { ...g, artwork: { ...g.artwork, 'right-mfd.display': renderMfdPage(mfdDisplay, 'display', jsImpactPage(-ttg, look.nm, look.bearing)) } };
};
const heavyWing = (level: Pages) => {
  const rolled = (roll: number): Pages => ({ ...level, r: { ...level.r, 'hud.roll': roll, 'sg.roll': roll } });
  const scan: Scan = {
    step: 'wing', secs: [0, 6], ms: 6000, caption: 'after levelling', prompt: 'Watch the horizon tilt as the right wing sinks. Replay it or drag through it below.',
    sample: s => rolled(+(13 * Math.min(1, s / 4)).toFixed(1)),
  };
  return { scan, trimmed: rolled(0) };
};
const cbu87Wing = heavyWing(flown(ccip.away(5))), cbu105Wing = heavyWing(flown(wcmdPre.away(8)));
const EMPTY_LIT = ['left-eyebrow.master-caution', 'caution.stores-config'];
const emptyAfter: Record<string, Pages> = { caution: { lit: ['caution.stores-config'] }, cat: { lit: [] } };
const jdamRuns = (run: typeof jdamVis, ids: [steer: string, range: string, away: string], sms: string, upTo = 'into the bracket'): Scan[] => [
  span(ids[0], 0, STEER_END, t => flown(run.frame(t)), { ms: 6000, caption: 'of playback', prompt: 'Bank until the flight path marker is on the steering line, then level the wings. Replay it or drag through it below.' }),
  span(ids[1], STEER_END, run.rangeAt, t => flown(run.frame(t)), { ms: run.rangeMs, caption: 'of playback', prompt: `Hold the line and watch the range caret come down ${upTo}. Replay it or drag through it below.` }),
  span(ids[2], 0, 8, s => flown(run.away(s), { left: sms }), { ms: 5000, caption: 'after the release', prompt: 'Level out and roll into the turn away. Replay it or drag through it below.' }),
];
Object.assign(SCENARIOS, {
  // GBU-38 JDAM: a pre-planned drop on the steerpoint, then a target designated through the HUD in VIS (mfd-sms-jdam.ts, procedure-jdam.ts).
  jdam: {
    ground: groundOf,
    initial: { left: 'menu-blank', mfd: 'menu-blank', ded: 'cni', x: { ...BOMB_X, 'hud.soi': 'off' }, r: { ...BOMB_HUD, ...jdamPre.frame(0).r } },
    after: {
      'a-g': { left: 'sms-jd-off', x: { 'hud.master-mode': 'pre' } },
      power: { left: 'sms-jd-align' },
      cntl: { left: 'sms-jd-cntl' }, 'cntl-back': { left: 'sms-jd-pre' },
      'master-arm': flown(jdamPre.frame(0), { left: 'sms-jd-pre-rdy', x: { 'hud.master-arm': 'arm' } }),
      hold: flown(jdamPre.held(JDAM_CUED.hold)),
      release: flown(jdamPre.frame(jdamPre.tRel), { left: 'sms-jd-pre-away' }),
      vis: flown(visSlewFrame(), { left: 'sms-jd-vis', x: { 'hud.master-mode': 'vis', 'hud.soi': 'on' } }),
      designate: flown(jdamVis.frame(0)),
      'vis-release': flown(jdamVis.frame(jdamVis.tRel), { left: 'sms-jd-empty' }),
      ...emptyAfter,
      safe: { left: 'sms-jd-safe', x: { 'hud.master-arm': 'none' } },
    },
    enter: { spot: flown(visBeforeFrame(-9)), vis: flown(visBeforeFrame()), caution: { lit: EMPTY_LIT } },
    warm: { step: 'power', secs: 180, ms: 6000, label: 'Aligning…', busy: 'The GBU-38s are aligning: a few minutes in the jet, a few seconds here.', ready: 'Alignment is complete: the status reads RDY. Continue.', after: { left: 'sms-jd-pre' } },
    slew: { hud: true, step: 'slew', on: 'jdam-slew', free: 'jdam-slew', done: 'jdam-on', noun: 'target designator box', what: 'gun', target: JDAM_SLEW.target, start: JDAM_SLEW.start, cue: JDAM_SLEW.cue, readings: JDAM_SLEW.readings, reach: 7, speed: 170, box: [395, 70, 755, 415] },
    scans: [
      ...jdamRuns(jdamPre, ['steer', 'range', 'away'], 'sms-jd-pre-away', 'toward the bracket'),
      {
        step: 'release', secs: [0, JDAM_CUED.rel - JDAM_CUED.hold], ms: 7000, caption: 'to release', prompt: 'Keep holding the release button and the marker on the line. Replay it or drag through it below.', ...HOLD_RELEASE,
        sample: (s: number) => {
          const t = JDAM_CUED.hold + s, gone = t >= JDAM_CUED.rel - 0.001;
          return flown(gone ? jdamPre.frame(JDAM_CUED.rel) : jdamPre.held(t), { left: gone ? 'sms-jd-pre-away' : 'sms-jd-pre-rdy' });
        },
      },
      span('spot', -9, 0, t => flown(visBeforeFrame(t)), { ms: 9000, caption: 'of the gunfire', prompt: 'Watch where the tracer climbs from. Replay it or drag through it below.' }),
      ...jdamRuns(jdamVis, ['vis-steer', 'vis-range', 'vis-away'], 'sms-jd-empty'),
    ],
  },
});
const bombAfter = (key: string, sub: 'ccip' | 'ccrp'): Record<string, Pages> => ({
  'a-g': { x: { 'hud.master-mode': 'ccip' } },
  'master-arm': { left: `sms-${key}-${sub}-rdy`, x: { 'hud.master-arm': 'arm' } },
});
const ccrpModeAfter = (key: string, cue: Pages, mode = 'ccrp'): Pages => ({ ...cue, left: `sms-${key}-ccrp`, x: { ...cue.x, 'hud.master-mode': mode } });
Object.assign(SCENARIOS, {
  'unguided-ccip': {
    ground: groundOf,
    initial: { left: 'sms-m82-ccip', mfd: 'menu-blank', ded: 'cni', x: BOMB_X, r: { ...BOMB_HUD, ...ccip.start() } },
    after: {
      ...bombAfter('m82', 'ccip'),
      'master-arm': flown(ccip.frame(0), { left: 'sms-m82-ccip-rdy', x: { 'hud.master-arm': 'arm' } }),
      release: flown(ccip.frame(ccip.tRel), { left: 'sms-m82-ccip-away' }),
      'pd-hold': flown(ccip.hold2(2)),
      ...emptyAfter,
    },
    enter: {
      'pd-tdc': flown(ccip.frame2(0), { left: 'sms-m82-ccip-away' }),
      caution: { lit: EMPTY_LIT },
    },
    slew: [],
    scans: [
      diveRun,
      span('track', ccip.t1, ccip.tRel, t => flown(ccip.frame(t)), { ms: 5000, caption: 'of playback', prompt: 'Hold the dive and let the pipper climb the line onto the truck. Replay it or drag through it below.' }),
      awayRun('pull-up', 'm82', 'ccip', ccip.away),
      releaseRun('m82', 'ccip', ccip.tRel2, ccip.hold2, 'pd-release', 'away', 'empty'),
      awayRun('pd-pull-up', 'm82', 'ccip', ccip.away2, 'empty'),
    ],
  },
  'unguided-ccrp': {
    ground: groundOf,
    initial: { left: 'sms-m82-ccip', mfd: 'menu-blank', ded: 'cni', x: BOMB_X, r: { ...BOMB_HUD, ...ccrp.start() } },
    after: {
      ...bombAfter('m82', 'ccrp'),
      'sub-mode': ccrpModeAfter('m82', flown(ccrp.frame(0))),
      hold: flown(ccrp.frame(ccrp.tHold)),
    },
    enter: { 'ccrp-look': flown(ccrp.frame(0)) },
    slew: [],
    scans: [
      span('steer', 0, ccrp.steerEnd, t => flown(ccrp.frame(t)), { ms: 6000, caption: 'of playback', prompt: 'Bank right until the flight path marker is nearly on the steering line, then level the wings. Replay it or drag through it below.' }),
      releaseRun('m82', 'ccrp', ccrp.tRel, ccrp.frame),
      awayRun('pull-up', 'm82', 'ccrp', ccrp.away),
    ],
  },
  'unguided-popup': {
    ground: groundOf,
    initial: { left: 'sms-m82a-ccip', mfd: 'menu-blank', ded: 'cni', x: BOMB_X, r: { ...BOMB_HUD, ...popup.start() } },
    after: {
      ...bombAfter('m82a', 'ccrp'),
      'sub-mode': ccrpModeAfter('m82a', flown(popup.frame(-16, false)), 'vrpcrp'),
      'rp-overfly': flown(popup.frame(popup.rp, true)),
      hold: flown(popup.frame(popup.tRel - 10, true)),
    },
    enter: {
      'vrp-look': flown(popup.frame(-16, false)),
      'to-rp': flown(popup.frame(-16, false)),
      'rp-overfly': flown(popup.frame(popup.rp, false)),
      'td-box': flown(popup.frame(popup.tD, true)),
    },
    slew: [],
    scans: [
      span('to-rp', -16, popup.rp, t => flown(popup.frame(t, false)), { ms: 5000, caption: 'of playback', prompt: 'Fly at the junction and watch it come down toward the nose. Replay it or drag through it below.' }),
      span('to-pup', popup.rp, 0, t => flown(popup.frame(t, true)), { ms: 5000, caption: 'of playback', prompt: 'Stay low and fly over the pull-up point. Replay it or drag through it below.' }),
      span('pop', 0, popup.t2, t => flown(popup.frame(t, true)), { ms: 6000, caption: 'of playback', prompt: 'Pull up at the circle and climb. Replay it or drag through it below.' }),
      span('apex', popup.t2, popup.tD, t => flown(popup.frame(t, true)), { ms: 4000, caption: 'of playback', prompt: 'Roll toward the target and pull the nose down onto it. Replay it or drag through it below.' }),
      span('align', popup.tD, popup.tRel - 10, t => flown(popup.frame(t, true)), { ms: 2500, caption: 'of playback', prompt: 'Bring the marker onto the line. Replay it or drag through it below.' }),
      releaseRun('m82a', 'ccrp', popup.tRel, t => popup.frame(t, true)),
      awayRun('pull-off', 'm82a', 'ccrp', popup.away),
    ],
  },
  'unguided-toss': {
    ground: groundOf,
    initial: { left: 'sms-m82-ccip', mfd: 'menu-blank', ded: 'cni', x: BOMB_X, r: { ...BOMB_HUD, ...toss.start() } },
    after: {
      ...bombAfter('m82', 'ccrp'),
      'sub-mode': ccrpModeAfter('m82', flown(toss.frame(-10)), 'vrpcrp'),
      hold: flown(toss.frame(toss.tHold)),
    },
    enter: { 'run-in': flown(toss.frame(-10)) },
    slew: [],
    scans: [
      span('steer', -10, 0, t => flown(toss.frame(t)), { ms: 5000, caption: 'of playback', prompt: 'Bring the marker onto the line and hold it there up to the pull-up point. Replay it or drag through it below.' }),
      span('pull-up', 0, toss.tHold, t => flown(toss.frame(t)), { ms: 2500, caption: 'of playback', prompt: 'Pull up smoothly into the climb. Replay it or drag through it below.' }),
      releaseRun('m82', 'ccrp', toss.tRel, toss.frame),
      awayRun('turn-away', 'm82', 'ccrp', toss.away),
    ],
  },
} satisfies Record<string, Scenario>);

Object.assign(SCENARIOS, {
  'hmcs-alignment': hmcsAlignment(),
  'radar-acm': radarAcm(),
  'selective-jettison': {
    initial: { left: 'sms-inv-nav', mfd: 'menu-blank', ded: 'cni', x: { ...HUD_NAV, 'hud.ground': 'none' }, r: { ...HUD_CAP, ...levelHud(1), 'hud.altitude': 15000, 'hud.velocity': 420, 'hud.mach': 0.8, 'hud.heading': 90, 'hud.g': 1, 'hud.radar-alt': 13500 } },
    after: {
      sj: { left: 'sms-sj', x: { 'hud.master-mode': 'jett' } },
      st3: { left: 'sms-sj-3a' }, st7a: { left: 'sms-sj-3a-7a' }, st7b: { left: 'sms-sj-3a-7b' }, 'drop-bombs': { left: 'sms-sj-3a-7b-gone' },
      tank4: { left: 'sms-sj-bombs-gone-4' }, tank6: { left: 'sms-sj-bombs-gone-4-6' }, 'drop-tanks': { left: 'sms-sj-all-gone' },
      exit: { left: 'sms-inv-nav-all-gone', x: { 'hud.master-mode': 'nav' } },
    },
    slew: [],
  },
  // Rockets in CCIP: a shallower dive on the same ground (mfd-sms-rocket.ts, procedure-strike.ts).
  'rockets-ccip': {
    ground: groundOf,
    initial: { left: 'menu-blank', mfd: 'menu-blank', ded: 'cni', x: { ...BOMB_X, 'hud.soi': 'off', 'hud.slant-range-source': 'f' }, r: { ...BOMB_HUD, ...rocket.start() } },
    after: {
      'a-g': flown(rocket.frame(0), { left: 'sms-rk-sgl', x: { 'hud.master-mode': 'ccip' } }),
      pair: { left: 'sms-rk-pair' },
      'master-arm': { left: 'sms-rk-rdy', x: { 'hud.master-arm': 'arm' } },
      release: flown(rocket.frame(rocket.tRel), { left: 'sms-rk-away' }),
    },
    slew: [],
    scans: [
      span('track', 0, rocket.tRel, t => flown(rocket.frame(t)), { ms: 6000, caption: 'of playback', prompt: 'Hold the dive and let the pipper creep onto the fuel truck. Replay it or drag through it below.' }),
      span('release', 0, rocket.fireSecs, s => flown(rocket.run(s), { left: 'sms-rk-away' }), { ms: 4000, caption: 'after firing', prompt: 'Watch the smoke trails run in and the rockets hit the fuel truck. Replay it or drag through it below.', fire: true }),
      span('away', rocket.fireSecs, rocket.fireSecs + rocket.awaySecs, s => flown(rocket.run(s), { left: 'sms-rk-away' }), { ms: 5000, caption: 'after firing', prompt: 'Pull up and roll away from the target. Replay it or drag through it below.' }),
    ],
  },
  // Emergency stores jettison: level flight in NAV; the E-J page (mfd-sms-ej.ts) and JETT show while the button is held.
  'ordnance-jettison': {
    initial: { left: 'menu-blank', mfd: 'menu-blank', ded: 'cni', x: { 'hud.screen': 'on', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'none', 'hud.slant-range-source': 'b', 'hud.soi': 'off' }, r: { ...HUD_CAP, ...levelHud(1), 'hud.altitude': 15000, 'hud.velocity': 420, 'hud.mach': 0.8, 'hud.heading': 90, 'hud.g': 1, 'hud.radar-alt': 13500 } },
    after: { press: { left: 'sms-ej', x: { 'hud.master-mode': 'jett' } } },
    enter: { back: { left: 'menu-blank', x: { 'hud.master-mode': 'nav' } } },
    slew: [],
  },
  // CBU-87 in CCIP: the unguided CCIP dive on the same truck column, with the dispenser's SMS page.
  'cbu87-ccip': {
    ground: groundOf,
    initial: { left: 'menu-blank', mfd: 'menu-blank', ded: 'cni', x: { ...BOMB_X, 'hud.soi': 'off' }, r: { ...BOMB_HUD, ...ccip.start() } },
    after: {
      'a-g': { left: 'sms-cb87-ccip', x: { 'hud.master-mode': 'ccip' } },
      'master-arm': flown(ccip.frame(0), { left: 'sms-cb87-ccip-rdy', x: { 'hud.master-arm': 'arm' } }),
      release: flown(ccip.frame(ccip.tRel), { left: 'sms-cb87-ccip-away' }),
      trim: cbu87Wing.trimmed,
      safe: { left: 'sms-cb87-ccip-safe', x: { 'hud.master-arm': 'none' } },
    },
    slew: [],
    scans: [
      diveRun,
      span('track', ccip.t1, ccip.tRel, t => flown(ccip.frame(t)), { ms: 5000, caption: 'of playback', prompt: 'Hold the dive and let the pipper climb the line onto the column. Replay it or drag through it below.' }),
      awayRun('pull-up', 'cb87', 'ccip', ccip.away),
      cbu87Wing.scan,
    ],
  },
  // CBU-105 pre-planned: the JDAM's PRE run-in with the dispenser's SMS pages (mfd-sms-wcmd.ts) and release cue.
  cbu105: {
    ground: groundOf,
    initial: { left: 'menu-blank', mfd: 'menu-blank', ded: 'cni', x: { ...BOMB_X, 'hud.soi': 'off' }, r: { ...BOMB_HUD, ...wcmdPre.frame(0).r } },
    after: {
      'a-g': { left: 'sms-wc-off', x: { 'hud.master-mode': 'pre' } },
      power: { left: 'sms-wc-align' },
      cntl: { left: 'sms-wc-cntl' }, 'cntl-back': { left: 'sms-wc-pre' },
      'master-arm': flown(wcmdPre.frame(0), { left: 'sms-wc-rdy', x: { 'hud.master-arm': 'arm' } }),
      release: flown(wcmdPre.frame(wcmdPre.tRel), { left: 'sms-wc-away' }),
      trim: cbu105Wing.trimmed,
      safe: { left: 'sms-wc-safe', x: { 'hud.master-arm': 'none' } },
    },
    warm: { step: 'power', secs: 180, ms: 6000, label: 'Aligning…', busy: 'The CBU-105s are aligning: a few minutes in the jet, a few seconds here.', ready: 'Alignment is complete: the status reads RDY. Continue.', after: { left: 'sms-wc-pre' } },
    slew: [],
    scans: [...jdamRuns(wcmdPre, ['steer', 'range', 'away'], 'sms-wc-away'), cbu105Wing.scan],
  },
  // AGM-154A: a cued pair on the site, then a pod-designated single on the depot (mfd-sms-jsow.ts, procedure-jsow.ts).
  jsow: {
    ground: groundOf,
    initial: { left: 'menu-blank', mfd: 'menu-blank', ded: 'cni-4', x: { ...BOMB_X, 'hud.soi': 'off' }, r: { ...BOMB_HUD, ...siteAt(0).r } },
    after: {
      'a-g': { left: 'sms-js-off', x: { 'hud.master-mode': 'pre' } },
      power: { left: 'sms-js-align' },
      pairs: { left: 'sms-js-pairs' }, spacing: { left: 'sms-js-entry' },
      'master-arm': flown(siteAt(0), { left: 'sms-js-rdy', x: { 'hud.master-arm': 'arm' } }),
      hold: flown(siteHeld(JSOW_T.hold)),
      release: flown(siteAway, { left: 'sms-js-pair-away' }),
      stpt5: flown(depotAt(0), { ded: 'cni-5', mfd: 'js-slave' }),
      'single-1': { left: 'sms-js-lat' }, single: { left: 'sms-js-single' },
      'tgp-soi': { mfd: 'js-soi' },
      track: { mfd: 'js-trk', x: { 'hud.slant-range-source': 't' } },
      release2: flown(depotAway, { left: 'sms-js-away' }),
      trim: flown(trimmedFrame),
      orbit: jsPod(orbitAt(ORBIT_SECS), ORBIT_SECS, orbitTtg(ORBIT_SECS)),
      impact: jsPod(impactAt(IMPACT_AFTER), ORBIT_SECS + IMPACT_SECS + IMPACT_AFTER, -IMPACT_AFTER, 'js-hit'),
      safe: { left: 'sms-js-safe', x: { 'hud.master-arm': 'none' } },
    },
    typeOn: { type: 'left' },
    warm: { step: 'power', secs: 180, ms: 6000, label: 'Aligning…', busy: 'The JSOWs are aligning: a few minutes in the jet, a few seconds here.', ready: 'Alignment is complete: the status reads RDY. Continue.', after: { left: 'sms-js-pre' } },
    slew: { step: 'tgp-slew', on: 'js-soi', free: 'js-slew', done: 'js-slew', freeOnMove: true, ...TGP_SLEW_J },
    scans: [
      span('steer', 0, STEER_END, t => flown(siteAt(t)), { ms: 6000, caption: 'of playback', prompt: 'Bank until the flight path marker is on the steering line, then level the wings. Replay it or drag through it below.' }),
      span('range', STEER_END, JSOW_T.hold, t => flown(siteAt(t)), { ms: 7000, caption: 'of playback', prompt: 'Hold the line and watch the range caret come down toward the bracket. Replay it or drag through it below.' }),
      {
        step: 'release', secs: [0, JSOW_T.rel - JSOW_T.hold], ms: 7000, caption: 'to release', prompt: 'Keep holding the release button and the marker on the line. Replay it or drag through it below.', ...HOLD_DATA,
        sample: s => {
          const t = JSOW_T.hold + s, gone = t >= JSOW_T.rel - 0.001;
          return flown(gone ? siteAway : siteHeld(t), { left: gone ? 'sms-js-pair-away' : 'sms-js-rdy' });
        },
      },
      span('steer2', 0, STEER_END, t => flown(depotAt(t)), { ms: 6000, caption: 'of playback', prompt: 'Bank left onto the new line, then level the wings. Replay it or drag through it below.' }),
      span('wing', 0, WING_SECS, t => flown(wingAt(t)), { ms: 6000, caption: 'after the release', prompt: 'Watch the horizon tilt as the right wing sinks. Replay it or drag through it below.' }),
      {
        step: 'orbit', secs: [0, ORBIT_SECS], ms: 6000, caption: 'of playback', prompt: 'Watch the horizon tilt as the jet rolls into the turn. Replay it or drag through it below.',
        sample: s => jsPod(orbitAt(s), s, orbitTtg(s)),
      },
      {
        step: 'impact', secs: [0, IMPACT_SECS + IMPACT_AFTER], ms: 14000, caption: 'of playback', prompt: 'Watch the time run out, then the hit. Replay it or drag through it below.',
        sample: s => jsPod(impactAt(s - IMPACT_SECS), ORBIT_SECS + s, IMPACT_SECS - s),
      },
    ],
  },
} satisfies Record<string, Scenario>);

// The offset pop-up's plan typed in, then checked from the study view; until A-G the HUD is the plain NAV one.
const planStart = (): Pages => { const f = studyFrame(); return { left: 'sms-m82a-ccip', mfd: 'menu-blank', ded: 'cni', x: BOMB_X, r: { ...BOMB_HUD, ...f.r }, artwork: { 'hud.harm-cues': '' } }; };
Object.assign(SCENARIOS, {
  'attack-plan': {
    ground: groundOf,
    initial: planStart(),
    after: {
      'dest-list': { ded: 'list' }, 'dest-key': { ded: 'dest-utm' }, 'dest-seq1': { ded: 'dest-dir' }, 'oa-open': { ded: 'oa1-0' },
      'oa-rng-field': { ded: 'oa1-rng-0' }, 'oa-brg-field': { ded: 'oa1-brg-0' }, 'oa-elev-field': { ded: 'oa1-elev-0' },
      'vrp-list': { ded: 'list' }, 'vrp-open': { ded: 'vrp-0' }, 'vrp-brg-field': { ded: 'vrp-brg-0' }, 'vrp-rng-field': { ded: 'vrp-rng-0' }, 'vrp-title': { ded: 'vrp-title' }, 'vrp-on': { ded: 'vrp-on' },
      'pup-open': { ded: 'pup-0' }, 'pup-brg-field': { ded: 'pup-brg-0' }, 'pup-rng-field': { ded: 'pup-rng-0' }, 'pup-title': { ded: 'pup-title' }, 'pup-on': { ded: 'pup-on' },
      'ded-rtn': { ded: 'cni' },
      'a-g': { x: { 'hud.master-mode': 'ccip' } },
      'sub-mode': ccrpModeAfter('m82a', flown(studyView()), 'vrpcrp'),
    },
    slew: [],
  },
} satisfies Record<string, Scenario>);

// Autopilot modes: each playback is a leg of one flight (autopilot-motion.ts).
/** The X over the steerpoint diamond while the steerpoint is outside the HUD. */
const apCross = (state: ApState, stpt: Steerpoint) => {
  const d = steerpointOnHud(state, stpt);
  if (!d.outside) return '';
  const [x, y] = [HUD_FRAME.bore[0] + d.az * HUD_FRAME.deg, HUD_FRAME.bore[1] - d.el * HUD_FRAME.deg], a = 9;
  return renderHudCue(hudFont, { id: 'fix-on', art: hudPx.line([x - a, y - a], [x + a, y + a]) + hudPx.line([x - a, y + a], [x + a, y - a]), texts: [] });
};
const apPages = (state: ApState, stpt: Steerpoint): Pages => ({ r: autopilotReadings(state, stpt), artwork: { 'hud.harm-cues': apCross(state, stpt) } });
const apLeg = (step: string, leg: ApLeg, stpt: Steerpoint, ms: number): Scan => ({ step, secs: [0, leg.secs], ms, caption: 'of flight', prompt: 'Watch the autopilot fly. Replay it or drag through it below.', sample: t => apPages(leg.at(t), stpt) });
const apByHand = (step: string, leg: ApLeg, prompt: string): Scan => ({ step, secs: [0, leg.secs], ms: leg.secs * 600, caption: 'by hand', prompt, advance: true, hold: { control: 'stick.paddle', to: 'in' }, holdPrompt: 'Press and hold the paddle switch: you fly only while it is held.', sample: t => apPages(leg.at(t), 3) });
Object.assign(SCENARIOS, {
  autopilot: {
    initial: {
      ded: 'cni-2',
      x: { 'hud.screen': 'on', 'hud.ground': 'none', 'hud.master-arm': 'none', 'hud.master-mode': 'nav', 'hud.harm-cues': 'fix-on', 'hud.soi': 'off', 'hud.slant-range-source': 'b', 'ehsi.screen': 'on', 'ehsi.mode': 'nav', 'ehsi.to-from': 'none', 'ehsi.notice': 'none' },
      r: { ...autopilotReadings(AP_START, 2), 'ehsi.heading-set': AP_START.hdg },
    },
    knob: 'ehsi.heading-set',
    after: { 'next-stpt': { ded: 'cni-3', ...apPages(AP.steer2.end, 3) } },
    trips: { disc: { 'misc.pitch': 'off' } },
    slew: [],
    scans: [
      apLeg('turn', AP.heading, 2, 7000), apLeg('to-2', AP.steer2, 2, 7000), apLeg('to-3', AP.steer3, 3, 8000),
      apByHand('bank', AP.bankByHand, 'Keep holding the paddle while you roll into the bank.'), apLeg('banked', AP.holdBank, 3, 5000),
      apByHand('raise', AP.climbByHand, 'Keep holding the paddle while you level the wings and raise the nose.'), apLeg('climbing', AP.climb, 3, 5000),
      apByHand('level', AP.levelByHand, 'Keep holding the paddle while you lower the nose.'),
    ],
  },
} satisfies Record<string, Scenario>);

let lastGround = { key: '', svg: '' };
const cachedGround = (draw: (r: Record<string, number>) => string, r: Record<string, number>) => {
  const key = ['sg.x', 'sg.y', 'sg.h', 'sg.hdg', 'sg.roll', 'sg.pitch', 'sg.ridge', 'sg.since', 'sg.bomb', 'sg.bx', 'sg.by', 'sg.bz', 'sg.rocket', 'sg.lx', 'sg.ly', 'sg.lz', 'sg.tx', 'sg.ty'].map(k => r[k]).join();
  if (lastGround.key !== key) lastGround = { key, svg: draw(r) };
  return lastGround.svg;
};
const NO_SLEW: Slew = { step: '', on: '', free: '', done: '', target: [0, 0], start: [0, 0], reach: 0, speed: 0, box: [0, 0, 0, 0] };

// The pod takes about 30 s to initialize (guide p. 525); compressed here.
const POD_MS = 5000;
const POD_WARM = { step: 'pod-power', secs: 30, ms: POD_MS, busy: 'Pod initializing: about 30 seconds in the jet, a few seconds here.', ready: 'The 30 seconds are up: the pod has initialized. Continue.', label: 'Initializing…' };

export function startHtsModel(root: HTMLElement, cfg: Config) {
  const all = <T extends Element>(sel: string) => [...root.querySelectorAll<T>(sel)];
  const one = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const stepEls = all<HTMLElement>('[data-step]');
  const previous = one<HTMLButtonElement>('[data-prev]');
  const confirm = one<HTMLButtonElement>('[data-confirm]');
  const restart = one<HTMLButtonElement>('[data-restart]');
  const progress = one<HTMLElement>('[data-progress]');
  const feedback = one<HTMLElement>('[data-feedback]');
  const visual = one<HTMLElement>('[data-visual]');
  const complete = one<HTMLElement>('[data-complete]');
  const panels = all<HTMLElement>('[data-proc-panel]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const sc = SCENARIOS[cfg.model] ?? SCENARIOS.hts;
  const scanList = ([] as Scan[]).concat(sc.scans ?? []);
  const scanOf = () => scanList.find(x => x.step === stepId());
  const held: Held = (control, to) => pos[control] === to;
  // A scenario with nothing to slew gets a slew no step or page matches.
  const slews = ([] as Slew[]).concat(sc.slew);
  if (!slews.length) slews.push(NO_SLEW);
  const warms = ([] as Warm[]).concat(sc.warm ?? POD_WARM);
  const initialState = (): State => ({ lit: [], pod: -1, wk: 0, mfd: 'off', left: 'off', ded: 'off', ...sc.initial, x: { ...sc.initial.x }, r: { ...sc.initial.r }, cur: [...slews[0].start], helmet: sc.helmet && { ...sc.helmet.start } } as State);
  const copy = (s: State): State => ({ ...s, cur: [...s.cur], x: { ...s.x }, r: { ...s.r }, helmet: s.helmet && { ...s.helmet } });
  /** Apply a step's page changes; `x` adds to the other panels' pages rather than replacing them. */
  /** The dial's position as it was left (`{dial}` in later pages). */
  const dials = ([] as Dial[]).concat(sc.dial ?? []);
  const dialNow = () => dials.find(d => d.step === stepId());
  const dialAt = () => (dials[0] && pos[dials[0].control]) || 'center';
  const fill = (v: string) => v.replace('{dial}', dialAt());
  const apply = (p: Pages) => { const { x, r, helmet, ...rest } = p; if (helmet && st.helmet) st.helmet = { ...st.helmet, ...helmet }; for (const k of ['mfd', 'left', 'ded'] as const) if (rest[k]) rest[k] = fill(rest[k]!); Object.assign(st, rest); if (x) st.x = { ...st.x, ...x }; if (r) st.r = { ...st.r, ...r }; };
  try { sessionStorage.removeItem(`oversweep:cockpit:${cfg.aircraft}`); } catch { /* storage unavailable */ }
  let pos: Record<string, string> = { ...cfg.initial };
  let st = initialState();
  let step = 0;
  let finished = false;
  let made = new Set<string>();
  /** A long press under way (held, not yet 0.5 s). */
  let longPress: { control: string; timer: ReturnType<typeof setTimeout> } | null = null;
  /** Presses made so far of a repeated move (`times`). */
  let presses: Record<string, number> = {};
  let typed = 0;
  let scanning = false;
  let armed = false;
  const history: { pos: Record<string, string>; st: State }[] = [];
  const timers: ReturnType<typeof setTimeout>[] = [];

  const later = (ms: number, fn: () => void) => { timers.push(setTimeout(fn, reduced.matches ? Math.min(ms, 50) : ms)); };
  const setPositions = (p: Record<string, string>) => dispatchEvent(new CustomEvent('cockpit:set', { detail: { positions: p } }));
  const say = (t: string, retry = false) => { feedback.textContent = t; feedback.classList.toggle('retry', retry); };
  const name = (control: string) => cfg.names[control] ?? control;
  const label = (control: string, to: string) => cfg.labels[`${control}.${to}`] ?? `${name(control)} to ${to}`;
  const instruction = (w: StepDo) => (w.early ? `press and hold ${name(w.control)}` : w.on === 'release' ? `release the ${name(w.control)}` : w.to === 'in' ? `press ${name(w.control)}` : `set the ${label(w.control, w.to)}`);
  const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
  const mk = (w: StepDo) => `${w.control}=${w.to}${w.on === 'release' ? ':release' : ''}`;
  const moves = (s: Step) => [...(s.do ? [s.do] : []), ...(s.also ?? [])];
  const pending = (s: Step) => moves(s).filter(w => !made.has(mk(w)));
  const stepId = () => cfg.steps[step]?.id ?? '';

  /** Slewing: the cursor (or a sensor's picture) moves by hand until it is on the target. The slew in play is this step's, else the last one before it. */
  const stepOf = (id: string) => cfg.steps.findIndex(x => x.id === id);
  const sl = () => slews.find(x => x.step === stepId()) ?? [...slews].reverse().find(x => stepOf(x.step) < step) ?? slews[0];
  const slewLeft = () => sl().display === 'left';
  const dialing = () => !!dialNow() && !finished;
  const slewPage = (s: Slew) => (s.panel ? st.x[s.panel] : s.display === 'left' ? st.left : st.mfd);
  const slewing = () => stepId() === sl().step && !finished && (sl().hud ? st.x['hud.harm-cues'] !== sl().done : slewPage(sl()) === sl().on);
  const onMfd = (s: Slew) => !s.hud && !s.panel;
  const moved = () => sl().noun ?? (!sl().cursor && (sl().display === 'left' || sl().on.startsWith('tgp')) ? 'crosshairs' : 'cursor');
  const lookNow = () => sc.helmet?.looks.find(l => l.step === stepId());
  let looked = false, blind = false;
  const looking = () => !!lookNow() && !looked && !finished;
  let helmetView: HelmetView | undefined;
  let blinkOff = false;
  const blinking = setInterval(() => {
    if (!st.blink || reduced.matches) { blinkOff = false; return; }
    blinkOff = !blinkOff;
    indicate();
  }, 500);
  addEventListener('pagehide', () => clearInterval(blinking));
  function indicate() {
    // `freeOnMove`: the `on` page stays until the cursor first leaves its start (e.g. the TGP's CZ appears only once slewed).
    const s = sl(), free = s.freeOnMove && st.cur[0] === s.start[0] && st.cur[1] === s.start[1] ? s.on : s.free;
    const frame = st.scene;
    const right = slewing() && onMfd(s) && !slewLeft() ? free : st.mfd;
    const left = frame ? `fcr-aim-${frame.id}` : slewing() && onMfd(s) && slewLeft() ? free : st.left;
    const other = s.panel ? (slewing() ? free : st.x[s.panel]) : undefined;
    // The hand-slewed position goes only to a page of that slew; other pages carry their own.
    const shown = s.panel ? other : slewLeft() ? left : right;
    const cursors = shown && [s.on, s.free, s.done].includes(shown) ? { [s.panel ?? `${slewLeft() ? 'left' : 'right'}-mfd.display`]: st.cur } : {};
    const off = blinkOff ? st.blink : undefined;
    const pages: Record<string, string> = { 'right-mfd.display': right, 'left-mfd.display': left, 'ded.display': off?.ded ?? st.ded, ...st.x, ...off?.x, ...(s.panel && other ? { [s.panel]: other } : {}) };
    const readings = { ...st.r };
    const artwork = { ...st.artwork };
    if (sc.ground) artwork['hud.ground'] = cachedGround(sc.ground, readings);
    // The HUD mark cue while it is slewed: caged on the marker until it first moves, then drawn where the cursor has taken it.
    if (slewing() && s.hud) {
      const moving = st.cur[0] !== s.start[0] || st.cur[1] !== s.start[1];
      pages['hud.harm-cues'] = moving ? s.free : s.on;
      if (moving) artwork['hud.harm-cues'] = renderHudCue(hudFont, s.cue?.(st.cur) ?? markCue(s.free, st.cur));
      if (moving) Object.assign(readings, s.readings?.(st.cur));
    }
    if (slewing() && s.page && shown === s.free) artwork[`${slewLeft() ? 'left' : 'right'}-mfd.display`] = renderMfdPage(mfdDisplay, 'display', s.page(st.cur));
    if (frame) {
      const cue = aimCue(frame);
      const { heading, bank, pitch, range } = frame.aircraft;
      pages['hud.harm-cues'] = cue.id;
      readings['hud.heading'] = ((heading % 360) + 360) % 360 || 360;
      readings['hud.roll'] = bank;
      Object.assign(readings, levelHud(pitch));
      readings['hud.slant-range'] = range;
      artwork['hud.harm-cues'] = renderHudCue(hudFont, cue);
      artwork['left-mfd.display'] = renderMfdPage(mfdDisplay, 'display', aimFcr(frame));
    }
    dispatchEvent(new CustomEvent('cockpit:indicate', { detail: { pages, readings, cursors, artwork, lit: st.lit } }));
    if (st.helmet) helmetView?.set(st.helmet);
    if (st.jet) root.querySelector('[data-pattern-jet]')?.setAttribute('transform', `translate(${st.jet[0].toFixed(0)} ${st.jet[1].toFixed(0)}) rotate(${st.jet[2].toFixed(1)})`);
  }
  const keyText = (k: string) => name(k).replace(/ (key|button)$/, '').replace(/ \/.*$/, '');

  /*
   * The RDR CURSOR switch is force-sensing: the cursor moves while it is held, faster the harder it is pushed.
   * `defl` is its deflection (x right/forward, y up, -1..1) from the on-screen joystick (`cockpit:analog`) or, from
   * the keyboard, full deflection on each arm held.
   */
  const defl = { x: 0, y: 0 };
  let raf = 0, last = 0;
  /** Distance from the target, or from the segment target → `along` when the slew accepts a line of targets. */
  function offTarget([x, y]: [number, number]) {
    const [ax, ay] = sl().target, [bx, by] = sl().along ?? sl().target;
    const l2 = (bx - ax) ** 2 + (by - ay) ** 2, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2)) : 0;
    return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
  }
  const stopSlew = () => { cancelAnimationFrame(raf); raf = 0; defl.x = defl.y = 0; };
  function slew(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!slewing() || (!defl.x && !defl.y)) { raf = 0; return; }
    const speed = (d: number) => Math.sign(d) * Math.abs(d) ** 1.5 * sl().speed;
    if (moveTo([st.cur[0] + speed(defl.x) * dt, st.cur[1] - speed(defl.y) * dt])) return;
    raf = requestAnimationFrame(slew);
  }
  /** Put the slewed thing at `to` (kept in the slew's box); true once that lands it on the target, which ends the slew. */
  function moveTo([x, y]: [number, number]) {
    const [x0, y0, x1, y1] = sl().box;
    st.cur = [Math.min(x1, Math.max(x0, x)), Math.min(y1, Math.max(y0, y))];
    if (offTarget(st.cur) >= sl().reach) { indicate(); return false; }
    st.cur = [...sl().target];
    const drawn = sl().cue?.(st.cur);
    st.r = { ...st.r, ...sl().readings?.(st.cur) };
    if (drawn) st.artwork = { ...st.artwork, 'hud.harm-cues': renderHudCue(hudFont, { ...drawn, id: sl().done }) };
    if (sl().hud) st.x = { ...st.x, 'hud.harm-cues': sl().done };
    else if (sl().panel) st.x = { ...st.x, [sl().panel!]: sl().done };
    else if (slewLeft()) st.left = sl().done; else st.mfd = sl().done;
    apply(sl().then ?? {});
    stopSlew();
    indicate();
    done(`The ${moved()} ${moved() === 'crosshairs' ? 'are' : 'is'} on the ${sl().what ?? 'radar'}.`);
    return true;
  }
  const push = (x: number, y: number) => {
    defl.x = x; defl.y = y;
    if (!raf && slewing() && !sl().drag && (x || y)) { last = performance.now(); raf = requestAnimationFrame(slew); }
  };
  /*
   * A `drag` slew stands for moving the head: it follows the pointer on its display, in the display's own units (its
   * group's screen transform), and the arrow keys on it, and the RDR CURSOR switch does not move it.
   */
  const dragBox = () => { const s = sl(); return s.drag && s.panel ? root.querySelector<HTMLElement>(`[data-proc-panel="${s.panel.split('.')[0]}"]`) : null; };
  const displayPoint = (box: HTMLElement, e: PointerEvent) => {
    const m = box.querySelector<SVGGraphicsElement>('[data-art="mfd-display"]')?.getScreenCTM()?.inverse();
    return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m) : null;
  };
  let dragFrom: DOMPoint | null = null;
  root.addEventListener('pointerdown', e => {
    const box = dragBox();
    if (!box || !slewing() || !box.contains(e.target as Node)) return;
    dragFrom = displayPoint(box, e);
    if (!dragFrom) return;
    e.preventDefault(); e.stopPropagation();
    box.focus({ preventScroll: true });
    box.setPointerCapture(e.pointerId);
  }, { capture: true });
  root.addEventListener('pointermove', e => {
    const box = dragBox();
    if (!dragFrom || !box || !slewing()) return;
    const p = displayPoint(box, e);
    if (!p) return;
    const dx = p.x - dragFrom.x, dy = p.y - dragFrom.y;
    dragFrom = p;
    if (moveTo([st.cur[0] + dx, st.cur[1] + dy])) dragFrom = null;
  });
  const endDrag = () => { dragFrom = null; };
  root.addEventListener('pointerup', endDrag);
  root.addEventListener('pointercancel', endDrag);
  const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  root.addEventListener('keydown', e => {
    const box = dragBox(), k = ARROWS[e.key];
    if (!box || !k || !slewing() || !box.contains(e.target as Node)) return;
    e.preventDefault();
    const step = Math.max(sl().reach, 0.5);
    moveTo([st.cur[0] + k[0] * step, st.cur[1] + k[1] * step]);
  });
  addEventListener('cockpit:analog', e => {
    const d = (e as CustomEvent<{ aircraft: string; panel: string; pad: string; x: number; y: number }>).detail;
    if (d.aircraft === cfg.aircraft && d.panel === 'throttle' && d.pad === 'cursor') push(d.x, d.y);
  });

  function render() {
    const s = cfg.steps[step];
    stepEls.forEach((el, i) => { el.hidden = finished || i !== step; });
    complete.hidden = !finished;
    visual.hidden = finished;
    root.classList.toggle('procedure-finished', finished);
    progress.hidden = finished;
    progress.textContent = `Step ${step + 1} of ${cfg.steps.length}`;
    previous.disabled = step === 0 && !finished;
    one<HTMLElement>('[data-controls]').hidden = false;
    // The button names what the reader checks; it shows once the step's moves are made.
    confirm.hidden = finished || !s.confirm || moves(s).length > 0 || !!s.type || slewing() || looking() || scanning || (dialing() && !dialNow()!.ok.includes(dialAt()));
    restart.hidden = !finished;
    confirm.textContent = s.confirm ?? 'Confirm';
    confirm.disabled = false;
    const shown = new Set(s.panels);
    for (const p of panels) {
      p.hidden = !shown.has(p.dataset.procPanel!);
      p.classList.toggle('acting', p.dataset.procPanel === s.panels[0]);
      p.style.order = String(s.panels.indexOf(p.dataset.procPanel!));
    }
    showStep(root, panels, s.panels, cfg.slots?.[step], finished);
    if (finished) say('');
    else if (moves(s).length === 1) say(`${cap(instruction(moves(s)[0]))}.`);
    else if (moves(s).length) say(`Make these moves, in any order: ${moves(s).map(instruction).join('; ')}.`);
    else if (s.type) say(`Press ${keyText(s.type.keys[0])} (key 1 of ${s.type.keys.length}).`);
    else if (s.turn) say(`Turn the ${name(s.turn.control)} to ${s.turn.to}°.`);
    else if (looking()) say('Turn your head: drag the helmet view, or click it and use the arrow keys.');
    else if (slewing()) say(sl().prompt ?? `Steer the ${moved()} onto the ${sl().what ?? 'radar'}: press and drag on the RDR CURSOR switch.`);
    else if (dialing()) say(dialNow()!.ok.includes(dialAt()) ? `${dialNow()!.done} Check the indications, then continue.` : dialNow()!.prompt);
    else if (scanning) say(scanOf()?.prompt ?? 'Watch the HAD: each scan refines the position. Replay it or drag through it below.');
    else say('Check the indications, then confirm.');
    // A drag slew's display takes the pointer and the arrow keys, so a touch drags it rather than scrolling the page.
    const box = slewing() ? dragBox() : null;
    for (const p of panels) {
      if (p === box) { p.style.touchAction = 'none'; p.tabIndex = 0; p.dataset.dragSlew = ''; }
      else if (p.dataset.dragSlew !== undefined) { p.style.touchAction = ''; p.removeAttribute('tabindex'); delete p.dataset.dragSlew; }
    }
    showPad();
    indicate();
  }
  /** Open the switch card a step's next move needs, with the wanted position marked. */
  function showPad() {
    const s = cfg.steps[step], w = finished ? undefined : pending(s)[0];
    const key = !finished && s.type && typed < s.type.keys.length ? s.type.keys[typed] : undefined;
    dispatchEvent(new CustomEvent('cockpit:pad', { detail: key ? { control: key, to: 'in' } : { control: w?.control, to: w?.to } }));
  }

  /**
   * Every move is made. A step whose result is just the page it opened (no `confirm`) moves on by itself;
   * the others show the result and wait for the reader to confirm it.
   */
  function done(text = 'Done.') {
    if (!cfg.steps[step].confirm) {
      say(text);
      const at = step, next = cfg.steps[step + 1]?.do, held = cfg.steps[step].do;
      if (held?.early) { go(step + 1); return; }
      // A press whose next step is letting go of the same switch moves on at once, so the release is not missed.
      if (next?.on === 'release' && held && next.control === held.control && next.to === held.to) { go(step + 1); return; }
      later(matchMedia('(max-width: 48rem)').matches ? 1400 : 800, () => { if (step === at && !finished) go(step + 1); });
      return;
    }
    confirm.textContent = cfg.steps[step].confirm!;
    confirm.disabled = false;
    confirm.hidden = false;
    say(`${text} Check the indications, then continue.`);
  }
  function go(to: number) {
    // A replay or scrub is a preview. Carry the completed scene forward.
    const scan = scanOf();
    if (scan?.motion && !player.hidden) st.scene = scan.motion.keyframes[scan.motion.keyframes.length - 1].frame;
    if (scan?.sample && !player.hidden) apply(scan.sample(scan.secs[scan.secs.length - 1], held));
    if (scan?.pages && !player.hidden) seek(scan.secs[scan.secs.length - 1]);
    timers.splice(0).forEach(clearTimeout);
    stopSlew(); stopPlayer();
    if (to >= cfg.steps.length) { finished = true; render(); complete.focus(); return; }
    history[to] = { pos: { ...pos }, st: copy(st) };
    step = to; made = new Set(); presses = {}; typed = 0; looked = false;
    enterStep();
    render();
    checkLook();
    if (st.pod > 0) warmUp();
    if (scanOf()) playScans();
  }

  function enterStep() {
    const e = sc.enter?.[stepId()];
    if (e) { apply(e); indicate(); }
    const moved = sc.moves?.[stepId()];
    if (moved) { Object.assign(pos, moved); setPositions(moved); }
    // A slew starts from its own place.
    const s = slews.find(x => x.step === stepId());
    if (s) st.cur = [...s.start];
  }

  /* ---------------------------------------------------------------- player */
  const player = one<HTMLElement>('[data-player]');
  const playBtn = one<HTMLButtonElement>('[data-play]');
  const scrub = one<HTMLInputElement>('[data-scrub]');
  const clock = one<HTMLElement>('[data-clock]');
  let t = 0, frame = 0, lastFrame = 0;
  // Spoken time: refreshed on each seek but only put on the bar when not playing, so it is not re-announced every frame.
  let said = '';
  let sceneStart: SceneFrame | undefined;
  const mmss = (v: number) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
  function seek(v: number, draw = true) {
    const scan = scanOf()!;
    const { secs, caption } = scan, end = secs[secs.length - 1];
    t = Math.max(+scrub.min, Math.min(end, v));
    if (draw && scan.motion) {
      st.scene = sampleScene(scan.motion, t, sceneStart);
      indicate();
    } else if (draw && scan.sample) {
      apply(scan.sample(t, held));
      indicate();
    } else if (draw && scan.pages) {
      let k = 0;
      secs.forEach((x, i) => { if (x <= t) k = i; });
      const page = scan.pages[k], display = scan.display === 'left' ? 'left' : 'mfd';
      if (typeof page !== 'string') { apply(page); indicate(); }
      else if (st[display] !== page) { st[display] = page; indicate(); }
    }
    scrub.value = String(t);
    clock.textContent = `${mmss(t)} / ${mmss(end)} ${caption}`;
    said = `${mmss(t)} ${caption}`;
    if (playBtn.dataset.state !== 'pause') scrub.setAttribute('aria-valuetext', said);
  }
  const redrawFrame = () => seek(t);
  const holdOf = () => (scanning ? scanOf()?.hold : undefined);
  const holding = () => { const h = holdOf(); return !h || pos[h.control] === h.to; };
  const syncPlayer = () => { playBtn.disabled = scrub.disabled = !!holdOf() || armed; };
  function setPlaying(on: boolean) {
    cancelAnimationFrame(frame);
    playBtn.dataset.state = on ? 'pause' : t >= +scrub.max ? 'replay' : 'play';
    playBtn.setAttribute('aria-label', on ? 'Pause' : t >= +scrub.max ? 'Replay' : 'Play');
    if (!on) scrub.setAttribute('aria-valuetext', said);
    if (!on) return;
    const { secs, ms, motion, sample } = scanOf()!;
    const duration = motion || sample ? ms : (secs.length - 1) * ms;
    const rate = (+scrub.max - +scrub.min) / duration;
    lastFrame = performance.now();
    const tick = (now: number) => {
      if (!holding()) { setPlaying(false); redrawFrame(); say(scanOf()!.holdPrompt!, true); return; }
      seek(t + (now - lastFrame) * rate); lastFrame = now;
      if (t >= +scrub.max) {
        setPlaying(false);
        // The step's button comes once the reader has seen the whole run.
        if (scanning) scanDone();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  function stopPlayer() { cancelAnimationFrame(frame); player.hidden = true; armed = false; }
  /**
   * The playback has been seen to its end: offer the step's button, or, for an `advance` scan, move on. A trigger already let
   * go during the playback counts as the next step's release.
   */
  function scanDone() {
    scanning = false;
    syncPlayer();
    if (scanOf()?.fire) { done('Done.'); return; }
    render();
    const next = cfg.steps[step + 1]?.do;
    if (!scanOf()?.advance || cfg.steps[step].confirm) return;
    say('Done.');
    const at = step;
    later(600, () => {
      if (step !== at || finished) return;
      go(step + 1);
      if (next?.on === 'release' && pos[next.control] !== next.to) acted(next);
    });
  }
  /** The HTS scans: the picture refines one page per moment; the step's button is offered once it has played through. */
  function playScans() {
    const { secs, motion, sample } = scanOf()!;
    const continuous = motion || sample;
    sceneStart = st.scene;
    scrub.min = String(continuous ? secs[0] : 0);
    scrub.max = String(secs[secs.length - 1]);
    scrub.step = continuous ? '0.01' : '1';
    player.hidden = false;
    if (scanOf()!.fire) { scanning = false; armed = true; render(); syncPlayer(); seek(+scrub.min, false); setPlaying(false); return; }
    scanning = true; render(); syncPlayer();
    seek(+scrub.min);
    if (!holding()) { setPlaying(false); say(scanOf()!.holdPrompt!, true); return; }
    if (reduced.matches && !holdOf()) { seek(+scrub.max); setPlaying(false); scanDone(); return; }
    setPlaying(true);
  }
  playBtn.addEventListener('click', () => {
    if (player.hidden || holdOf()) return;
    if (playBtn.dataset.state === 'pause') { setPlaying(false); return; }
    if (t >= +scrub.max) seek(+scrub.min);
    setPlaying(true);
  });
  scrubKeys(scrub);
  scrub.addEventListener('input', () => {
    if (player.hidden || holdOf()) return;
    cancelAnimationFrame(frame); seek(+scrub.value); setPlaying(false);
    if (scanning && t >= +scrub.max) scanDone();
  });

  /** The pod's warm-up: the step that powers it counts the wait down on its button, then lets the reader on. */
  function warmUp() {
    const warm = warms[st.wk];
    const wait = stepId() === warm.step;
    if (wait) { confirm.hidden = false; confirm.disabled = true; say(warm.busy); }
    const tick = () => {
      // Shown in the jet's seconds, counted down in the compressed time.
      const left = Math.ceil((st.pod / warm.ms) * warm.secs);
      if (wait) confirm.textContent = `${warm.label} ${warm.secs >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : `${left} s`}`;
      if (st.pod <= 0) {
        if (warm.after) { apply(warm.after); indicate(); }
        if (wait) { confirm.disabled = false; confirm.textContent = cfg.steps[step].confirm ?? 'Continue'; say(warm.ready); }
        return;
      }
      const step5 = warm.ms / 6;
      later(Math.min(step5, st.pod), () => { st.pod = Math.max(0, st.pod - step5); tick(); });
    };
    tick();
  }

  function acted(w: StepDo) {
    made.add(mk(w));
    const id = stepId();
    const left = pending(cfg.steps[step]);
    if (left.length) { say(`Done. Still to do: ${left.map(instruction).join('; ')}.`); showPad(); indicate(); return; }
    if (armed) {
      armed = false; scanning = true; indicate(); render(); syncPlayer();
      seek(+scrub.min); say(scanOf()!.prompt ?? '');
      if (reduced.matches) { seek(+scrub.max); setPlaying(false); scanDone(); return; }
      setPlaying(true);
      return;
    }
    apply(sc.after[id] ?? {});
    const tripped = sc.trips?.[id];
    if (tripped) { Object.assign(pos, tripped); setPositions(tripped); }
    indicate();
    const wi = warms.findIndex(w => w.step === id);
    if (wi >= 0) { st.wk = wi; st.pod = warms[wi].ms; warmUp(); return; }
    done();
  }

  addEventListener('cockpit:change', e => {
    const d = (e as CustomEvent<{ aircraft: string; panel: string; control: string; position: string; phase: 'press' | 'release' }>).detail;
    if (d.aircraft !== cfg.aircraft || finished) return;
    const key = `${d.panel}.${d.control}`;
    // The dial step's knob: every position shows its page; the step is done while it is in the wanted band.
    if (dialing() && key === dialNow()!.control) {
      if (d.phase === 'release') return;
      pos[key] = d.position;
      const page = dialNow()!.page.replace('{pos}', d.position);
      if (dialNow()!.display === 'left') st.left = page; else st.mfd = page;
      indicate();
      const ok = dialNow()!.ok.includes(d.position), near = !ok && dialNow()!.seen.includes(d.position);
      confirm.hidden = !ok;
      if (ok) { confirm.textContent = cfg.steps[step].confirm ?? 'Confirm'; confirm.disabled = false; }
      say(ok ? `${dialNow()!.done} Check the indications, then continue.` : near ? dialNow()!.near : dialNow()!.prompt, near);
      return;
    }
    // The cursor switch while slewing: each arm held is full deflection that way (the joystick refines it).
    if (slewing() && !sl().drag && (key === 'throttle.cursor-ud' || key === 'throttle.cursor-lr')) {
      const on = d.phase === 'press' ? 1 : 0;
      if (key === 'throttle.cursor-ud') push(defl.x, on * (d.position === 'up' ? 1 : d.position === 'down' ? -1 : 0));
      else push(on * (d.position === 'fwd' ? 1 : d.position === 'aft' ? -1 : 0), defl.y);
      return;
    }
    const s = cfg.steps[step], t = s.type;
    if (s.turn?.control === key && sc.knob) {
      if (d.phase === 'release' || st.r?.[sc.knob] === s.turn.to) return;
      const order = cfg.orders[key], n = order.length;
      const clicks = ((order.indexOf(d.position) - order.indexOf(pos[key]) + n + n / 2) % n) - n / 2;
      pos[key] = d.position;
      const value = ((st.r![sc.knob] + clicks * s.turn.per) % 360 + 360) % 360;
      st.r = { ...st.r, [sc.knob]: value };
      indicate();
      const shown = `${String(value).padStart(3, '0')}°`;
      if (value === s.turn.to) done(`Set to ${shown}.`);
      else say(`${shown}. Keep turning to ${s.turn.to}°.`);
      return;
    }
    // Keys typed in order: each right key advances the DED page; the last one (ENTR) finishes the step.
    if (t && typed < t.keys.length && d.phase === 'press' && d.position === 'in' && t.keys[typed] === key) {
      st[sc.typeOn?.[stepId()] ?? 'ded'] = t.pages[typed++];
      indicate();
      if (typed === t.keys.length) { done('Accepted.'); return; }
      say(`Press ${keyText(t.keys[typed])} (key ${typed + 1} of ${t.keys.length}).`); showPad();
      return;
    }
    if (t && d.phase === 'release') { indicate(); return; }
    const before = pos[key];
    pos[key] = d.position;
    // A control let go during a playback (the trigger held through the impact): redraw the frame for the new state.
    const gate = holdOf();
    if (gate && key === gate.control) {
      if (d.phase === 'release') { setPlaying(false); redrawFrame(); say(scanOf()!.holdPrompt!, true); return; }
      if (d.position === gate.to) { redrawFrame(); say(scanOf()!.prompt ?? ''); setPlaying(true); return; }
    }
    if (scanning && scanOf()?.sample && d.phase === 'release') { redrawFrame(); return; }
    // Let go before a long press counted: in the jet that was a short press, which does something else.
    if (longPress && d.phase === 'release' && key === longPress.control) {
      clearTimeout(longPress.timer); longPress = null;
      say(pending(s).find(w => w.control === key)?.early ?? 'That was a short press. Press it again and hold it for more than half a second, then let go.', true);
      indicate();
      return;
    }
    // A release reports the position the switch springs back to; a release step means letting go from `to`.
    const want = pending(s).find(w => w.control === key && (w.on ?? 'press') === d.phase && (d.phase === 'release' ? before === w.to : w.to === d.position));
    if (want) {
      const need = want.times ?? 1;
      if (need > 1) {
        const n = (presses[mk(want)] = (presses[mk(want)] ?? 0) + 1);
        if (n < need) {
          apply(sc.after[`${stepId()}-${n}`] ?? {});
          indicate();
          say(`Pressed ${n} of ${need}: ${instruction(want)} again.`);
          return;
        }
      }
      // A press that needs holding (`hold`), whose next step lets go of the same switch: it counts once held.
      const next = cfg.steps[step + 1]?.do;
      if (d.phase === 'press' && want.hold && (want.early || (next?.on === 'release' && next.control === want.control && next.to === want.to))) {
        const at = step;
        longPress = { control: key, timer: setTimeout(() => { longPress = null; if (step === at && !finished && pos[key] === want.to) acted(want); }, want.hold) };
        if (want.early) say('Keep holding.');
        indicate();
        return;
      }
      acted(want);
      return;
    }
    // Springing back from a momentary press, or a press that completes nothing.
    if (d.phase === 'release') { indicate(); return; }
    const passing = pending(s).find(w => w.control === key && w.through?.includes(d.position));
    if (passing) { indicate(); say(`Keep going: ${instruction(passing)}.`); return; }
    // Pressed again on a step done by letting go (the earlier press was a short click): hold it, then let go.
    const hold = pending(s).find(w => w.on === 'release' && w.control === key && w.to === d.position);
    if (hold) { indicate(); say(`Now ${instruction(hold)}.`); return; }
    // A control that is not part of this step: put it back.
    pos[key] = before;
    setPositions({ [key]: before });
    const next = pending(s)[0];
    say(t && typed < t.keys.length ? `Try again: press ${keyText(t.keys[typed])} (key ${typed + 1} of ${t.keys.length}).` : next ? `Try again: ${instruction(next)}.` : 'Not needed for this step.', true);
    indicate();
  });

  confirm.addEventListener('click', () => {
    if (confirm.disabled || confirm.hidden) return;
    go(step + 1);
    stepEls[step]?.querySelector('h2')?.focus({ preventScroll: true });
  });
  previous.addEventListener('click', () => {
    timers.splice(0).forEach(clearTimeout);
    stopSlew(); stopPlayer();
    const to = finished ? cfg.steps.length - 1 : Math.max(0, step - 1);
    finished = false;
    const h = history[to];
    if (h) { pos = { ...h.pos }; st = copy(h.st); setPositions(pos); }
    step = to; made = new Set(); presses = {}; typed = 0; scanning = false; looked = false;
    enterStep();
    render();
    checkLook();
    if (scanOf()) playScans();
  });
  restart.addEventListener('click', () => {
    timers.splice(0).forEach(clearTimeout);
    stopSlew(); stopPlayer(); scanning = false;
    pos = { ...cfg.initial }; st = initialState(); history.length = 0; finished = false;
    setPositions(pos);
    go(0);
    stepEls[0]?.querySelector('h2')?.focus();
  });

  const helmetEl = root.querySelector<HTMLElement>('[data-proc-panel="helmet"]');
  /** Complete a look step once the head is on its mark, however it got there. */
  function checkLook() {
    const l = lookNow();
    if (!l || !st.helmet || !looking() || (!blind && between(st.helmet.head, l.at) > l.reach)) return;
    looked = true;
    st.helmet = { ...st.helmet, head: l.at };
    apply(l.then ?? {});
    indicate();
    done(l.done);
  }
  if (sc.helmet && helmetEl) helmetView = startHelmetView(helmetEl, sc.helmet.scene, head => {
    if (!st.helmet) return;
    st.helmet = { ...st.helmet, head };
    checkLook();
  }, () => { blind = true; checkLook(); });

  setPositions(pos);
  go(0);
}
