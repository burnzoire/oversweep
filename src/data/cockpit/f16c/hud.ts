import type { HudTape, PanelSpec } from '../types';
import { tracer } from '../trace.ts';
import { ASEC, RETICLE, asecDeg, type MrmView } from './mrm.ts';
import { worldSlot } from '../world.ts';
import { FPM_AT, MIDPOINT, airfieldGround } from './hud-ground.ts';
import { takeoffGround } from './takeoff-ground.ts';
import { TAKEOFF } from './takeoff-motion.ts';
import { MOMENTS, SCENE_MOTIONS, relativeBearing, sceneFrame, sceneView, type MomentId, type SceneFrame } from './aim120-scene.ts';
import { DT_SHOT, TWS_SHOT, look, type Moment as ShotMoment } from './aim120-multi-scene.ts';
import { GUN_RADAR, GUN_VISUAL, WINGSPAN_FT, type GunMoment } from './gun-scene.ts';
import { FCR_SHOT, NP_SHOT, type SrmMoment, type SrmView } from './aim9-scene.ts';
import { ACM_LOCKS, acmAspect, type AcmLock } from './mfd-fcr-gun.ts';

/**
 * F-16C head-up display (HUD), DCS: the combiner glass between its two posts,
 * with the NAV master mode symbology the guide's figure shows.
 *
 * Reference: the guide's p. 90 figure (1152 x 665 JPEG, `pdfimages -j -f 90
 * -l 90`, image 002), the pilot's view through the HUD. The symbology is
 * focused at infinity and drawn square-on; the combiner frame is traced as
 * the pilot sees it and made symmetric about x 576. Not rectified. Values
 * below are reference pixels, cropped at x 290 (canvas) and, for the
 * symbology, relative to the boresight cross at 575, 52.4.
 *
 * Measurements (colour zooms at 5–10x): attitude bars 25.9 px a degree
 * (horizon 149.3 under the marker, +5° bar 18.6, −5° 279, −10° 406.5, the
 * horizon tilted 0.85° = 3 px over 200 px); bars 37.5 px long from 23.5 px
 * either side of the marker, 7 px end ticks, dive bars dashed 9.5/4.5; labels
 * 2.5 px in from the outer end, 7.9 px below climb bars and 5.3 px above dive
 * bars. Flight path marker at 566, 141: circle r 6, wings to 23, tail to 15.
 * Steering cue at 534, 141.6: circle r 4.5, line to 21.6 (pointing up).
 * Steerpoint diamond at 533, 250, half-diagonal 6.5. Boresight cross arms 12.
 * Velocity tape: 0.742 px/kt (400 at y 170, 300 at 244.2), ticks every 10 kt
 * from x 455.8 (5 px, 7.8 px every 50 kt), labels every 100 kt centred x 439.5;
 * pointer y 207, index line x 450–470; box 407.5–440 x 198.3–215.8 with its
 * point at 445.8. Altitude tape: 0.0742 px/ft (9000 at 160, 8000 at 234.2),
 * ticks every 100 ft from x 695.8 (4.2 px, 8.2 px every 500 ft), labels every
 * 1000 ft centred x 716; index line 680–696.7; box 710–752.5 x 200–216.7, point
 * at 702.5. Heading tape: 4.7 px a degree (190 at 542.5, 195 at 566), ticks
 * down from y 275 (6.5 px, 9.5 px every 10°), labels y 292.5; lubber 259–275 at
 * x 575.2; box 561.5–589 x 286–304. Roll indicator: ticks at 0, ±10, ±20 (r 67–75)
 * and ±30, ±45 (r 67–80) about 575, 284.5; caret apex r 76, base r 87.5, 11 wide.
 * Lettering: fixed pitch 7.9 px (AL 1500, B019.5), lines 14.5–15.2 px apart.
 */
const PX = 3.0;
const { pt, mm, path } = tracer(PX);
const src = 'DCS F-16C guide pp. 90–94';
const X0 = 290;
/** Boresight cross (reference px). */
const B: [number, number] = [575, 52.4];
const r = (x: number, y: number): [number, number] => [mm(x - B[0]), mm(y - B[1])];
const rx = (x: number) => mm(x - B[0]), ry = (y: number) => mm(y - B[1]);
/** A hint box `cue-<name>` in reference px, `dx` either side of `x` and from `y0` to `y1`. */
const mark = (name: string, x: number, dx: number, y0: number, y1: number): [string, [number, number], [number, number]] => [name, r(x - dx, y0), r(x + dx, y1)];
const around = (name: string, [x, y]: [number, number], d: number) => mark(name, x, d, y - d, y + d);
/** Path in reference px, moved to the boresight frame (mm). */
const rel = (pts: [number, number][], close = true) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${+rx(x).toFixed(3)} ${+ry(y).toFixed(3)}`).join('') + (close ? 'Z' : '');
/** For artwork drawn outside this file in reference px: HUD pictures are in mm from the boresight. */
export const hudPx = { line: (a: [number, number], b: [number, number]) => rel([a, b], false), at: r, len: mm };
/** Path in reference px on the canvas (cropped at x 290). */
const abs = (pts: [number, number][], close = true) => path(pts.map(([x, y], i) => `${i ? 'L' : 'M'}${+(x - X0).toFixed(2)} ${y}`).join('') + (close ? 'Z' : ''));

/** Combiner glass top edge: a circular arc from post to post through the apex (576, 3), sampled. */
const arc = (x0: number, x1: number, yEnd: number, steps = 24): [number, number][] => {
  const half = (x1 - x0) / 2, sag = yEnd - 3, R = (half * half + sag * sag) / (2 * sag), cx = (x0 + x1) / 2, cy = 3 + R;
  return Array.from({ length: steps + 1 }, (_, i) => { const x = x0 + (i * (x1 - x0)) / steps; return [x, cy - Math.sqrt(R * R - (x - cx) ** 2)] as [number, number]; });
};
/** Glass: inside the posts' inner edges (339.5 → 381 left, 812.5 → 771 right) and above the base at y 432. */
const GLASS: [number, number][] = [...arc(339.5, 812.5, 49), [771, 432], [381, 432]];
/** Posts (inner faces as seen): outer edge 302 → 311.5, inner 339.5 → 381, mirrored about 576. */
const LEFT_POST: [number, number][] = [[302, 52], [339.5, 49], [381, 432], [381, 445], [311.5, 445]];
const RIGHT_POST = LEFT_POST.map(([x, y]) => [1152 - x, y] as [number, number]);

const box = (x0: number, y0: number, x1: number, y1: number) => rel([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
export const hudFont = { cap: mm(9.6), pitch: mm(7.9) };

const velocity: HudTape = {
  at: r(455.8, 207), axis: 'y', per: mm(0.742), from: 0, to: 900, minor: 10, major: 50, label: 50,
  edge: 0, minorLength: mm(-5), majorLength: mm(-7.8), labelOffset: mm(439.5 - 455.8), labelDiv: 10, labelPad: 2, window: mm(60), labelWindow: mm(57), labelGap: mm(16),
  index: rel([[450, 207], [470, 207]], false),
  box: rel([[407.5, 198.3], [440, 198.3], [445.8, 207], [440, 215.8], [407.5, 215.8]]),
  readout: { at: r(428.3, 207), anchor: 'middle', format: {} },
};
/**
 * CRUS TOS speed caret (p. 109 figure, 1440 x 1077, the HUD at 1.924 times this scale: tapes 461 px apart, 1.43 px a knot):
 * an open caret pointing at the scale, its apex 2.6 px right of the tick edge, its arms 9.4 px tall reaching 10.9 px out,
 * relative to the velocity pointer.
 */
const TOS_CARET = `M${mm(10.9)} ${mm(-4.7)}L${mm(2.6)} 0L${mm(10.9)} ${mm(4.7)}`;
const altitude: HudTape = {
  at: r(695.8, 207), axis: 'y', per: mm(0.0742), from: 0, to: 60000, minor: 100, major: 500, label: 500,
  edge: 0, minorLength: mm(4.2), majorLength: mm(8.2), labelOffset: mm(716 - 695.8), labelDiv: 1000, labelPad: 2, labelTenths: ',', window: mm(60), labelGap: mm(16),
  index: rel([[680, 207], [696.7, 207]], false),
  box: rel([[702.5, 208.3], [710, 200], [752.5, 200], [752.5, 216.7], [710, 216.7]]),
  readout: { at: r(732.5, 208.3), anchor: 'middle', format: { comma: true, round: 10 } },
};
const heading: HudTape = {
  at: r(575.2, 275), axis: 'x', per: mm(4.7), from: -30, to: 390, minor: 5, major: 10, label: 10,
  edge: 0, minorLength: mm(6.5), majorLength: mm(9.5), labelOffset: mm(292.5 - 275), labelDiv: 10, labelPad: 2, window: mm(36), labelWindow: mm(42), labelGap: mm(23),
  index: rel([[575.2, 259], [575.2, 275]], false),
  box: box(561.5, 286, 589, 304),
  readout: { at: r(575.2, 295), anchor: 'middle', format: { pad: 3 } },
};


/**
 * HARM launch cues (guide pp. 663-664). The p. 663 figures are the same HUD seen at about 1.1 times the p. 90 scale (the
 * velocity and altitude tapes are 266 px apart there, 240 here), with the boresight cross at (298, 61) in them. A point
 * (x, y) in a p. 663 image is drawn at the boresight plus ((x - 298), (y - 61)) / 1.1 reference px. The staple, scale
 * dashes, loft ticks and FOV box are measured off image 002 (AMZ, EOM); the caret below the AMZ/MMZ separator, the A
 * prefix and the flashing box (the MMZ) follow image 003, whose staple and caret read the same way.
 */
const H = (x: number, y: number): [number, number] => [B[0] + (x - 298) / 1.1, B[1] + (y - 61) / 1.1];
/** A hint box on the HARM cues, in p. 663 image px (`H`) or HUD reference px (`ref`), as `#x0 y0 x1 y1` in the cues' own units. */
const spot = (a: [number, number], b: [number, number]) => `#${[...a, ...b].map(v => +v.toFixed(3)).join(' ')}`;
export const hudSpot = (x0: number, y0: number, x1: number, y1: number) => spot(r(...H(x0, y0)), r(...H(x1, y1)));
export const hudSpotRef = (x0: number, y0: number, x1: number, y1: number) => spot(r(x0, y0), r(x1, y1));
const hp = (pts: [number, number][]) => rel(pts.map(([x, y]) => H(x, y)), false);
const ht = (t: string, x: number, y: number, anchor: 'start' | 'middle' | 'end' = 'middle') => ({ t, at: r(...H(x, y)), anchor });
/**
 * Staple: line x 398 from y 201 to 273, serifs right to x 409; the upper range dash at y 162 and the zero dash at y 279.5
 * (p. 663 image 002). The figures are for a target about 45 NM away on the 80 NM scale; this scenario closes to 12 NM,
 * so the scale reads 40 NM (p. 664: 40 or 80 NM, whichever covers the range) and the caret sits at 12 NM. The staple's
 * ends and the AMZ/MMZ separator are illustrative: in the AMZ the separator is below the caret (manoeuvre first), and
 * once on bearing the MMZ grows past the caret.
 */
const SCALE_NM = 40;
const nmY = (nm: number) => 279.5 - (nm * 117.5) / SCALE_NM;
export const CARET_Y = nmY(12);
const STAPLE = hp([[409, 201], [398, 201], [398, 273], [409, 273]]) + hp([[399, 162], [411, 162]]) + hp([[399, 279.5], [411, 279.5]]);
const separator = (nm: number) => hp([[398, nmY(nm)], [409, nmY(nm)]]);
/** Azimuth steering line: the full height of the glass through the boresight. */
const ASL = hp([[298, -40], [298, 470]]);
/** EOM loft cues on the line: the small tick (y 67, 24 wide) and the large tick (y 212, 34 wide). */
const LOFT = hp([[286, 67], [310, 67]]) + hp([[281, 212], [315, 212]]);
/** FOV box (p. 663 image 002: 111 x 40 px, 101 x 36 reference px) about the target, which is the selected steerpoint: centred on the steerpoint diamond's rest position (533, 250). */
const FOV = rel([[483, 232], [583, 232], [583, 268], [483, 268]]);
/**
 * With the HARM cues up the heading scale sits above the boresight (p. 663 image 002: ticks hanging from y 92.5, long 9.5 and short
 * 6.2 px, label centre y 110.7, readout box x 283-312.5 by y 103-124 around the steering line), where it is a tape of the same scale
 * as the usual one.
 */
const headingHigh: HudTape = {
  ...heading,
  at: r(...H(298, 92.5)), minorLength: mm(5.6), majorLength: mm(8.6), labelOffset: mm(16.5),
  index: 'M0 0',
  box: box(H(283, 103)[0], H(283, 103)[1], H(312.5, 124)[0], H(312.5, 124)[1]),
  readout: { at: r(...H(298, 113.5)), anchor: 'middle', format: { pad: 3 } },
};
/** The small box with an X in it at the foot of the steering line (p. 663 image 002: box x 291-309, y 446-456 with a heavy top bar, an X from (297, 449) to (303, 455)). The guide's key labels it nowhere; it may be the A-G mode symbol the key lists beside the figure. */
const BOXED_X = hp([[291, 456], [291, 446], [309, 446], [309, 456]]) + hp([[291, 447.5], [309, 447.5]]) + hp([[297, 449.5], [303, 455]]) + hp([[303, 449.5], [297, 455]]);
const harmCues = {
  id: 'harm-cues',
  heading: headingHigh,
  pages: [
    { id: 'none', art: '', texts: [] },
    {
      id: 'amz', art: STAPLE + separator(10) + FOV + BOXED_X, steer: ASL + LOFT,
      texts: [ht(String(SCALE_NM), 404.5, 151), ht('14>', 397, CARET_Y, 'end'), ht('246', 402, 290), ht('00', 403, 303)],
    },
    {
      id: 'mmz', art: STAPLE + separator(16) + BOXED_X, steer: ASL + LOFT,
      texts: [ht(String(SCALE_NM), 404.5, 151), ht('A36>', 397, CARET_Y, 'end'), ht('264', 402, 290)],
      flash: FOV,
    },
    // Air-to-air target designation (guide pp. 405-406), drawn in the radar procedures' scene (see mfd-fcr.ts): the
    // bugged target 45 NM out at 25,000 ft, 0.6° below the jet's 28,000 ft. These keep the heading tape in its usual place.
    {
      // Target 20° left of the nose, outside the HUD: the FCR target locator line from the boresight cross toward it, and
      // the target locator angle at its end, prefixed F for the FCR (p. 406 items 8-9; the line's length is not given:
      // drawn 90 px).
      id: 'aa-tll', keepHeading: true, art: rel([B, [B[0] - 90, B[1] + 2.7]], false),
      texts: [{ t: 'F20', at: r(B[0] - 96, B[1] + 2.7), anchor: 'end' as const }],
    },
    {
      // On the collision course the target is 7° left and 0.6° low: the A-A target designator box (p. 597 image 005: a
      // square about 0.9° across, the target's altitude in thousands of feet below it).
      id: 'aa-td', keepHeading: true, art: rel([[B[0] - 181 - 11.5, B[1] + 15.5 - 11.5], [B[0] - 181 + 11.5, B[1] + 15.5 - 11.5], [B[0] - 181 + 11.5, B[1] + 15.5 + 11.5], [B[0] - 181 - 11.5, B[1] + 15.5 + 11.5]]),
      texts: [{ t: '25', at: r(B[0] - 181, B[1] + 15.5 + 22), anchor: 'middle' as const }],
    },
  ] as { id: string; art: string; texts: { t: string; at: [number, number]; anchor?: 'start' | 'middle' | 'end' }[]; keepHeading?: boolean; steer?: string; flash?: string; scene?: string }[],
};

/**
 * AIM-120 (MRM) cues, guide pp. 593-597. The p. 594 and p. 597 figures are this HUD at 1.06 times the p. 90 scale
 * (pitch ladder 27.45 px a degree there, 25.9 here), boresight cross at (289.5, 53.5). Measured there: the ASEC centred
 * 6° below the boresight (radius 59 px at RPI, 23.7 px beyond ROPT), its aspect caret a small triangle on the rim
 * (bottom 0°, top 180°), the ASC a circle r 6.5 px; the FCR TD box 39 px square with the missile diamond on it (SLAVE);
 * the target locator line about 91 px long, F and the angle at its end. The missile reticle and diamond (boresight
 * launch, p. 593): the diamond 6° below the boresight with four ticks at its corners (p. 593 image 011), the reticle
 * 7.6° in radius about it.
 *
 * The linear missile scale is traced from the p. 595 close-up (image 053, 208 x 492 px), which matches the p. 594 HUD
 * at 0.312 times: its bar 0.312 x (x - 145) from x 390 in p. 594 px, zero at y 262.5 and the range scale (the FCR's,
 * printed above, underlined) 377 image px above it. RPI is the bar's top with a tick right; the box from RTR to RMIN;
 * ROPT a circle (r 10) left of the bar; RAERO a triangle pointing left. The closure and caret end at the bar; the
 * pre-launch pole 54 image px below; the pre-launch time, or the post-launch pole and time, centred under the bar
 * (p. 596).
 */
const DEG = 25.9;
const K = 1.06;
/** A point in the p. 594 figure, in HUD reference px. */
const M5 = (x: number, y: number): [number, number] => [B[0] + (x - 289.5) / K, B[1] + (y - 53.5) / K];
/** A point in the p. 595 scale close-up, in HUD reference px. */
const S5 = (x: number, y: number) => M5(390 + (x - 145) * 0.312, 262.5 + (y - 437) * 0.312);
const ringAt = ([x, y]: [number, number], rad: number, n = 40) =>
  rel(Array.from({ length: n }, (_, i): [number, number] => [x + rad * Math.sin((2 * Math.PI * i) / n), y - rad * Math.cos((2 * Math.PI * i) / n)]));
/** Missile diamond (p. 593 image 011): half-diagonal 0.40°, ticks out to 0.79° at its corners. */
const missileDiamond = ([x, y]: [number, number]) => {
  const a = 0.4 * DEG, b = 0.79 * DEG;
  return rel([[x, y - a], [x + a, y], [x, y + a], [x - a, y]]) + rel([[x, y - a], [x, y - b]], false) + rel([[x + a, y], [x + b, y]], false) +
    rel([[x, y + a], [x, y + b]], false) + rel([[x - a, y], [x - b, y]], false);
};
export interface MrmCue {
  id: string;
  view: MrmView;
  /** The target inside the HUD (degrees right, down of the boresight): the TD box, with the missile diamond on it. */
  td?: [number, number];
  /** The target outside the HUD: the target locator line toward it (0.6° low), degrees off the nose (left negative). */
  tll?: number;
  /** No target of interest: the missile reticle and the diamond. */
  bore?: boolean;
  /** The FCR's range scale (the missile scale's range). */
  scale?: number;
  scene?: string;
}
const RAD = Math.PI / 180;
export function mrmCue(o: MrmCue) {
  const v = o.view, texts: { t: string; at: [number, number]; anchor?: 'start' | 'middle' | 'end' }[] = [];
  let art = '';
  const c: [number, number] = [B[0], B[1] + ASEC.down * DEG];
  if (o.bore) art += ringAt([B[0], B[1] + RETICLE.down * DEG], RETICLE.r * DEG, 72) + missileDiamond([B[0], B[1] + RETICLE.down * DEG]);
  if (o.td) {
    const p: [number, number] = [B[0] + o.td[0] * DEG, B[1] + o.td[1] * DEG], h = 39 / K / 2;
    art += rel([[p[0] - h, p[1] - h], [p[0] + h, p[1] - h], [p[0] + h, p[1] + h], [p[0] - h, p[1] + h]]) + missileDiamond(p);
  }
  if (o.tll !== undefined) {
    const L = 91 / K, n = Math.hypot(o.tll, 0.6), end: [number, number] = [B[0] + (L * o.tll) / n, B[1] + (L * 0.6) / n];
    art += rel([B, end], false);
    texts.push({ t: `F${Math.abs(Math.round(o.tll))}`, at: r(end[0] + (o.tll < 0 ? -4 : 4), end[1]), anchor: o.tll < 0 ? 'end' : 'start' });
  }
  if (v.asec !== undefined) {
    const R = asecDeg(v.asec) * DEG;
    art += ringAt(c, R);
    if (v.aspect !== undefined) {
      const ph = v.aspect * RAD, ux = Math.sin(ph), uy = Math.cos(ph), tx = -uy, ty = ux;
      const ap: [number, number] = [c[0] + R * ux, c[1] + R * uy], bc: [number, number] = [c[0] + (R + 6) * ux, c[1] + (R + 6) * uy];
      art += rel([ap, [bc[0] + 3.8 * tx, bc[1] + 3.8 * ty], [bc[0] - 3.8 * tx, bc[1] - 3.8 * ty]]);
    }
    if (v.asc) {
      const k = (q: number) => Math.max(-1.6, Math.min(1.6, q)) * R;
      art += ringAt([c[0] + k(v.asc[0]), c[1] + k(v.asc[1])], 6.5 / K, 24);
    }
  }
  if (v.nm !== undefined && v.dlz && o.scale) {
    const d = v.dlz, sy = (nm: number) => 437 - (Math.min(nm, o.scale!) / o.scale!) * 377;
    art += rel([S5(145, sy(d.min)), S5(145, sy(d.pi)), S5(176.5, sy(d.pi))], false);
    art += rel([S5(145, sy(d.tr)), S5(176.5, sy(d.tr)), S5(176.5, sy(d.min)), S5(145, sy(d.min))]);
    art += ringAt(S5(144.5, sy(d.opt)), 10 * 0.312 / K, 20);
    art += rel([S5(149, sy(d.aero)), S5(176, sy(d.aero) - 13), S5(176, sy(d.aero) + 13)]);
    art += rel([S5(143, 60.5), S5(177, 60.5)], false);
    texts.push({ t: String(o.scale), at: r(...S5(160, 31)), anchor: 'middle' });
    const ty = sy(v.nm);
    texts.push({ t: `${v.closure}>`, at: r(...S5(150, ty)), anchor: 'end' });
    if (v.pre) texts.push({ t: v.pre[0], at: r(...S5(122, ty + 54)), anchor: 'end' });
    const lines = v.post ?? (v.pre ? [v.pre[1]] : []);
    lines.forEach((t, i) => texts.push({ t, at: r(...S5(156, 465 + 45.5 * i)), anchor: 'middle' }));
  }
  return { id: o.id, art, texts, keepHeading: true, ...(o.scene ? { scene: o.scene } : {}) };
}
const launchAircraft = sceneFrame('launched').aircraft;
const launchAzimuth = relativeBearing(launchAircraft.bearing, launchAircraft.heading);

export function aimCue(frame: SceneFrame) {
  const { heading, bearing } = frame.aircraft;
  const off = relativeBearing(bearing, heading);
  // Project the whole trail as the view turns away from its original bearing.
  const trailOffset = mm(relativeBearing(off, launchAzimuth) * DEG);
  const scene = frame.trail > 0
    ? `<g opacity="${frame.trailOpacity}" transform="translate(${trailOffset.toFixed(3)} 0)">${smokeTrail(launchAzimuth, 0.6, frame.trail)}</g>`
    : undefined;
  return {
    ...mrmCue({ id: `mrm-${frame.id}`, view: sceneView(frame), scale: frame.scale, scene,
      ...(Math.abs(off) > 10 ? { tll: off } : { td: [off, 0.6] }) }),
    bankHeading: true,
  };
}
/**
 * A bandit seen through the glass (not HUD symbology): a fighter nearly nose-on, modelled in 3D and drawn about 12
 * reference px across (larger than it would look at a few miles, so it can be seen), and its contrail at high altitude
 * streaming back and up-right. `az` degrees right and `down` degrees below the boresight cross.
 */
export function bandit(az: number, down: number) {
  const [x, y] = [B[0] + az * DEG, B[1] + down * DEG];
  const trail = rel([[0.6, -0.6], [60, -26], [64, -22], [1, 0.6]].map(([u, v]) => [x + u, y + v] as [number, number]), false) + 'Z';
  const px = rx(x), py = ry(y);
  return `<path d="${trail}" fill="#f4f6fa" fill-opacity="0.55" stroke="none"/>` + worldSlot({ k: 'bandit' }, [px - 6, py - 4, 12, 8]);
}
/**
 * The missile's smoke trail seen through the glass (illustrative, not symbology): it starts low in the view, under
 * the canopy bow, and curves up toward the target `az` degrees right and `down` below the boresight cross. `reach`
 * (0 to 1) is how far along the way the head has got; the trail is a pale tapering band, thin at the head.
 */
export function smokeTrail(az: number, down: number, reach: number) {
  const end: [number, number] = [B[0] + az * DEG, B[1] + down * DEG], start: [number, number] = [B[0] + 120, 392];
  const ctl: [number, number] = [B[0] + 90, 250];
  const pt = (t: number): [number, number] => [(1 - t) ** 2 * start[0] + 2 * (1 - t) * t * ctl[0] + t * t * end[0], (1 - t) ** 2 * start[1] + 2 * (1 - t) * t * ctl[1] + t * t * end[1]];
  const n = 24, left: [number, number][] = [], right: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * reach, [x, y] = pt(t), w = 1 + 8 * (1 - i / n);
    left.push([x - w / 2, y]); right.push([x + w / 2, y]);
  }
  return `<path d="${rel([...left, ...right.reverse()])}" fill="#f4f6fa" fill-opacity="0.6" stroke="none"/>`;
}
const boreTarget = bandit(0, RETICLE.down);

export function boreAwayCue(trail: number) {
  const scene = boreTarget + (trail > 0 ? smokeTrail(0, RETICLE.down, trail) : '');
  return mrmCue({ id: 'mrm-bore-away', view: { rdy: '' }, bore: true, scene });
}

/** Where the target of interest is at a moment of a multi-target shot: in the HUD (TD box) or outside it (locator line). */
const toiAz = (m: ShotMoment) => look(m.toi, m.t, { x: m.jet[0], y: m.jet[1], hdg: m.hdg }).az;
const inHud = (az: number) => Math.abs(az) <= 10;
const shotCue = (set: string, m: ShotMoment) => {
  const az = toiAz(m);
  return mrmCue({ id: `mrm-${set}-${m.id}`, view: m.view, scale: m.scale, ...(inHud(az) ? { td: [az, 0.9] as [number, number] } : { tll: az }) });
};
const SHOT_CUES = [...Object.values(DT_SHOT).map(m => shotCue('dtx', m)), ...Object.values(TWS_SHOT).map(m => shotCue('twx', m))];
/** Hint boxes on a multi-target shot's HUD, round the parts of the missile symbology at a moment. */
export const hudShotSpot = (m: ShotMoment, part: 'target' | 'asec' | 'closure' | 'pole' | 'timer' | 'scale') => {
  const v = m.view, ty = 437 - (Math.min(v.nm!, m.scale) / m.scale) * 377;
  const boxed = (a: [number, number], b: [number, number]) => hudSpotRef(...a, ...b);
  if (part === 'target') {
    const az = toiAz(m);
    if (inHud(az)) return hudSpotRef(B[0] + az * DEG - 24, B[1] + 0.9 * DEG - 24, B[0] + az * DEG + 24, B[1] + 0.9 * DEG + 24);
    return az < 0 ? hudSpotRef(B[0] - 120, B[1] - 14, B[0] + 4, B[1] + 14) : hudSpotRef(B[0] - 4, B[1] - 14, B[0] + 120, B[1] + 14);
  }
  if (part === 'asec') return hudSpotRef(B[0] - 62, B[1] + ASEC.down * DEG - 62, B[0] + 62, B[1] + ASEC.down * DEG + 62);
  if (part === 'closure') return boxed(S5(60, ty - 22), S5(180, ty + 22));
  if (part === 'pole') return boxed(S5(45, ty + 32), S5(135, ty + 76));
  if (part === 'timer') return boxed(S5(105, 445), S5(210, v.post ? 535 : 490));
  return boxed(S5(100, 10), S5(215, 445));
};

/** The AIM-9's boresight: the missile reticle and the caged diamond sit 3° below the boresight cross (pp. 571-572). */
export const SRM_BORE = { down: 3.2, r: 2 };
export interface SrmCue {
  id: string;
  /** The missile reticle (not in DGFT, p. 572), with the radar target's aspect caret (degrees round from its tail). */
  reticle?: boolean;
  aspect?: number;
  /** The seeker head: degrees right and down of the boresight cross; large once uncaged and tracking, doubled for the AIM-9X caged (p. 573). */
  diamond?: { at: [number, number]; size: 'small' | 'large' | 'hob' };
  /** The target designator box: solid for the radar's target, dotted for the pod's (p. 574). */
  td?: [number, number];
  dotted?: boolean;
  /** The target locator line toward a target off the glass (degrees off the nose), double-headed once the seeker tracks it (p. 575). */
  tll?: number;
  tracking?: boolean;
  view?: SrmView;
  scale?: number;
  scene?: string;
}
const srmDiamond = ([x, y]: [number, number], size: 'small' | 'large' | 'hob') => {
  const d = (a: number) => rel([[x, y - a], [x + a, y], [x, y + a], [x - a, y]]);
  return size === 'large' ? d(0.75 * DEG) : size === 'hob' ? d(0.45 * DEG) + d(0.25 * DEG) : d(0.3 * DEG);
};
export function srmCue(o: SrmCue) {
  const texts: { t: string; at: [number, number]; anchor?: 'start' | 'middle' | 'end' }[] = [];
  const at = ([a, d]: [number, number]): [number, number] => [B[0] + a * DEG, B[1] + d * DEG];
  let art = '', flash = '';
  const v = o.view;
  const inZone = (far: 'max1' | 'max2', near: 'min1' | 'min2') => v?.nm !== undefined && !!v.dlz && v.nm < v.dlz[far] && v.nm > v.dlz[near];
  const draw = (shape: string, flashing: boolean) => { if (flashing) flash += shape; else art += shape; };
  if (o.reticle) {
    const c = at([0, SRM_BORE.down]), R = SRM_BORE.r * DEG, flashing = inZone('max2', 'min2');
    draw(ringAt(c, R, 48), flashing);
    if (o.aspect !== undefined) {
      const ph = o.aspect * RAD, ux = Math.sin(ph), uy = Math.cos(ph), tx = -uy, ty = ux;
      const ap: [number, number] = [c[0] + R * ux, c[1] + R * uy], bc: [number, number] = [c[0] + (R + 6) * ux, c[1] + (R + 6) * uy];
      draw(rel([ap, [bc[0] + 3.8 * tx, bc[1] + 3.8 * ty], [bc[0] - 3.8 * tx, bc[1] - 3.8 * ty]]), flashing);
    }
  }
  if (o.td) {
    const [x, y] = at(o.td), h = 0.75 * DEG;
    const corners: [number, number][] = [[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]];
    const dash = (a: [number, number], b: [number, number], k: number) =>
      rel([0.25, 0.7].map(e => [a[0] + ((b[0] - a[0]) * (k + e)) / 4, a[1] + ((b[1] - a[1]) * (k + e)) / 4] as [number, number]), false);
    art += o.dotted ? corners.flatMap((a, i) => [0, 1, 2, 3].map(k => dash(a, corners[(i + 1) % 4], k))).join('') : rel(corners);
  }
  if (o.diamond) draw(srmDiamond(at(o.diamond.at), o.diamond.size), inZone('max1', 'min1'));
  if (o.tll !== undefined) {
    const L = 91 / K, n = Math.hypot(o.tll, 3), ux = o.tll / n, uy = 3 / n, end: [number, number] = [B[0] + L * ux, B[1] + L * uy];
    const head = (back: number) => {
      const [x, y] = [end[0] - back * ux, end[1] - back * uy];
      return rel([[x, y], [x - 9 * ux - 4 * uy, y - 9 * uy + 4 * ux], [x - 9 * ux + 4 * uy, y - 9 * uy - 4 * ux]]);
    };
    art += rel([B, end], false) + head(0) + (o.tracking ? head(9) : '');
    texts.push({ t: `F${Math.abs(Math.round(o.tll))}`, at: r(end[0] + (o.tll < 0 ? -4 : 4), end[1] - 6), anchor: o.tll < 0 ? 'end' : 'start' });
  }
  if (v?.nm !== undefined && v.dlz && o.scale) {
    const d = v.dlz, sy = (nm: number) => 437 - (Math.min(nm, o.scale!) / o.scale!) * 377;
    art += rel([S5(145, sy(d.max1)), S5(145, sy(d.min1))], false) + [d.max1, d.min1].map(nm => rel([S5(145, sy(nm)), S5(176.5, sy(nm))], false)).join('');
    art += rel([S5(145, sy(d.max2)), S5(176.5, sy(d.max2)), S5(176.5, sy(d.min2)), S5(145, sy(d.min2))]);
    art += rel([S5(149, sy(d.aero)), S5(176, sy(d.aero) - 13), S5(176, sy(d.aero) + 13)]);
    art += rel([S5(143, 60.5), S5(177, 60.5)], false);
    texts.push({ t: String(o.scale), at: r(...S5(160, 31)), anchor: 'middle' });
    texts.push({ t: `${v.closure}>`, at: r(...S5(150, sy(v.nm))), anchor: 'end' });
    [v.tof, v.tti].forEach((t, i) => { if (t) texts.push({ t, at: r(...S5(156, 465 + 45.5 * i)), anchor: 'middle' }); });
  }
  return { id: o.id, art, texts, keepHeading: true, ...(flash ? { flash } : {}), ...(o.scene ? { scene: o.scene } : {}) };
}
/** Hint boxes on the AIM-9 HUD. */
export const srmSpot = (part: 'reticle' | 'tll' | 'scale' | 'time' | 'range') => {
  const y = B[1] + SRM_BORE.down * DEG;
  if (part === 'reticle') return hudSpotRef(B[0] - 62, y - 62, B[0] + 62, y + 62);
  if (part === 'tll') return hudSpotRef(B[0] - 6, B[1] - 12, B[0] + 122, B[1] + 28);
  if (part === 'scale') return hudSpotRef(...S5(100, 10), ...S5(215, 445));
  if (part === 'time') return hudSpotRef(...S5(105, 445), ...S5(215, 535));
  return hudSpotRef(655, 314, 745, 330);
};
export const srmAt = (az: number, down: number, half = 24) => hudSpotRef(B[0] + az * DEG - half, B[1] + down * DEG - half, B[0] + az * DEG + half, B[1] + down * DEG + half);

const BORE_AT: [number, number] = [0, SRM_BORE.down];
const aspectDeg = (s: string) => parseInt(s, 10) * 10 * (s.endsWith('L') ? -1 : 1);
const fcrSrm = (id: string, m: SrmMoment, size: 'small' | 'large', seeker?: [number, number]) => srmCue({
  id: `srm-fcr-${id}`, reticle: true, aspect: aspectDeg(m.aspect), view: m.view, scale: m.scale, td: [m.az, 3], diamond: { at: seeker ?? [m.az, 3], size },
});
const npSrm = (id: string, m: SrmMoment, size: 'small' | 'large' = 'small', seeker = BORE_AT) =>
  srmCue({ id: `srm-np-${id}`, reticle: true, aspect: aspectDeg(m.aspect), view: m.view, scale: m.scale, td: [m.az, 3.4], diamond: { at: seeker, size } });
const tgpSrm = (id: string, az: number, size: 'small' | 'large' = 'small', seeker: [number, number] = [az, 3]) =>
  srmCue({ id: `srm-tgp-${id}`, reticle: true, td: [az, 3], dotted: true, diamond: { at: seeker, size } });
export const SRM_CUES = [
  srmCue({ id: 'srm-bore', reticle: true, diamond: { at: BORE_AT, size: 'small' } }),
  srmCue({ id: 'srm-fcr-bugged', reticle: true, aspect: aspectDeg(FCR_SHOT.bugged.aspect), view: FCR_SHOT.bugged.view, scale: 20, tll: 20 }),
  fcrSrm('turned', FCR_SHOT.turned, 'small'), fcrSrm('zone', FCR_SHOT.zone, 'small'), fcrSrm('stt', FCR_SHOT.stt, 'small'),
  fcrSrm('uncaged', FCR_SHOT.stt, 'large'), fcrSrm('fired', FCR_SHOT.fired, 'small', BORE_AT),
  npSrm('bugged', NP_SHOT.bugged), npSrm('aim', NP_SHOT.aim), npSrm('close', NP_SHOT.close), npSrm('uncaged', NP_SHOT.close, 'large', [0, 3.4]), npSrm('fired', NP_SHOT.fired),
  srmCue({ id: 'srm-np-sight', reticle: true, diamond: { at: BORE_AT, size: 'small' }, scene: bandit(5, 3.4) }),
  tgpSrm('point', 8), tgpSrm('turned', 2), tgpSrm('uncaged', 2, 'large'), tgpSrm('fired', 2, 'small', BORE_AT),
];

export const MRM_CUES = [
  ...SRM_CUES,
  ...SHOT_CUES,
  mrmCue({ id: 'mrm-bore', view: { rdy: '' }, bore: true }),
  // The visual shot (BORE): the bandit 5° right, level with you, then on the missile diamond.
  { id: 'scene-bandit', art: '', texts: [], keepHeading: true, scene: bandit(5, 0) },
  mrmCue({ id: 'mrm-bore-bandit', view: { rdy: '' }, bore: true, scene: bandit(5, 0) }),
  mrmCue({ id: 'mrm-bore-on', view: { rdy: '' }, bore: true, scene: boreTarget }),
  boreAwayCue(SCENE_MOTIONS.away.keyframes[1].frame.trail),
  ...(Object.keys(MOMENTS) as MomentId[]).map(id => aimCue(sceneFrame(id))),
  // Keep the individual smoke views available in standalone cockpit familiarisation.
  ...[0.25, 0.55, 0.85].map((trail, i) => ({
    ...aimCue({ ...sceneFrame('launched'), trail, trailOpacity: 1 }),
    id: `mrm-away-${i + 1}`,
  })),
];

/**
 * The HUD mark cue (guide pp. 221-222), shown with the MARK page's HUD sensor option. Caged it rides the flight path marker
 * (figure, p. 221 top: a small ring inside the marker's circle); slewed it is drawn as a small ring with a dot at its
 * centre, on the ground point it marks (p. 221 lower: on the runway, about the size of the marker's circle). The guide
 * does not give its size: drawn a little smaller than the marker's circle (r 6 px).
 */
export const markCue = (id: string, at?: [number, number]) => at
  ? { id, art: ringAt(at, 5.5, 24) + ringAt(at, 1.1, 10), texts: [], keepHeading: true }
  : { id, art: ringAt(FPM_AT, 2.4, 14), texts: [], keepHeading: true };
export const MARK_CUES = [markCue('mark-caged'), markCue('mark-free', FPM_AT), markCue('mark-on', MIDPOINT)];
/** A position fix with the HUD slews the steerpoint diamond itself (guide p. 194), which has no cue of its own: this page only marks the diamond as on the landmark. */
export const FIX_CUES = [{ id: 'fix-on', art: '', texts: [], keepHeading: true }];
/**
 * Targeting pod cues: the MASK TGP message while the turret is blocked by the fuselage (guide p. 517) and the TISL box
 * where the laser spot tracker has found a spot (p. 513). The message sits above the boresight and the box a little
 * right of and below it; neither position is given in the guide.
 */
export const TGP_CUES = [
  { id: 'mask', art: '', texts: [{ t: 'MASK TGP', at: r(B[0], B[1] - 70), anchor: 'middle' as const }], keepHeading: true },
  { id: 'ptr-fire', art: '', flash: rel([[492, 275.4], [492, 263], [500, 263], [500, 269], [492, 269]], false), texts: [], keepHeading: true },
  { id: 'tisl', art: rel([[B[0] + 12, B[1] + 30], [B[0] + 34, B[1] + 30], [B[0] + 34, B[1] + 52], [B[0] + 12, B[1] + 52]]) + rel([[B[0] + 23, B[1] + 36], [B[0] + 23, B[1] + 46]], false) + rel([[B[0] + 18, B[1] + 41], [B[0] + 28, B[1] + 41]], false), texts: [], keepHeading: true },
];
harmCues.pages.push(...TGP_CUES);
harmCues.pages.push(...MARK_CUES);
harmCues.pages.push(...FIX_CUES);
/**
 * Datalink (TNDL) cues (guide pp. 477, 481, 483), in the datalink procedures' scene (`datalink-scene.ts`): the lead
 * hostile, designated PDLT on the HSD, 45 NM out at 25,000 ft, 12° left of the nose: 0.6° above the horizon seen from
 * 22,000 ft, so 3.1° under the boresight at the HUD's resting 3.74° pitch. Outside the glass the PDLT shows as a dashed target locator line from the
 * boresight cross toward it and the locator angle at its end, prefixed D (p. 477: dashes 10.7 on, 5.3 off; the line
 * is drawn 90 px, as the FCR one). Inside, the octagon (p. 477 HUD image, at 1.2 image px per reference px: 37 px
 * across, so 19 px to a corner) with its altitude below it. Turned toward it, the octagon sits 2.5° left. Received data
 * shows MKPT and the steerpoint number over DATA, centred under the boresight, 147 and 161 px below it (pp. 481, 483).
 */
const PDLT_OUT: [number, number] = [-12, 3.1], PDLT_IN: [number, number] = [-2, 3.1], PDLT_TURN: [number, number] = [-7, 3.1];
const octagonAt = ([x, y]: [number, number], rad = 19) => rel(Array.from({ length: 8 }, (_, i): [number, number] => [x + rad * Math.sin(((22.5 + 45 * i) * Math.PI) / 180), y - rad * Math.cos(((22.5 + 45 * i) * Math.PI) / 180)]));
const dashed = (a: [number, number], b: [number, number], on = 10.7, off = 5.3) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  let d = '';
  for (let s0 = 0; s0 < len; s0 += on + off) {
    const s1 = Math.min(len, s0 + on);
    d += rel([[a[0] + u[0] * s0, a[1] + u[1] * s0], [a[0] + u[0] * s1, a[1] + u[1] * s1]], false);
  }
  return d;
};
const tllEnd = ([u, v]: [number, number]): [number, number] => [B[0] + 90 * Math.cos(Math.atan2(v, u)), B[1] + 90 * Math.sin(Math.atan2(v, u))];
const TLL_END = tllEnd(PDLT_OUT);
const tllPage = (id: string, out: [number, number]) => { const end = tllEnd(out); return { id, art: dashed(B, end), texts: [{ t: `D${Math.round(Math.hypot(...out))}`, at: r(end[0] - 6, end[1]), anchor: 'end' as const }], keepHeading: true }; };
const PDLT_IN_AT: [number, number] = [B[0] + PDLT_IN[0] * DEG, B[1] + PDLT_IN[1] * DEG];
const dlData = (n: number) => [
  { t: `MKPT${String(n).padStart(3)}`, at: r(B[0], B[1] + 147), anchor: 'middle' as const },
  { t: 'DATA', at: r(B[0], B[1] + 161), anchor: 'middle' as const },
];
export const DL_CUES = [
  { id: 'hud-dl-nav', art: '', texts: [], keepHeading: true },
  tllPage('hud-dl-pdlt', PDLT_OUT), tllPage('hud-dl-pdlt-turn', PDLT_TURN),
  { id: 'hud-dl-pdlt-in', art: octagonAt(PDLT_IN_AT), texts: [{ t: '25', at: r(PDLT_IN_AT[0], PDLT_IN_AT[1] + 27), anchor: 'middle' as const }], keepHeading: true },
  { id: 'hud-dl-mkpt', art: '', texts: dlData(501), keepHeading: true },
  { id: 'hud-dl-sead', art: '', texts: dlData(107), keepHeading: true },
];
harmCues.pages.push(...DL_CUES);
/**
 * TDOA notice (pp. 542-543): TDOA in the centre of the HUD while ranging, with --> or <-- toward the TDOA target while it
 * is outside the pod's field of regard. Both HUD images are at this HUD's scale (heading scale 4.75 px a degree, tapes
 * 232 px apart): TDOA is centred under the boresight, 89 px below it; with the arrow the word stays put and the arrow
 * runs on to the right (p. 543). The left arrow is not pictured; it is drawn as the mirror, before the word.
 */
const TDOA_Y = B[1] + 89, TDOA_X0 = B[0] - 2 * 7.9, TDOA_X1 = B[0] + 2 * 7.9;
export const TDOA_CUES = [
  { id: 'tdoa', art: '', texts: [{ t: 'TDOA', at: r(TDOA_X0, TDOA_Y), anchor: 'start' as const }], keepHeading: true },
  { id: 'tdoa-r', art: '', texts: [{ t: 'TDOA-->', at: r(TDOA_X0, TDOA_Y), anchor: 'start' as const }], keepHeading: true },
  { id: 'tdoa-l', art: '', texts: [{ t: '<--TDOA', at: r(TDOA_X1, TDOA_Y), anchor: 'end' as const }], keepHeading: true },
];
harmCues.pages.push(...TDOA_CUES);
/** Hint box round the TDOA notice (with room for an arrow either side). */
export const HUD_TDOA_SPOT = hudSpotRef(TDOA_X0 - 3 * 7.9 - 4, TDOA_Y - 10, TDOA_X1 + 3 * 7.9 + 4, TDOA_Y + 10);
/** Hint boxes on the datalink cues. */
export const HUD_DL_SPOTS = {
  hudOctagon: hudSpotRef(PDLT_IN_AT[0] - 24, PDLT_IN_AT[1] - 24, PDLT_IN_AT[0] + 24, PDLT_IN_AT[1] + 36),
  // The line from the boresight to its end, and the D angle printed right-aligned 6 px short of it.
  hudTll: hudSpotRef(TLL_END[0] - 6 - 3 * 7.9 - 6, Math.min(B[1], TLL_END[1]) - 14, B[0] + 14, Math.max(B[1], TLL_END[1]) + 12),
  hudMkpt: hudSpotRef(B[0] - 40, B[1] + 138, B[0] + 40, B[1] + 170),
};
harmCues.pages.push(...MRM_CUES);
/**
 * EEGS gun symbology (pp. 561-564), measured off the p. 562 level figures (about 1.83 image px to a reference px) and
 * the attitude awareness arc off the p. 561 HUD picture. The funnel's half width `h` against its unstretched length `u`
 * puts a 37 ft wingspan on both edges at 600 ft at the top and 3,000 ft at the bottom.
 */
const FUNNEL: [number, number][] = [[4, 48], [10, 35], [20, 25], [38, 17], [60, 12], [85, 10], [114, 9.2]];
const FUNNEL_END = 114;
const ARC = { down: 146, r: 118 };
const TD_R = 31;
const halfSpanPx = (ft: number) => (Math.atan(WINGSPAN_FT / 2 / ft) / RAD) * DEG;
const funnelAt = (m: GunMoment, u: number) => {
  const c: [number, number] = [B[0] + m.bend * (u / FUNNEL_END) ** 2, B[1] + u * m.stretch];
  const d = [(2 * m.bend * u) / FUNNEL_END ** 2, m.stretch], len = Math.hypot(d[0], d[1]);
  const t: [number, number] = [d[0] / len, d[1] / len], across: [number, number] = [t[1], -t[0]];
  return { c, t, across };
};
const along = (p: [number, number], v: [number, number], k: number): [number, number] => [p[0] + v[0] * k, p[1] + v[1] * k];
const targetOf = (m: GunMoment): [number, number] => (Array.isArray(m.at) ? [B[0] + m.at[0], B[1] + m.at[1]] : funnelAt(m, m.at.u).c);
const polar = ([x, y]: [number, number], R: number, deg: number): [number, number] => [x + R * Math.sin(deg * RAD), y - R * Math.cos(deg * RAD)];
const arcPath = (c: [number, number], R: number, a0: number, a1: number) =>
  rel(Array.from({ length: 25 }, (_, i) => polar(c, R, a0 + ((a1 - a0) * i) / 24)), false);
/** How far the bandit's back is turned to the eye as it pulls round the turn, and its aspect before the radar gives one. */
const BANDIT_TILT = 0.6, UNLOCKED_ASPECT = -35;
/**
 * The bandit seen through the glass from behind. Its wingtips are put on a line square across the funnel, as long as its
 * wingspan looks at that range, whatever its aspect does to the rest of it.
 */
function gunTarget(m: GunMoment) {
  const [x, y] = targetOf(m), span = 2 * halfSpanPx(m.ft);
  const u = Array.isArray(m.at) ? FUNNEL_END / 2 : m.at.u, { t } = funnelAt(m, u);
  const yaw = -(m.lock?.aspect ?? UNLOCKED_ASPECT) * RAD, tilt = BANDIT_TILT;
  const wing = [Math.cos(yaw), Math.sin(yaw) * Math.sin(tilt)];
  const foreshortened = Math.hypot(wing[0], wing[1]), slope = Math.atan2(wing[1], wing[0]);
  const side = 2.4 * (span / foreshortened);
  const pose = { span: mm(span / foreshortened), yaw: +yaw.toFixed(3), tilt, roll: +(Math.atan2(t[0], t[1]) - slope).toFixed(3) };
  return worldSlot({ k: 'bandit', pose }, [rx(x - side / 2), ry(y - side / 2), mm(side), mm(side)]);
}
export function gunCue(id: string, m: GunMoment) {
  const texts: { t: string; at: [number, number]; anchor?: 'start' | 'middle' | 'end' }[] = [];
  const edge = (side: number) => rel(FUNNEL.map(([u, h]) => { const f = funnelAt(m, u); return along(f.c, f.across, side * h); }), false);
  let art = edge(-1) + edge(1);
  const arcC: [number, number] = [B[0], B[1] + ARC.down], mid = 180 - m.roll;
  art += arcPath(arcC, ARC.r, mid - 90, mid + 90) + [mid - 90, mid + 90].map(a => rel([polar(arcC, ARC.r, a), polar(arcC, ARC.r + 8, a)], false)).join('');
  const level = m.lock?.level ?? 2;
  if (level < 4) {
    const end = funnelAt(m, FUNNEL_END);
    art += [-2, -1, 0, 1, 2].map(k => rel([along(along(end.c, end.t, 32), end.across, k * 11.6), along(along(end.c, end.t, 59), end.across, k * 14.6)], false)).join('');
  }
  if (m.noRad) {
    texts.push({ t: 'NO RAD', at: r(B[0], 31), anchor: 'middle' }, { t: 'XXX', at: r(666, 323) }, { t: '000', at: r(690, 338) });
  }
  if (m.lock) {
    const nm = m.ft / 6076.1;
    texts.push(
      { t: nm >= 1 ? `F${nm.toFixed(1).padStart(5, '0')}` : `F ${String(Math.round(m.ft / 100)).padStart(3, '0')}`, at: r(666, 323) },
      { t: String(m.lock.closure).padStart(3, '0'), at: r(690, 338) },
    );
    art += radarLockArt(m);
  }
  const rounds = m.firing
    ? `<path d="${[0, 1, 2].map(i => rel([[B[0] - 2 + m.bend * 0.04 * i, B[1] + 26 + 22 * i], [B[0] - 2 + m.bend * 0.05 * i - 1, B[1] + 36 + 22 * i]], false)).join('')}" stroke="#ffd9a0" stroke-width="1.1" fill="none"/>`
    : '';
  return { id, art, texts, keepHeading: true, ...(m.empty ? {} : { scene: gunTarget(m) + rounds }) };
}
/** The radar's lock symbols: the TD arc with its range clock and aspect caret, the T-symbol, the level 5 pipper. */
function radarLockArt(m: GunMoment): string {
  let art = '';
  const level = m.lock?.level ?? 2;
  if (m.lock) {
    const target = targetOf(m), clock = Math.min(360, (m.ft / 12000) * 360);
    art += arcPath(target, TD_R, 0, clock) + rel([polar(target, TD_R, clock), polar(target, TD_R - 9, clock)], false);
    for (let a = clock + 6; a < 357; a += 14) art += arcPath(target, TD_R, a, Math.min(a + 7, 360));
    const caret = 180 - m.lock.aspect;
    art += rel([polar(target, TD_R + 1, caret), polar(target, TD_R + 8, caret - 6), polar(target, TD_R + 8, caret + 6)]);
    const pip = level === 5 ? target : undefined;
    const tee = Array.isArray(m.at) ? funnelAt(m, level === 3 ? 36 : 52) : funnelAt(m, m.at.u);
    const one = pip ? along(pip, tee.t, -24) : tee.c, nine = along(one, tee.t, level === 5 ? 50 : 40), reach = 19 + 43 * Math.min(1, m.ft / 6000);
    art += [-1, 1].map(s => rel([along(one, tee.across, s * 19), along(one, tee.across, s * reach)], false)).join('');
    art += rel([along(one, tee.across, -5), along(one, tee.across, 5)], false) + rel([along(one, tee.t, -5), along(one, tee.t, 5)], false);
    art += rel([along(nine, tee.across, -6), along(nine, tee.across, 6)], false);
    if (pip) art += ringAt(pip, 3, 16);
    if (m.firing) art += ringAt(along(target, tee.across, 9), 2, 12);
  }
  return art;
}
/** Hint boxes on the gun HUD for one moment. */
export const gunSpot = (m: GunMoment, part: 'funnel' | 'mrgs' | 'arc' | 'target' | 'range' | 'norad') => {
  const around = ([x, y]: [number, number], h: number) => hudSpotRef(x - h, y - h, x + h, y + h);
  if (part === 'funnel') return hudSpotRef(B[0] - 52 + Math.min(0, m.bend), B[1], B[0] + 52, B[1] + FUNNEL_END * m.stretch);
  if (part === 'mrgs') return around(along(funnelAt(m, FUNNEL_END).c, funnelAt(m, FUNNEL_END).t, 46), 36);
  if (part === 'arc') return hudSpotRef(B[0] - 20, B[1] + ARC.down - ARC.r - 8, B[0] + ARC.r + 10, B[1] + ARC.down + ARC.r + 8);
  if (part === 'target') return around(targetOf(m), 38);
  if (part === 'range') return hudSpotRef(660, 314, 725, 346);
  return hudSpotRef(548, 23, 602, 40);
};
/** The dogfight sight with no target, with the AIM-9's caged seeker diamond when one is selected. */
const emptySight = (id: string, seeker?: 'small' | 'hob') => {
  const cue = gunCue(id, { ...GUN_RADAR.norad, empty: true });
  return seeker ? { ...cue, art: cue.art + srmDiamond([B[0], B[1] + SRM_BORE.down * DEG], seeker) } : cue;
};
export const GUN_CUES = [
  ...Object.entries(GUN_RADAR).map(([id, m]) => gunCue(`gun-r-${id}`, m)),
  ...Object.entries(GUN_VISUAL).map(([id, m]) => gunCue(`gun-v-${id}`, m)),
  emptySight('gun-empty'), emptySight('gun-setup', 'small'), emptySight('gun-setup-x', 'hob'),
];
harmCues.pages.push(...GUN_CUES);

/**
 * CCRP cues for a laser-guided bomb (guide pp. 633, 635-637): the steering line to fly the flight path marker onto, the
 * solution cue that sits at the top of the line and falls to the marker in the last 10 seconds before release, the pull-up
 * anticipation cue under the marker, and, with the target off the bottom of the glass, the target locator line from the
 * boresight cross with its angle. The guide's figures were not traced, so the shapes and sizes are assumed; the marker is
 * taken at the level-flight position (`FPM_AT`). `sl` is the line's offset from the marker in degrees, `ttr` seconds to release.
 */
export interface CcrpCue { id: string; sl: number; ttr: number; tll?: string; /** The target designator box when the target is on the glass: degrees right of and below the boresight cross (the locator line is then not drawn). */ td?: [number, number] }
export function ccrpCue(o: CcrpCue) {
  const x = FPM_AT[0] + o.sl * DEG, top = B[1] + 14, fpmY = FPM_AT[1];
  const y = o.ttr >= 10 ? top : top + (1 - Math.max(0, o.ttr) / 10) * (fpmY - top);
  const art = rel([[x, top - 8], [x, 425]], false) + rel([[x - 9, y], [x + 9, y]], false) + rel([[FPM_AT[0] + 16, fpmY + 46], [FPM_AT[0] + 34, fpmY + 46]], false) +
    (o.tll && !o.td ? rel([B, [B[0], B[1] + 86]], false) : '') +
    (o.td ? rel([[B[0] + o.td[0] * DEG - 8, B[1] + o.td[1] * DEG - 8], [B[0] + o.td[0] * DEG + 8, B[1] + o.td[1] * DEG - 8], [B[0] + o.td[0] * DEG + 8, B[1] + o.td[1] * DEG + 8], [B[0] + o.td[0] * DEG - 8, B[1] + o.td[1] * DEG + 8]]) : '');
  const marks = [
    mark('line', x, 11, top - 8, 424), mark('solution', x, 11, y - 11, y + 11), mark('puac', FPM_AT[0] + 25, 11, fpmY + 36, fpmY + 56),
    ...(o.td ? [around('td', [B[0] + o.td[0] * DEG, B[1] + o.td[1] * DEG], 19)] : o.tll ? [mark('tll', B[0] + 5, 20, B[1] + 4, B[1] + 94)] : []),
  ];
  return { id: o.id, art, marks, texts: o.tll && !o.td ? [{ t: o.tll, at: r(B[0] + 8, B[1] + 90), anchor: 'start' as const }] : [], keepHeading: true };
}
export const CCRP_CUES = [
  ccrpCue({ id: 'ccrp-off', sl: 2.4, ttr: 40, tll: '20' }),
  ccrpCue({ id: 'ccrp-on', sl: 0, ttr: 20, tll: '20' }),
  ccrpCue({ id: 'ccrp-fall', sl: 0, ttr: 10, tll: '20' }),
  // Carriers for the playbacks, whose frames are drawn over them.
  ccrpCue({ id: 'ccrp-steer', sl: 2.4, ttr: 34, tll: '20' }),
  ccrpCue({ id: 'ccrp-run', sl: 0, ttr: 10, tll: '20' }),
];
harmCues.pages.push(...CCRP_CUES);
/**
 * CCIP cues for an unguided bomb (guide pp. 623-626): the bomb fall line down from the flight path marker, the pipper on it
 * (a ring with a dot) where the bomb would land, and the pull-up anticipation cue under the marker. With the impact point below
 * the glass the pipper is not drawn and a short time delay cue crosses the line instead. The guide's figures were not traced, so
 * the shapes and sizes are assumed. `pip` is the pipper's distance below the marker in HUD px; `target` the same for the target
 * seen through the glass, drawn as a dark block, when it is in view.
 */
export interface CcipCue { id: string; pip: number; target?: number; tdc?: boolean }
export function ccipCue(o: CcipCue) {
  const [x, y0] = FPM_AT, pipY = y0 + o.pip;
  const art = rel([[x, y0 + 8], [x, o.tdc ? 424 : pipY - 7]], false) + rel([[x + 16, y0 + 46], [x + 34, y0 + 46]], false) +
    (o.tdc ? rel([[x - 8, 410], [x + 8, 410]], false) : ringAt([x, pipY], 6, 24) + ringAt([x, pipY], 1.1, 10));
  const scene = o.target === undefined ? undefined
    : `<path d="${rel([[x - 9, y0 + o.target - 4], [x + 9, y0 + o.target - 4], [x + 9, y0 + o.target + 4], [x - 9, y0 + o.target + 4]])}" fill="#2a303b" stroke="none"/>`;
  const marks = [mark('bfl', x, 6, y0 + 8, o.tdc ? 424 : pipY - 7), o.tdc ? mark('tdc', x, 10, 404, 416) : around('pipper', [x, pipY], 10), mark('puac', x + 25, 11, y0 + 36, y0 + 56)];
  return { id: o.id, art, marks, texts: [], keepHeading: true, ...(scene ? { scene } : {}) };
}
export const CCIP_CUES = [
  ccipCue({ id: 'ccip-tdc', pip: 0, tdc: true }),
  ccipCue({ id: 'ccip-short', pip: 150, target: 70 }),
  ccipCue({ id: 'ccip-on', pip: 110, target: 110 }),
  ccipCue({ id: 'ccip-run', pip: 150, target: 70 }),
];
harmCues.pages.push(...CCIP_CUES);
/**
 * CCIP cues for rockets (guide pp. 615-616): the pipper, with a line over it inside 8,000 ft of slant range. `pip` is the
 * pipper's distance below the flight path marker in HUD px.
 */
export function rocketCue(o: { id: string; pip: number; inRange?: boolean }) {
  const [x, y0] = FPM_AT, pipY = y0 + o.pip;
  const art = ringAt([x, pipY], 9, 24) + ringAt([x, pipY], 1.1, 10) + (o.inRange ? rel([[x - 9, pipY - 13], [x + 9, pipY - 13]], false) : '');
  const marks = [around('pipper', [x, pipY], 10), ...(o.inRange ? [mark('inrange', x, 11, pipY - 17, pipY - 10)] : [])];
  return { id: o.id, art, marks, texts: [], keepHeading: true };
}
// The carrier for the flown frames, which are drawn over it.
export const ROCKET_CUES = [rocketCue({ id: 'rocket-run', pip: 40, inRange: true })];
harmCues.pages.push(...ROCKET_CUES);
/**
 * Pop-up attack cues (guide pp. 343-346, 349): the pull-up point circle, the offset aimpoint triangle that marks the pull-down point,
 * and the target designator box over the target, each `[right of, below the boresight cross]` in degrees. Sizes and shapes are assumed.
 */
export interface PopCue { id: string; /** The reference or initial point's diamond. */ rp?: [number, number]; pup?: [number, number]; /** The pull-up point circle is off the glass: drawn on its edge with a cross over it. */ pupEdge?: boolean; oa?: [number, number]; td?: [number, number]; /** The steering line, degrees right of the marker, with the solution cue at `ttr` seconds to release and a locator line number `tll`. */ sl?: number; ttr?: number; tll?: string }
export function popCue(o: PopCue) {
  const at = ([az, dn]: [number, number]): [number, number] => [B[0] + az * DEG, B[1] + dn * DEG];
  const line = o.sl === undefined ? undefined : ccrpCue({ id: o.id, sl: o.sl, ttr: o.ttr ?? 40, tll: o.tll });
  const cross = (([x, y]) => rel([[x - 6, y - 6], [x + 6, y + 6]], false) + rel([[x + 6, y - 6], [x - 6, y + 6]], false))(o.pup ? at(o.pup) : [0, 0]);
  const art = (line?.art ?? '') + (o.pup ? ringAt(at(o.pup), 7, 24) + (o.pupEdge ? cross : '') : '') +
    (o.rp ? (([x, y]) => rel([[x, y - 9], [x + 9, y], [x, y + 9], [x - 9, y]]))(at(o.rp)) : '') +
    (o.oa ? (([x, y]) => rel([[x, y - 8], [x + 7, y + 5], [x - 7, y + 5]]))(at(o.oa)) : '') +
    (o.td ? (([x, y]) => rel([[x - 8, y - 8], [x + 8, y - 8], [x + 8, y + 8], [x - 8, y + 8]]))(at(o.td)) : '');
  const marks = [...(line?.marks ?? []), ...(['rp', 'pup', 'oa'] as const).flatMap(k => o[k] ? [around(k, at(o[k]), 16)] : []), ...(o.td ? [around('td', at(o.td), 19)] : [])];
  return { id: o.id, art, marks, texts: line?.texts ?? [], keepHeading: true };
}
export const POP_CUES = [
  popCue({ id: 'pop-ingress', pup: [0, 7], oa: [4, 5], sl: 1.2 }),
  popCue({ id: 'pop-pup', pup: [0, 3.74], oa: [4, 5], sl: 0.6 }),
  popCue({ id: 'pop-apex', oa: [1.5, 6.5] }),
  popCue({ id: 'pop-down', td: [0, 6.5] }),
  popCue({ id: 'pop-toss', pup: [0, 7], sl: 1.2 }),
  popCue({ id: 'pop-final', td: [0, 6.5], sl: 2.4 }),
];
harmCues.pages.push(...POP_CUES);
/**
 * JDAM cues (guide pp. 641-645): the azimuth steering line, the dynamic launch zone scale with its in-range bracket and
 * range caret, the bearing and distance to the sensor point of interest, and the target designator box when it is on the
 * glass (the boxed X at the foot of the line, as in the p. 641 figure, when it is not). Placed from the p. 641 figure;
 * the scale length (15 NM) and the bracket's ends are illustrative. `sl` is the line's offset from the marker in
 * degrees, `nm` the range, `brg` the bearing, `td` the box in degrees right of and below the boresight cross.
 */
export interface JdamCue { id: string; sl: number; nm: number; brg: number; td?: [number, number]; /** VIS before designation: no steering line or launch zone scale (p. 645). */ undesignated?: boolean; /** What is seen through the glass beyond the ground (not symbology), as SVG. */ scene?: string; /** The WCMD release cue: a bar across the steering line above the marker (p. 652). */ releaseCue?: boolean; /** The launch zone, where it is not the JDAM's; `label` rides beside the caret while it is in range. */ dlz?: { scale: number; min: number; max: number; label?: string }; /** Seconds to a held release: the solution cue falling down the line over the last 10. */ ttr?: number }
export const JDAM_DLZ = { scale: 15, min: 2, max: 4.5 };
export function jdamCue(o: JdamCue) {
  const x = FPM_AT[0] + o.sl * DEG, top = 95, bottom = 205;
  const dlz: NonNullable<JdamCue['dlz']> = o.dlz ?? JDAM_DLZ;
  const y = (nm: number) => B[1] + bottom - (Math.min(nm, dlz.scale) / dlz.scale) * (bottom - top);
  const bar = (x0: number, x1: number, at: number) => rel([[B[0] + x0, at], [B[0] + x1, at]], false);
  const foot = rel([[x - 9, 430], [x - 9, 415], [x + 9, 415], [x + 9, 430]]) + rel([[x - 6, 418], [x + 6, 427]], false) + rel([[x + 6, 418], [x - 6, 427]], false);
  const box = ([px, py]: [number, number]) => rel([[px - 8, py - 8], [px + 8, py - 8], [px + 8, py + 8], [px - 8, py + 8]]) + rel([[px - 1, py], [px + 1, py]], false);
  const td = o.td ? box([B[0] + o.td[0] * DEG, B[1] + o.td[1] * DEG]) : '';
  const cueTop = B[1] + 14, cueY = o.ttr === undefined ? undefined : FPM_AT[1] - (Math.max(0, Math.min(10, o.ttr)) / 10) * (FPM_AT[1] - cueTop);
  // Wider than the heading box it falls through.
  const solution = cueY === undefined ? '' : rel([[x - 24, cueY], [x + 24, cueY]], false);
  const art = o.undesignated ? td : rel([[x, B[1] - 45], [x, o.td ? 430 : 415]], false) + (td || foot) +
    rel([[B[0] + 107, y(dlz.max)], [B[0] + 97, y(dlz.max)], [B[0] + 97, y(dlz.min)], [B[0] + 107, y(dlz.min)]], false) +
    bar(97, 108, B[1] + top) + bar(97, 108, B[1] + bottom) + (o.releaseCue ? rel([[x - 8, FPM_AT[1] - 24], [x + 8, FPM_AT[1] - 24]], false) : '') + solution;
  const marks = [
    mark('bearing', B[0] + 120, 33, 358, 378),
    ...(o.td ? [around('td', [B[0] + o.td[0] * DEG, B[1] + o.td[1] * DEG], 19)] : []),
    ...(o.undesignated ? [] : [
      mark('line', x, 11, B[1] - 45, 430), mark('dlz', B[0] + 100, 15, B[1] + top - 18, B[1] + bottom + 8),
      ...(o.td ? [] : [mark('td', x, 20, 408, 434)]),
    ]),
    ...(o.releaseCue ? [mark('release', x, 13, FPM_AT[1] - 34, FPM_AT[1] - 14)] : []),
    ...(cueY === undefined ? [] : [mark('solution', x, 26, cueY - 11, cueY + 11)]),
  ];
  return {
    id: o.id, art, marks, ...(o.scene ? { scene: o.scene } : {}), texts: [
      ...(o.undesignated ? [] : [
        { t: String(dlz.scale), at: r(B[0] + 102, B[1] + top - 10), anchor: 'middle' as const },
        { t: dlz.label && o.nm >= dlz.min && o.nm <= dlz.max ? `${dlz.label}>` : '>', at: r(B[0] + 95, y(o.nm)), anchor: 'end' as const },
      ]),
      { t: `${String(Math.round(o.brg)).padStart(3, '0')} ${Math.round(o.nm)}`, at: r(665.8, 368), anchor: 'start' as const },
    ],
  };
}
// Carriers for the flown frames and the slewed box, which are drawn over them.
export const JDAM_CUES = ['jdam-run', 'jdam-vis', 'jdam-slew', 'jdam-on', 'wcmd-run', 'jsow-run'].map(id => jdamCue({ id, sl: 0, nm: 10, brg: 90, ...(id === 'jsow-run' || id === 'jdam-run' ? { ttr: 10 } : {}) }));
harmCues.pages.push(...JDAM_CUES);

/**
 * HMCS alignment cross (p. 555 figures, 440 x 1420 px, four frames): a long upright line and a shorter level one. Taken
 * onto this figure by the glass: its top arc's sag and the posts' spacing make a p. 555 pixel about 1.9 reference px, the
 * apexes coincide and the line is centred between the posts. That puts the crossing 8° below the boresight cross, the
 * level line 108 px either side and the upright from just under the boresight to the foot of the glass. The other HUD
 * symbology is not drawn in those figures (`declutter` page `blank`).
 */
export const HMCS_ALIGN_CROSS: [number, number] = [B[0], 259];
const alignCross = (): string => { const [x, y] = HMCS_ALIGN_CROSS; return rel([[x - 108, y], [x + 108, y]], false) + rel([[x, 67], [x, 453]], false); };
/**
 * ACM symbols (pp. 425-427 figures, about 1.57 reference px to a figure px, from the dogfight arc's radius): 10×60's
 * fuselage reference line from the boresight cross down through the foot of the glass; BORE's radar bore cross 85 px
 * (3.3°; the antenna looks 3° down, p. 423) under the boresight, its level arm 30 px either side, its upright from the
 * boresight cross's lower arm to 40 px below the crossing. 30×20 adds nothing to the HUD (p. 425). SLEW has a symbol of its own by p. 425, but no figure shows it, so none is drawn. NO RAD
 * goes once the radar transmits; the range and closure stay XXX and 000 until it locks (p. 425).
 */
const BORE_CROSS_Y = B[1] + 85.4;
const FRL = rel([B, [B[0], 440]], false);
const RADAR_BORE = rel([[B[0] - 30, BORE_CROSS_Y], [B[0] + 30, BORE_CROSS_Y]], false) + rel([[B[0], B[1] + 12], [B[0], BORE_CROSS_Y + 40]], false);
/** The figures' dogfight HUD has the attitude awareness arc but no gun funnel. */
const acmSight = (id: string, extra: string, noRad: boolean) => {
  const c: [number, number] = [B[0], B[1] + ARC.down];
  const arc = arcPath(c, ARC.r, 90, 270) + [90, 270].map(a => rel([polar(c, ARC.r, a), polar(c, ARC.r + 8, a)], false)).join('');
  const texts = [...(noRad ? [{ t: 'NO RAD', at: r(B[0], 31), anchor: 'middle' as const }] : []), { t: 'XXX', at: r(666, 323) }, { t: '000', at: r(690, 338) }];
  return { id, art: arc + extra, texts, keepHeading: true };
};
/**
 * ACM single-target track in DGFT: EEGS level 4 (p. 562), as no ACM lock is inside the gun's 4,000 ft. Over a target on
 * the glass the TD arc (p. 564): past 12,000 ft the arc is whole, its tick at 12 o'clock, and the Max Range Cue's two
 * parallel lines stand outside it there (the p. 564 figure's 2.5 NM arc puts its tick at 3 o'clock, against the text,
 * which is followed); the aspect caret outside; the T-symbol where the level 4 gun frames put it. A target off the glass
 * gets the FCR target locator line and angle instead (p. 406). The range and closure replace XXX and 000 (p. 564 items
 * 7-8). The sub-mode's own symbol (the fuselage reference line, the radar bore cross) goes once the radar tracks, and
 * the Max Range Cue's size and spacing are scaled off the figure; both assumed.
 */
const MAX_RANGE_CUE = { gap: 1.6, from: 4, to: 9 };
const ON_GLASS = { az: 10, up: 2, down: 15 };
/** A locator line pointing up stops at the glass's top edge over the boresight cross. */
const GLASS_TOP = 30;
const acmLockCue = (id: string, l: AcmLock) => {
  const sight = acmSight(id, '', false), ft = l.nm * 6076.1;
  const at: [number, number] = [B[0] + l.az * DEG, B[1] - l.el * DEG];
  const onGlass = Math.abs(l.az) <= ON_GLASS.az && l.el <= ON_GLASS.up && -l.el <= ON_GLASS.down;
  let art = sight.art;
  const texts = [
    { t: `F${l.nm.toFixed(1).padStart(5, '0')}`, at: r(666, 323) },
    { t: String(l.closure).padStart(3, '0'), at: r(690, 338) },
  ] as { t: string; at: [number, number]; anchor?: 'start' | 'middle' | 'end' }[];
  if (onGlass) {
    art += radarLockArt({ ft, at: [at[0] - B[0], at[1] - B[1]], stretch: GUN_RADAR.norad.stretch, bend: 0, roll: 0, g: 1, lock: { level: 4, aspect: acmAspect(l.az, l.heading), closure: l.closure } });
    if (ft > 12000) art += [-1, 1].map(s => rel([[at[0] + s * MAX_RANGE_CUE.gap, at[1] - TD_R - MAX_RANGE_CUE.from], [at[0] + s * MAX_RANGE_CUE.gap, at[1] - TD_R - MAX_RANGE_CUE.to]], false)).join('');
  } else {
    const n = Math.hypot(l.az, l.el), ux = l.az / n, uy = -l.el / n;
    const L = uy < 0 ? Math.min(91 / K, (B[1] - GLASS_TOP) / -uy) : 91 / K, end: [number, number] = [B[0] + L * ux, B[1] + L * uy];
    art += rel([B, end], false);
    const sideways = Math.abs(ux) >= 0.3;
    texts.push({ t: `F${Math.round(n)}`, at: r(end[0] + (sideways ? 6 * Math.sign(ux) : 6), end[1] + 4), anchor: sideways && ux < 0 ? 'end' : 'start' });
  }
  return { ...sight, art, texts };
};
/** Hint box on an ACM lock's TD arc, or on its locator line when the target is off the glass. */
export const hudAcmLockSpot = (sub: keyof typeof ACM_LOCKS) => {
  const l = ACM_LOCKS[sub], [x, y] = [B[0] + l.az * DEG, B[1] - l.el * DEG];
  if (Math.abs(l.az) <= ON_GLASS.az && l.el <= ON_GLASS.up && -l.el <= ON_GLASS.down) return hudSpotRef(x - TD_R - 10, y - TD_R - 12, x + TD_R + 10, y + TD_R + 10);
  return l.az < 0 ? hudSpotRef(B[0] - 120, B[1] - 14, B[0] + 4, B[1] + 14) : l.az > 0 ? hudSpotRef(B[0] - 4, B[1] - 14, B[0] + 120, B[1] + 14) : hudSpotRef(B[0] - 10, GLASS_TOP - 6, B[0] + 40, B[1] + 4);
};
export const HUD_ACM_RANGE_SPOT = hudSpotRef(655, 314, 725, 346);
export const ACM_CUES = [
  acmSight('acm-norad', '', true), acmSight('acm-20', '', false), acmSight('acm-60', FRL, false), acmSight('acm-bore', RADAR_BORE, false), acmSight('acm-slew', '', false),
  ...(Object.entries(ACM_LOCKS) as [keyof typeof ACM_LOCKS, AcmLock][]).map(([sub, l]) => acmLockCue(`acm-stt-${sub}`, l)),
];
export const HMCS_ALIGN_CUES = [{ id: 'hmcs-align', art: alignCross(), texts: [], keepHeading: true }];
harmCues.pages.push(...ACM_CUES, ...HMCS_ALIGN_CUES);
/** Hint boxes on the ACM and alignment symbols. */
export const HUD_ACM_SPOTS = {
  frl: hudSpotRef(B[0] - 14, B[1], B[0] + 14, 432),
  boreCross: hudSpotRef(B[0] - 40, B[1] + 10, B[0] + 40, BORE_CROSS_Y + 48),
  noRad: hudSpotRef(548, 23, 602, 40),
  alignCross: hudSpotRef(HMCS_ALIGN_CROSS[0] - 116, 60, HMCS_ALIGN_CROSS[0] + 116, 432),
};
const MODES = ['NAV', 'CCIP', 'CCRP', 'DTOS', 'LADD', 'MAN', 'VIS', 'PRE', 'BORE', 'STRF', 'HARM', 'HTS', 'AAM', 'MSL', 'DGFT', 'MRM', 'SRM', 'HOB', 'EEGS', 'JETT', 'VRPCRP', 'VIPCRP'];
const num = (id: string, name: string, unit: string, rest: number, range: [number, number, number], description: string) =>
  ({ id, name, type: 'display' as const, unit, rest, range, description, source: src });
const word = (id: string, name: string, pages: { id: string; label: string }[], restPage: string, description: string) =>
  ({ id, name, type: 'display' as const, pages, restPage, description, source: src });
const P = (...ws: string[]) => ws.map(w => ({ id: w.toLowerCase(), label: w }));

export const hud: PanelSpec = {
  id: 'hud',
  title: 'Head-up display (HUD)',
  canvas: [mm(1152 - 2 * X0 + 1), mm(450)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 90,
    image: 'p. 90 HUD figure (1152 x 665 JPEG), cropped to x 290–862, y 0–450',
    rectify: 'none: the pilot\'s view; the symbology is square-on',
    pxPerMm: PX,
    scale: 'Measured against the ICP in the same image: COM 1 and A-G are 324.6 px apart there and 108.4 mm apart on the ICP drawing, so 3.0 px/mm at the base of the HUD. The combiner sits a little further from the eye than the ICP, so the frame may be drawn a few per cent large. The symbology keeps its own angular scale (25.9 px a degree).',
    shown: {
      screen: 'on', 'fpm-azimuth': '-0.35', 'fpm-elevation': '-3.42', pitch: '3.74', roll: '-0.85', 'steering-cue': '-1.24', steering: '0',
      'steerpoint-azimuth': '-1.62', 'steerpoint-elevation': '-7.63', velocity: '350', altitude: '8360', heading: '197', 'velocity-mode': 'c',
      g: '1.1', 'master-arm': 'arm', mach: '0.61', 'max-g': '5.7', 'master-mode': 'nav', 'bullseye-bearing': '324', 'bullseye-range': '53',
      'radar-alt': '7040', alow: '1500', 'slant-range-source': 'b', 'slant-range': '19.5', ttg: '175', 'steerpoint-distance': '19', steerpoint: '4',
    },
    unresolved: [
      'TDOA notice (pp. 542-543): placed as both HUD images show it (centred under the boresight, 89 px below). The left-turn form <--TDOA is not pictured; it is drawn as the mirror of TDOA-->, the arrow before the word.',
      'Datalink cues (pp. 477, 481, 483): the PDLT octagon, the dashed locator line and its D angle are drawn in the datalink procedures\' scene; the line\'s length (90 px) is not given and is drawn as the FCR one. The MKPT/DATA notice is placed as the pp. 481 and 483 HUD images show it (centred, 147 and 161 px under the boresight).',
      'The FUEL, FUEL 018 and TRP FUEL messages are placed from the description on pp. 92 and 118 and the p. 118 photograph, not traced: the status text takes the bullseye field’s place and the warning is placed in the middle of the glass; its flash rate is assumed (the same as the DED’s).',
      'The symbology is drawn green over a desaturated blue sky, standing in for the outside view through the combiner.',
      'HMCS alignment cross (p. 555) and ACM symbols (pp. 425-427): measured off cockpit photographs and taken onto this figure by the glass and the dogfight arc, so their sizes may be a few per cent off. SLEW\'s HUD symbology is not shown in the guide; none is drawn.',
      'ACM lock (acm-stt-*): the gun funnel is left off, as on the ACM frames; the Max Range Cue\'s size is scaled off the p. 564 figure, its tick put at 12 o\'clock by the text rather than the figure; the fuselage reference line and radar bore cross are taken off once the radar tracks; and a target outside the glass gets the FCR target locator line. All assumed.',
      'The gear-down AoA bracket and 2.5° line are measured off the p. 152 figure. The guide labels the bracket\'s ends 11° and 15° AoA; the bracket is drawn shorter than 4° of the attitude scale, as the figure shows it, and moves about the flight path marker in proportion.',
      'Only the NAV symbology in the guide\'s figure is drawn. Not built yet: the vertical velocity scale and bank angle indicator (Scales switch VV/VAH), the ground-track triangle (velocity in GND SPD), the DED and PFL repeaters, the manual bombing reticles, the X over a symbol outside the field of view, flashing fields, the zenith and nadir symbols, and the weapon symbology of other master modes.',
      'The guide says every 500 ft altitude mark carries a label, and the p. 109 figure shows 23,5 and 22,5 either side of 23,030; the p. 90 figure shows only 09,0 and 08,0, its 8,5 sitting against the readout box. Labels are drawn every 500 ft, a band 16 px either side of the pointer hiding the one against the box (assumed). Velocity labels are drawn every 50 kt: the p. 90 figure shows 30 and 40 with 350 under the readout box, and the p. 109 figure 35 and 25 either side of 300. Labels are hidden in a band 16 px either side of the pointer, so one against the box does not show, and beyond 57 px, so none shows cut at the window edge in the states drawn (assumed; mid-way a label can show part-cut at a band edge).',
      'Tape windows (velocity and altitude ±60 px, heading ±36 px) are taken from the ticks the figure shows; heading labels are hidden within 23 px of the lubber line, under and beside the readout box, as the figure hides the 20 (14 px right of it) and shows the 19 (33 px left).',
      'The attitude bars turn with roll about the flight path marker and are caged to it in azimuth (guide); the roll caret is drawn turning with the bars, and the steering cue rides with the marker without turning. The figure\'s 0.85° bank is too small to check either.',
      'Field order and alignment: the bullseye field is drawn as bearing then range (324 053); the radar altitude and ALOW values are right-aligned, other fields left-aligned. The fuel and home bingo messages that replace the bullseye field are not drawn.',
      'The HUD lettering is set in a fixed-width face at the measured 7.9 px pitch; the sim\'s decimal point is narrower in some fields (0.61, 5.7).',
      'The combiner frame is the two posts and the glass top edge as seen from the seat, made symmetric; the housing at the base of the glass is not named in the guide and is drawn as an outline.',
      'CRUS TOS (p. 109): the speed caret is measured off the figure (an open caret right of the velocity ticks, 285 kt against 300 on the scale) and the ETA is printed HHMMSS where the time to go was, left-aligned as the figure shows it. The guide does not say which speed the caret reads when the scale is calibrated rather than ground speed; it is driven in the scale\'s own units. Beyond the scale\'s window the caret is clipped (whether it pegs at the edge is not shown).',
      'Cold and dark, the HUD is blank; pick "On" in the Instruments list (or a procedure turns it on).',
    ],
  },
  plate: [
    { d: abs([...arc(302, 850, 52), [840.5, 445], [311.5, 445]]) },
  ],
  engraving: [
    { kind: 'path', pen: 'heavy', d: abs(LEFT_POST) },
    { kind: 'path', pen: 'heavy', d: abs(RIGHT_POST) },
    { kind: 'path', pen: 'medium', d: abs([[381, 432], [771, 432]], false) },
    // Housing at the base of the glass: 551–601 wide from y 386, domed top to y 374.
    { kind: 'path', pen: 'medium', d: path(`M${551 - X0} 432V386Q${551 - X0} 382 ${556 - X0} 382Q${576 - X0} 368 ${596 - X0} 382Q${601 - X0} 382 ${601 - X0} 386V432`) },
  ],
  placements: [
    {
      component: 'hud', at: pt(B[0] - X0, B[1]), hud: {
        glass: rel(GLASS),
        font: hudFont, deg: mm(25.9),
        boresight: { arm: mm(12) },
        fpm: { r: mm(6), wing: mm(23), tail: mm(15) },
        ladder: { gap: mm(23.5), length: mm(37.5), tick: mm(7), dash: [mm(9.5), mm(4.5)], labelInset: mm(2.5), labelDrop: [mm(7.9), mm(5.3)], horizon: mm(224) },
        steering: { r: mm(4.5), line: mm(21.6) },
        diamond: mm(6.5),
        velocity, altitude, heading,
        velocityMode: r(462.5, 200),
        roll: { centre: r(575, 284.5), r: [mm(67), mm(75), mm(80)], ticks: [-45, -30, -20, -10, 0, 10, 20, 30, 45], longAt: [-45, -30, 30, 45], caret: [mm(76), mm(87.5), mm(11)] },
        fields: [
          { indicator: 'g', at: r(468.7, 135.8), anchor: 'middle', format: { decimals: 1 } },
          { indicator: 'soi', at: r(451.8, 121.8) },
          { indicator: 'master-arm', at: r(456.7, 275.4) },
          { indicator: 'laser', at: r(492, 275.4) },
          { indicator: 'mach', at: r(456.7, 290), format: { decimals: 2 } },
          { indicator: 'max-g', at: r(440, 304.6), format: { decimals: 1 } },
          { indicator: 'align', at: r(440, 304.6) },
          { indicator: 'master-mode', at: r(440, 319) },
          { indicator: 'fuel-warn', at: r(575, 255), anchor: 'middle', blink: true },
          { indicator: 'bullseye-bearing', at: r(422.5, 333.3), format: { pad: 3 } },
          { indicator: 'bullseye-range', at: r(463.7, 333.3), format: { pad: 3 } },
          { indicator: 'radar-alt', at: r(718, 287.5), anchor: 'end', format: { comma: true, round: 10 }, prefix: { text: 'R', at: r(665.8, 286.5) } },
          { indicator: 'alow', at: r(721, 306.7), anchor: 'end', prefix: { text: 'AL', at: r(665.8, 306.7) } },
          { indicator: 'slant-range-source', at: r(665.8, 321.7) },
          { indicator: 'slant-range', at: r(673.7, 321.7), format: { pad: 3, decimals: 1 } },
          { indicator: 'ttg', at: r(665.8, 336.7), format: { clock: true, pad: 3 }, when: { indicator: 'tos', pages: ['off'] } },
          { indicator: 'eta', at: r(665.8, 336.7), format: { time: true }, when: { indicator: 'tos', pages: ['on'] } },
          { indicator: 'steerpoint-distance', at: r(665.8, 352.5), format: { pad: 3 }, prefix: { text: '>', at: r(689.5, 352.5) } },
          { indicator: 'steerpoint', at: r(697.4, 352.5), format: { pad: 3 } },
        ],
        boxes: [box(674, 280, 719, 296.7)],
        // Measured on the p. 152 "on final" figure, which is this HUD at about 1.1 times the p. 90 scale.
        approach: { line: 2.5, dash: [mm(9.5), mm(4.5)], reach: mm(52), bracket: { left: mm(30), height: mm(52), tick: mm(10), top: 11, bottom: 15 } },
        // Measured on the p. 248 figure, which is this HUD at about 1.16 times the p. 90 scale.
        ils: { bar: mm(39), r: mm(4.5), tick: mm(9), legend: r(456.7, 275.4) },
        declutter: 'declutter',
        navData: 'nav-data',
        fuelStatus: { id: 'fuel-status', at: r(422.5, 333.3) },
        bullseye: 'bullseye',
        speedCaret: { mode: 'tos', indicator: 'tos-speed', art: TOS_CARET },
        cues: harmCues,
        ground: { id: 'ground', pages: { none: '', strike: '', airfield: airfieldGround(), takeoff: takeoffGround({ u: TAKEOFF.start, eye: TAKEOFF.eye, pitch: TAKEOFF.pitchOnGround }) } },
      },
    },
  ],
  controls: [],
  indicators: [
    word('ground', 'Outside view', [{ id: 'none', label: '(sky only)' }, { id: 'airfield', label: 'Abu al-Duhur ahead' }, { id: 'strike', label: 'Open country: fields, roads, trees and a village (unguided bomb procedures)' }, { id: 'takeoff', label: 'Batumi runway 13 (takeoff and approaches)' }], 'none', 'What is seen through the glass behind the symbology: only sky and a plain ground, or, in the markpoint procedures, the air base 4 NM ahead, drawn from its map data.'),
    word('gear-cues', 'Gear-down symbols', [{ id: 'none', label: '(gear up)' }, { id: 'down', label: 'Gear down: AoA bracket and 2.5° line' }], 'none', 'With the landing gear down: a dashed line 2.5° below the horizon, the approach glide path reference, and the AoA bracket beside the flight path marker.'),
    num('aoa', 'Angle of attack (bracket)', '°', 12, [0, 25, 0.1], 'The AoA bracket beside the flight path marker, with the gear down: the marker is level with its top at 11° angle of attack and with its foot at 15°.'),
    word('ils-cues', 'ILS symbols', [{ id: 'none', label: '(none)' }, { id: 'mode', label: 'ILS legend only' }, { id: 'loc', label: 'Localizer only' }, { id: 'on', label: 'Localizer and glideslope' }], 'none', 'In a PLS mode with the ILS tuned: the localizer (upright) and glideslope (level) deviation bars and the command steering circle about the flight path marker. The circle has its tick only with a glideslope signal (p. 248).'),
    num('ils-localizer', 'Localizer deviation bar', '°', 0, [-3, 3, 0.01], 'How far the upright bar stands left or right of the flight path marker on the glass: toward the runway centreline.'),
    num('ils-glideslope', 'Glideslope deviation bar', '°', 0, [-3, 3, 0.01], 'How far the level bar stands above or below the flight path marker on the glass: above it, the jet is below the glideslope.'),
    num('ils-steer-x', 'Command steering (left/right)', '°', 0, [-3, 3, 0.01], 'Bank toward the command steering circle until it sits on the flight path marker.'),
    num('ils-steer-y', 'Command steering (up/down)', '°', 0, [-3, 3, 0.01], 'Bring the flight path marker up or down to the command steering circle with the throttle.'),
    word('fuel-status', 'Fuel message', [{ id: 'none', label: '(bullseye shows)' }, { id: 'fuel', label: 'FUEL' }, { id: 'fuel-home', label: 'FUEL 018' }, { id: 'trp', label: 'TRP FUEL' }], 'none', 'The fuel and home bingo status (p. 92), in the place of the bullseye bearing and range at the bottom left of the HUD: FUEL when the total fuel is below the bingo setting, FUEL and the fuel expected over the home point in hundreds of pounds (018 here) when it is below its limit, and TRP FUEL when fuel is trapped in an external tank.'),
    word('bullseye', 'Bullseye readout', [{ id: 'on', label: 'Shown: bullseye on' }, { id: 'off', label: 'Removed: bullseye off' }], 'on', 'The ownship\'s bearing and range from the bullseye at the bottom left (p. 357), shown only while bullseye is switched on at the BULL DED page (MISC, 8).'),
    word('fuel-warn', 'Flashing FUEL warning', [{ id: 'none', label: '' }, { id: 'on', label: 'FUEL' }], 'none', 'The FUEL warning that flashes in the centre of the HUD with the voice call “Bingo… bingo” when fuel falls below the bingo setting. WARN RESET on the ICP clears it (p. 118). It flashes here, and stays steady under reduced motion.'),
    word('nav-data', 'Steerpoint symbols', [{ id: 'shown', label: 'Shown' }, { id: 'hidden', label: 'Removed: no navigation data' }], 'shown', 'The steerpoint diamond, steering cue, distance, slant range and time to go. They are removed while the INS is aligning in flight, when it gives no navigation data.'),
    word('declutter', 'Gun declutter', [{ id: 'none', label: '(full symbology)' }, { id: 'gun', label: 'Dogfight / gun: decluttered' }, { id: 'blank', label: 'Weapon and alignment cues only' }], 'none', 'Blank: only the cues (the HMCS alignment cross, p. 555) are drawn. In the dogfight and gun modes the attitude bars, horizon line and roll indicator give way to the attitude awareness arc (p. 561). This view also drops the flight path marker, steerpoint, heading scale and lower-right fields, as the p. 561 pictures show.'),
    word('screen', 'HUD', [{ id: 'on', label: 'On' }, { id: 'off', label: 'Off' }], 'off', 'The HUD picture. Cold and dark it is blank.'),
    num('fpm-azimuth', 'Flight path marker (left/right)', '°', -0.35, [-10, 10, 0.1], 'Flight path marker: the aircraft\'s inertial velocity vector, a circle with wings at 3 and 9 o\'clock and a tail at 12. Its offset left or right of the boresight cross, in degrees (drift); the attitude bars slide sideways with it.'),
    num('fpm-elevation', 'Flight path marker (up/down)', '°', -3.42, [-20, 5, 0.1], 'The flight path marker\'s height above (+) or below (−) the boresight cross, in degrees; below it by about the angle of attack.'),
    num('pitch', 'Pitch (attitude bars)', '°', 3.74, [-90, 90, 0.5], 'The attitude bars (horizon line and pitch ladder, every 5°, every 10° past 60°): pitch is read at the boresight cross, the climb or dive angle at the flight path marker. Climb bars are solid, dive bars dashed; each has a tick pointing to the horizon. The bars are caged to the flight path marker in azimuth, so they slide sideways with drift, and turn with bank about the marker.'),
    num('roll', 'Bank', '°', -0.85, [-180, 180, 1], 'Bank angle, right wing down positive: the attitude bars turn about the flight path marker, and the roll indicator\'s caret moves along its arc (marks at 0, 10, 20, 30 and 45°).'),
    num('steering-cue', 'Great circle steering cue (position)', '°', -1.24, [-10, 10, 0.1], 'Great circle steering cue: lateral steering to the selected steerpoint. Its offset from the flight path marker, in degrees.'),
    num('steering', 'Great circle steering cue (line)', '°', 0, [-180, 180, 1], 'The line from the steering cue shows the steerpoint\'s relative bearing from the nose: 12 o\'clock ahead, 3 or 9 o\'clock 90° right or left, 6 o\'clock behind.'),
    num('steerpoint-azimuth', 'Steerpoint diamond (left/right)', '°', -1.62, [-15, 15, 0.1], 'Steerpoint diamond: where the selected steerpoint is, in position and altitude. Degrees left or right of the boresight cross.'),
    num('steerpoint-elevation', 'Steerpoint diamond (up/down)', '°', -7.63, [-25, 10, 0.1], 'The steerpoint diamond\'s height above (+) or below (−) the boresight cross, in degrees.'),
    num('velocity', 'Velocity', 'kt', 350, [0, 900, 1], 'Velocity scale and readout, 60–900 kt (0 below 60 kt CAS); a long mark every 50 kt, a short one every 10 kt.'),
    word('velocity-mode', 'Velocity type', P('C', 'T', 'G'), 'c', 'Letter by the velocity scale: C calibrated, T true, G ground speed (Velocity switch on the HUD control panel).'),
    num('altitude', 'Altitude', 'ft', 8360, [0, 60000, 10], 'Altitude scale and readout to the nearest 10 ft; a long mark every 500 ft, a short one every 100 ft.'),
    num('heading', 'Heading', '°', 197, [0, 359, 1], 'Heading scale (magnetic) with its lubber line above and the readout below; a long mark every 10°, a short one every 5°.'),
    num('g', 'G', 'g', 1.1, [-9.9, 9.9, 0.1], 'Current load factor, to a tenth of a g.'),
    word('soi', 'Sensor of interest marker', [{ id: 'off', label: '' }, { id: 'on', label: '*' }], 'off', 'An asterisk above the G readout while the HUD is the sensor of interest (p. 663 shows it). Blank when another display, such as the HAD, is the SOI.'),
    num('harm-asl', 'Azimuth steering line (position)', '°', 0, [-10, 10, 0.1], 'The azimuth steering line of the HARM launch cues: its offset from the boresight is how far you must turn to be on bearing to the target. Aligned through the flight path marker when on bearing (p. 663).'),
    word('master-arm', 'Master arm status', [{ id: 'none', label: '(blank)' }, { id: 'arm', label: 'ARM' }, { id: 'sim', label: 'SIM' }], 'arm', 'MASTER ARM switch: ARM, SIM (simulate) or blank (OFF).'),
    word('laser', 'Laser status', [{ id: 'none', label: '(blank)' }, { id: 'l', label: 'L' }, { id: 'p', label: 'P' }, { id: 't', label: 'T' }], 'none', 'LASER ARM switch at ARM and the targeting pod laser ready to fire in CMBT mode: L, to the right of the master arm status (p. 511); P instead while the IR pointer is enabled (p. 516); T with the training laser used in air-to-air mode (p. 521).'),
    num('mach', 'Mach', 'M', 0.61, [0, 2.2, 0.01], 'Mach number to the hundredth.'),
    num('max-g', 'Maximum G', 'g', 5.7, [-9.9, 9.9, 0.1], 'Highest load factor of the flight; WARN RESET on the ICP resets it to 1.0.'),
    word('align', 'INS alignment cue', [{ id: 'none', label: '(blank)' }, { id: 'align', label: 'ALIGN' }, { id: 'stby', label: 'STBY' }, { id: 'man', label: 'MAN' }, { id: 'nav', label: 'NAV' }], 'none', 'In the place of the maximum G readout while the INS aligns, and gone once the INS knob is in NAV. On the ground: ALIGN, steady once the alignment is usable and flashing once it is complete. In flight: STBY until true heading is attained, then ALIGN with GPS or MAN without it, and NAV when the alignment is complete (pp. 171, 177, 178). While a cue shows, the maximum G is not drawn.'),
    word('harm-cues', 'HARM launch cues', [{ id: 'none', label: '(none)' }, { id: 'amz', label: 'AMZ: loft cues, launch scale, FOV box steady' }, { id: 'mmz', label: 'MMZ: FOV box flashing, in range' }, { id: 'aa-tll', label: 'A-A: target locator line toward a bugged target outside the HUD' }, { id: 'aa-td', label: 'A-A: target designator box on the bugged target' }, ...MRM_CUES.map(c => ({ id: c.id, label: `AIM-120: ${c.id.slice(4)}` })), ...GUN_CUES.map(c => ({ id: c.id, label: `EEGS gun: ${c.id.slice(4)} (funnel, attitude awareness arc${c.id.startsWith('gun-r-') ? ', radar symbols' : ''})` })),  ...CCRP_CUES.map(c => ({ id: c.id, label: `CCRP: ${c.id.slice(5)} (steering line, solution cue, target locator line)` })), ...TGP_CUES.map(c => ({ id: c.id, label: ({ mask: 'TGP mask warning: MASK TGP', tisl: 'TGP laser spot track: TISL box on the detected spot', 'ptr-fire': 'TGP IR pointer firing: flashing P' } as Record<string, string>)[c.id] })), ...ROCKET_CUES.map(c => ({ id: c.id, label: 'Rockets CCIP: pipper and in-range cue' })), ...CCIP_CUES.map(c => ({ id: c.id, label: `CCIP: ${c.id.slice(5)} (bomb fall line, pipper, pull-up anticipation cue)` })), ...POP_CUES.map(c => ({ id: c.id, label: `Pop-up: ${c.id.slice(4)} (pull-up point circle, offset aimpoint triangle, target designator box)` })), ...JDAM_CUES.map(c => ({ id: c.id, label: `JDAM: ${c.id.slice(5)} (steering line, launch zone scale, bearing and distance, target designator box)` })), ...MARK_CUES.map(c => ({ id: c.id, label: `Mark cue: ${c.id.slice(5)} (caged to the flight path marker, slewed, or on the ground point)` })), { id: 'fix-on', label: 'Position fix: steerpoint diamond slewed onto the landmark (no cue)' },
      ...ACM_CUES.map(c => ({ id: c.id, label: ({ 'acm-norad': 'ACM: NO RAD', 'acm-20': 'ACM 30×20 transmitting (no unique symbol)', 'acm-60': 'ACM 10×60: fuselage reference line', 'acm-bore': 'ACM BORE: radar bore cross', 'acm-slew': 'ACM SLEW transmitting', 'acm-stt-20': 'ACM 30×20 lock: TD arc on the bandit, max range cue, F002.5', 'acm-stt-60': 'ACM 10×60 lock: target locator line up to the bandit, F002.5', 'acm-stt-bore': 'ACM BORE lock: TD arc on the bandit, max range cue, F004.0', 'acm-stt-slew': 'ACM SLEW lock: target locator line left to the bandit, F004.0' } as Record<string, string>)[c.id] })), { id: 'hmcs-align', label: 'HMCS alignment cross' }, ...DL_CUES.map(c => ({ id: c.id, label: ({ 'hud-dl-nav': 'Datalink: no PDLT', 'hud-dl-pdlt': 'Datalink: PDLT outside the HUD, dashed target locator line and D angle', 'hud-dl-pdlt-turn': 'Datalink: turning toward the PDLT, the locator line and a smaller D angle', 'hud-dl-pdlt-in': 'Datalink: PDLT octagon over the track, its altitude below', 'hud-dl-mkpt': 'Datalink: MKPT501 DATA (markpoint received)', 'hud-dl-sead': 'Datalink: MKPT107 DATA (SEAD target received)' } as Record<string, string>)[c.id] })), { id: 'tdoa', label: 'TDOA ranging: TDOA notice' }, { id: 'tdoa-r', label: 'TDOA ranging: TDOA--> (turn right toward the TDOA target)' }, { id: 'tdoa-l', label: 'TDOA ranging: <--TDOA (turn left toward the TDOA target)' }], 'none', 'Weapon and target cues. Mark cue (markpoint HUD sensor option, guide pp. 221-222): a small ring on the ground point it marks, or inside the flight path marker while caged. Air-to-air: the target designator box over the FCR target of interest, with its altitude below, or, when it is outside the HUD, the target locator line from the boresight cross toward it and the angle off the nose (pp. 405-406). Datalink (pp. 477, 481, 483): the octagon over the primary datalink track (PDLT) designated on the HSD, with its altitude; outside the HUD a dashed locator line toward it and its angle off the nose, prefixed D; MKPT and the steerpoint number over DATA when a markpoint or SEAD target is received. AGM-88: the POS launch cues (pp. 663-664): the azimuth steering line, the minimum and maximum loft ticks on it, the HARM launch scale (HLS) staple on the right with a caret for the present range and the loft angle needed (an A prefix inside the missile maneuver zone), the release altitude under it, and the FOV box, which flashes when the missile is in range and the weapon release button is hot. TDOA ranging (pp. 542-543): TDOA in the centre of the HUD once ranging starts (master) or a TDOA message is received (slave), with an arrow (TDOA--> or <--TDOA) showing which way to turn while the TDOA target is outside the HTS pod\'s field of regard; WARN RESET on the ICP removes it.'),
    word('master-mode', 'Master mode', [...P(...MODES), { id: 'mrm4', label: '4 MRM' }, { id: 'mrm3', label: '3 MRM' }, { id: 'mrm2', label: '2 MRM' }, { id: 'mrm1', label: '1 MRM' }, { id: 'srm2', label: '2 SRM' }, { id: 'srm1', label: '1 SRM' }], 'nav', 'Master mode, air-to-air missile type or air-to-ground submode.'),
    num('bullseye-bearing', 'Bullseye bearing', '°', 324, [0, 359, 1], 'Ownship bearing from the bullseye, when bullseye is on and no fuel message shows.'),
    num('bullseye-range', 'Bullseye range', 'NM', 53, [0, 999, 1], 'Ownship range from the bullseye, nautical miles.'),
    num('radar-alt', 'Radar altitude', 'ft', 7040, [0, 50000, 10], 'Radar altitude to the nearest 10 ft, boxed with R; blank when the radar altimeter is in standby or not transmitting.'),
    num('alow', 'ALOW setting', 'ft', 1500, [0, 50000, 10], 'CARA ALOW setting (AL); flashes, with a voice alert, below it.'),
    word('slant-range-source', 'Slant range source', P('F', 'L', 'T', 'P', 'B', 'R', 'M'), 'b', 'How the slant range is found: F radar, L laser, T targeting pod, P terrain referenced, B barometric to the steerpoint, R radar altimeter, M manual.'),
    num('slant-range', 'Slant range', 'NM', 19.5, [0, 999.9, 0.1], 'Straight-line range to the target or steerpoint, to a tenth of a nautical mile.'),
    num('ttg', 'Time to go', 's', 175, [0, 5999, 1], 'Time to the selected steerpoint at the present ground speed, minutes and seconds.'),
    word('tos', 'CRUS TOS mode', [{ id: 'off', label: 'Off: time to go shows' }, { id: 'on', label: 'On: speed caret and ETA' }], 'off', 'With CRUS TOS enabled on the DED (p. 109): a speed caret on the velocity scale at the speed needed to arrive over the next steerpoint with a time over steerpoint on time, and that steerpoint\'s estimated time of arrival in place of the time to go. The caret is removed with the gear down.'),
    num('tos-speed', 'TOS speed caret', 'kt', 300, [0, 900, 1], 'The speed caret beside the velocity scale, read against the scale: below the pointer, slow down; above it, speed up; on it, on time.'),
    num('eta', 'Estimated time of arrival', 's', 36000, [0, 86399, 1], 'With CRUS TOS on: the estimated time of arrival over the next steerpoint with a time over steerpoint, at the present ground speed, as HHMMSS (system time), in place of the time to go.'),
    num('steerpoint-distance', 'Distance to steerpoint', 'NM', 19, [0, 999, 1], 'Distance to the selected steerpoint, whole nautical miles (left of the chevron).'),
    num('steerpoint', 'Steerpoint number', '', 4, [1, 999, 1], 'Selected steerpoint number (right of the chevron).'),
  ],
};
