/**
 * The F-16C landing procedure on Batumi's runway 31, sampled by time for the HUD, the AoA indexer and the ground
 * picture: the last of the final approach, the flare, touchdown, aerodynamic braking, wheel braking and the turn off.
 *
 * Fixed by the guide (pp. 152-153): rolled out about 1 NM out and 300 ft up, flight path marker and 2.5° line on the
 * threshold at 11-13° AoA; the marker moved 300-500 ft down the runway crossing the overrun; touchdown at 13° AoA or
 * less; nose held up (13° at most) to about 100 knots; nosewheel steering below 30 knots.
 *
 * An illustration, not the sim's numbers (the guide gives none): 145 KCAS on final at 12° AoA, touchdown near 139,
 * the decelerations, the time the nose takes to come down, a taxi at 25 knots and 15 round the corner.
 */
export const LANDING = { field: 33, eye: 8.5, heading: 304, aoa: 12, speed: 145, glide: 2.5, start: -6871, overrun: -210, lower: 100, nws: 30 } as const;

const KT = 1.6878, RAD = Math.PI / 180;
const smooth = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };

/**
 * The turn off onto the taxiway near the far end, from the airfield's map data (`airfield-plans/batumi.json`):
 * [feet along runway 31 from its threshold, feet right of the centreline].
 */
export const EXIT: [number, number][] = [[7688, 0], [7759, -1], [7812, -29], [7894, -91], [7927, -133]];
const LEGS = EXIT.slice(1).map((b, i) => { const a = EXIT[i]; return { a, du: b[0] - a[0], dv: b[1] - a[1], len: Math.hypot(b[0] - a[0], b[1] - a[1]) }; });
function onExit(s: number): [number, number] {
  let left = s;
  for (const [i, l] of LEGS.entries()) {
    if (left <= l.len || i === LEGS.length - 1) return [l.a[0] + (l.du * left) / l.len, l.a[1] + (l.dv * left) / l.len];
    left -= l.len;
  }
  return EXIT[0];
}
const EXIT_LENGTH = 270;

export interface Frame {
  t: number;
  /** Feet along runway 31 from its threshold (negative short of it). */
  u: number;
  /** Feet right of the centreline. */
  v: number;
  /** Degrees right of the runway heading. */
  turn: number;
  /** KCAS. */
  kt: number;
  pitch: number;
  /** Climb angle of the flight path (°), negative descending. */
  gamma: number;
  aoa: number;
  /** Feet the main wheels are above the runway. */
  agl: number;
}

const DT = 0.02;
const frames: Frame[] = [];
/** Seconds from the start of the playback at which each moment comes. */
export const T = { flare: 0, touch: 0, lower: 0, noseDown: 0, speedbrake: 0, nws: 0, corner: 0, end: 0 };
(() => {
  let u: number = LANDING.start, kt: number = LANDING.speed, agl = -LANDING.start * Math.tan(LANDING.glide * RAD);
  let s = 0, down = false;
  for (let i = 0; i < 20000; i++) {
    const t = i * DT;
    if (!T.flare && u >= LANDING.overrun) T.flare = t;
    const flaring = T.flare ? t - T.flare : 0;
    let gamma = -LANDING.glide, aoa: number = LANDING.aoa, pitch = gamma + aoa;
    if (T.flare && !down) {
      gamma = -0.6 - (LANDING.glide - 0.6) * Math.exp(-flaring / 0.65);
      aoa = LANDING.aoa + 0.5 * smooth(flaring / 1.5);
      pitch = gamma + aoa;
      if (agl <= 0) { down = true; T.touch = t; }
    }
    let decel = T.flare ? 2.5 : 0;
    if (down) {
      agl = 0; gamma = 0;
      if (!T.lower && kt <= LANDING.lower) T.lower = t;
      if (T.lower && !T.noseDown && t >= T.lower + 3) { T.noseDown = t; T.speedbrake = t + 3; }
      if (!T.nws && kt <= LANDING.nws) T.nws = t;
      pitch = 11.9 + 0.6 * (1 - smooth((t - T.touch) / 1.5));
      if (T.lower) pitch = 11.9 - 11.4 * smooth((t - T.lower) / 3);
      aoa = pitch;
      decel = !T.lower ? 4.5 : !T.noseDown ? 3 : t < T.speedbrake ? 5 : 7;
      if (T.nws) {
        // Roll on to the turn off, slowing for the corner.
        const target = u > EXIT[0][0] - 400 ? 15 : 25;
        decel = Math.max(-2, Math.min(3, kt - target));
      }
    }
    let v = 0, turn = 0, at = u;
    if (u >= EXIT[0][0]) {
      if (!T.corner) T.corner = t;
      [at, v] = onExit(s);
      const [a, b] = [onExit(Math.max(0, s - 30)), onExit(s + 30)];
      turn = Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD;
    }
    frames.push({ t, u: at, v, turn, kt, pitch, gamma, aoa, agl });
    if (s >= EXIT_LENGTH) { T.end = t; break; }
    kt -= decel * DT;
    const ds = kt * KT * Math.cos(gamma * RAD) * DT;
    if (T.corner) s += ds; else u += ds;
    if (!down) agl += kt * KT * Math.sin(gamma * RAD) * DT;
  }
})();

/** The jet `t` seconds into the landing. */
export function landingAt(t: number): Frame {
  const f = Math.min(frames.length - 1, Math.max(0, t / DT)), i = Math.floor(f), k = f - i;
  const a = frames[i], b = frames[Math.min(frames.length - 1, i + 1)];
  const m = (x: number, y: number) => x + (y - x) * k;
  return { t, u: m(a.u, b.u), v: m(a.v, b.v), turn: m(a.turn, b.turn), kt: m(a.kt, b.kt), pitch: m(a.pitch, b.pitch), gamma: m(a.gamma, b.gamma), aoa: m(a.aoa, b.aoa), agl: Math.max(0, m(a.agl, b.agl)) };
}

/** The AoA indexer light for an angle of attack (guide p. 44). */
export const indexerLight = (aoa: number) => (aoa >= 14 ? 'high' : aoa > 11 ? 'optimal' : 'low');

/** The HUD readings for a frame. Velocity reads 0 below the scale's 60 kt. */
export function landingHud(f: Frame) {
  return {
    'hud.velocity': f.kt < 60 ? 0 : Math.round(f.kt),
    'hud.mach': +(f.kt / 661.5).toFixed(2),
    'hud.altitude': Math.round((LANDING.field + f.agl) / 10) * 10,
    'hud.radar-alt': Math.round(f.agl / 10) * 10,
    'hud.heading': Math.round(LANDING.heading + f.turn),
    'hud.pitch': +f.pitch.toFixed(2),
    'hud.fpm-elevation': +(f.gamma - f.pitch).toFixed(2),
    'hud.fpm-azimuth': 0,
    'hud.aoa': +f.aoa.toFixed(2),
    'hud.roll': 0,
    'hud.g': 1,
    'hud.max-g': 3,
    // Steerpoint 1, 20 NM straight down the runway's heading: the diamond sits on the horizon.
    'hud.steerpoint-azimuth': 0,
    'hud.steerpoint-elevation': -+f.pitch.toFixed(2),
    'hud.steering-cue': 0,
    'hud.steering': 0,
  };
}
