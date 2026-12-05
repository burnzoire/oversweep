/**
 * The AIM-9 shots' moments (guide pp. 571-589). Ranges, closures, launch zones and times of flight are an illustration
 * worked out for each scene: the guide gives no AIM-9 performance figures. They keep its order (RAERO > RMAX1 > RMAX2 >
 * RMIN2 > RMIN1, p. 574).
 */
export interface SrmDlz { aero: number; max1: number; max2: number; min2: number; min1: number }
/** All aspect (A-9LM) against a hot target; tail aspect (A-9NP) against one flying away. */
export const LM_DLZ: SrmDlz = { aero: 9, max1: 6.5, max2: 4, min2: 1.2, min1: 0.6 };
export const NP_DLZ: SrmDlz = { aero: 5, max1: 3.4, max2: 1.8, min2: 0.7, min1: 0.4 };

export interface SrmView {
  rdy: 'RDY' | '';
  /** The FCR target of interest's range and closure, with its launch zone; none without one. */
  nm?: number;
  closure?: number;
  dlz?: SrmDlz;
  /** Time of flight if fired now (`T11`), not shown beyond RMAX1. */
  tof?: string;
  /** Time until impact of the missile in flight. */
  tti?: string;
}

export interface SrmMoment {
  /** The target's azimuth off the nose (°, right positive) and range (NM). */
  az: number;
  nm: number;
  hdg: number;
  /** Steps down by itself once the tracked target is inside 40 % of it (p. 405). */
  scale: 5 | 10 | 20;
  /** The radar's track on it. */
  track: 'SAM' | 'STT';
  /** Aspect, as the radar prints it, and the target's ground track. */
  aspect: string;
  trk: string;
  kcas: string;
  view: SrmView;
}

const lm = (az: number, nm: number, hdg: number, scale: 5 | 10 | 20, track: 'SAM' | 'STT', closure: number, more: Partial<SrmView> = {}): SrmMoment =>
  ({ az, nm, hdg, scale, track, aspect: '18', trk: '200°', kcas: '300', view: { rdy: 'RDY', nm, closure, dlz: LM_DLZ, ...more } });
/** The radar-cued shot: a bandit 20° right, 12 NM, hot, at your height. */
export const FCR_SHOT = {
  bugged: lm(20, 11, 360, 20, 'SAM', 900),
  turned: lm(0, 8.2, 20, 20, 'SAM', 950),
  zone: lm(0, 5.5, 20, 10, 'SAM', 950, { tof: 'T11' }),
  stt: lm(0, 2.9, 20, 5, 'STT', 950, { tof: 'T6' }),
  fired: lm(0, 2.6, 20, 5, 'STT', 950, { tof: 'T5', tti: '5' }),
};

const np = (az: number, nm: number, hdg: number, closure: number, more: Partial<SrmView> = {}): SrmMoment =>
  ({ az, nm, hdg, scale: 5, track: 'SAM', aspect: '0', trk: '010°', kcas: '280', view: { rdy: 'RDY', nm, closure, dlz: NP_DLZ, ...more } });
/** The uncued shot: a bandit 5° right, 4 NM, flying away. */
export const NP_SHOT = {
  bugged: np(5, 3.9, 360, 180),
  aim: np(0, 2.9, 5, 190, { tof: 'T9' }),
  close: np(0, 1.5, 5, 200, { tof: 'T4' }),
  fired: np(0, 1.4, 5, 200, { tof: 'T4', tti: '4' }),
};
