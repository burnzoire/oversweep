import { HSD_DL_SPOTS, HSD_DL_SLEW } from './mfd-hsd-dl.ts';
import { FCR_DL_SPOTS } from './mfd-fcr-dl.ts';
import { HUD_DL_SPOTS } from './hud.ts';

/**
 * Hint boxes (`#x0 y0 x1 y1`) on the datalink pages, for procedure steps: `hsd…` and `fcr…` append to an MFD's
 * `display` indicator, `hud…` to `hud.harm-cues`. `fcrLead`/`fcrTrail` take in the symbol with the letter over it
 * and the altitude under it.
 */
export const DL_SPOTS = {
  ...HSD_DL_SPOTS,
  fcrLead: FCR_DL_SPOTS.fcrLead,
  fcrTrail: FCR_DL_SPOTS.fcrTrail,
  fcrPpli: FCR_DL_SPOTS.fcrPpli,
  fcrDeclutter: FCR_DL_SPOTS.fcrDeclutter,
  ...HUD_DL_SPOTS,
};
/** HSD cursor slews from its home, for `cockpit:indicate` cursors on the HSD datalink pages. */
export const DL_SLEW = HSD_DL_SLEW;
