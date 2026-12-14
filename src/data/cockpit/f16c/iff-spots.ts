import { FCR_IFF_SPOTS } from './mfd-fcr-iff.ts';

/**
 * Hint boxes (`#x0 y0 x1 y1`) on the identification pages, appended to an MFD's `display` indicator. `friend` takes in
 * the left contact and its reply, `ghost` the reply with no radar return, `unknown` the contact with the cursor and
 * altitude; `bug` and `near` the bugged target at 32 and 23 NM with its altitude, `nearSymbol` the symbol alone.
 */
export const IFF_SPOTS = FCR_IFF_SPOTS;
