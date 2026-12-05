/**
 * The M61 gun scenes: where the bandit sits against the EEGS symbology at each moment. Ranges, closures, aspects and the
 * funnel's bend are an illustration; the funnel's 600 ft top and 3,000 ft bottom, the arc's clock face and the levels
 * are the guide's (pp. 561-564).
 */
export interface GunMoment {
  /** The bandit's range (ft); its drawn wingspan follows from it. */
  ft: number;
  /** Where it is, as right of and below the boresight cross in HUD reference px, or in the funnel `u` px down its unstretched length. */
  at: [number, number] | { u: number };
  /** The funnel's elongation and sideways bend under G. */
  stretch: number;
  bend: number;
  /** The attitude awareness arc: bank (°, right wing down positive). */
  roll: number;
  g: number;
  /** The radar's lock: EEGS level, aspect (° from the tail, left negative) and closure (kt). */
  lock?: { level: 3 | 4 | 5; aspect: number; closure: number };
  noRad?: boolean;
  firing?: boolean;
  /** The sight with nobody in it (the air combat setup). */
  empty?: boolean;
}

/** The bandit's wingspan (ft): a MiG-29's, about 37 ft, and the MAN DED entry in the visual shot. */
export const WINGSPAN_FT = 37;

const TURN = { stretch: 2.2, bend: -34, roll: 70, g: 4.2 };

export const GUN_RADAR = {
  norad: { ft: 7000, at: [62, 74], stretch: 1.2, bend: 0, roll: 0, g: 1, noRad: true },
  lock: { ft: 6000, at: [44, 150], ...TURN, lock: { level: 3, aspect: -40, closure: 104 } },
  plane: { ft: 4600, at: [2, 190], ...TURN, lock: { level: 4, aspect: -35, closure: 96 } },
  pipper: { ft: 2500, at: { u: 72 }, ...TURN, lock: { level: 5, aspect: -30, closure: 86 } },
  fire: { ft: 2300, at: { u: 76 }, ...TURN, lock: { level: 5, aspect: -30, closure: 80 }, firing: true },
} satisfies Record<string, GunMoment>;

export const GUN_VISUAL = {
  norad: { ft: 5200, at: [62, 66], stretch: 1.2, bend: 0, roll: 0, g: 1, noRad: true },
  plane: { ft: 3500, at: { u: 85 }, ...TURN, noRad: true },
  tips: { ft: 2000, at: { u: 52 }, ...TURN, noRad: true },
  fire: { ft: 1900, at: { u: 49 }, ...TURN, noRad: true, firing: true },
} satisfies Record<string, GunMoment>;
