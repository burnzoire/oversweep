import type { MfdDisplay } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C SMS pages with an AGM-154A selected (guide pp. 646-648), for the shared MFD (`mfd.ts`). Words are placed from the
 * p. 646 figure onto the grid of the other SMS pages (`mfd-sms-bomb.ts`), the release triangles from pp. 646 and 648,
 * and the impact spacing entry page from the layout p. 622 describes. Assumed: the PWR OFF state's blank alignment
 * field, the lateral pairs symbol, both stations highlighted for pairs, and that BIT shows before power is on.
 */
const PX = 4.8;
const { mm } = tracer(PX);
const SC: [number, number] = [329.5, 330];
type Page = MfdDisplay['pages'][number];
type Word = Page['words'][number];
const w = (t: string, x: number, y: number, a?: Word['a'], inv?: boolean): Word =>
  ({ t, at: [mm(x - SC[0]), mm(y - SC[1])], ...(a ? { a } : {}), ...(inv ? { inv } : {}) });
const triangle = (cx: number, cy: number) => `M${[[cx, cy - 9], [cx + 11, cy + 9], [cx - 11, cy + 9]].map(([x, y]) => `${mm(x - SC[0])} ${mm(y - SC[1])}`).join('L')}Z`;
const RIPPLE = {
  single: triangle(124, 271),
  long: triangle(124, 263) + triangle(124, 279),
  lat: triangle(113, 271) + triangle(137, 271),
};
const FOOT = [w('SWAP', 186.5, 538.5), w('SMS', 259.5, 538.5, undefined, true), w('HSD', 332, 538.5), w('S-J', 478, 538.5)];

interface SmsJsow {
  /** Alignment status: blank with the weapons unpowered. */
  align?: 'A10' | 'RDY';
  /** RDY with MASTER ARM at ARM. */
  rdy?: boolean;
  count: number;
  ripple?: keyof typeof RIPPLE;
  spacing?: number;
}
function sms(id: string, s: SmsJsow): Page {
  const ripple = s.ripple ?? 'single', left = s.count > 1 ? ['3', '7'] : ['7'];
  return {
    id, fine: RIPPLE[ripple], words: [
      w('A-G', 186, 117), w('PRE', 259, 117), w('INV', 404, 117), w('CNTL', 477, 117),
      w('TGT', 111.5, 178, 'start'), w('MED', 111.5, 196, 'start'),
      ...(ripple === 'single' ? [] : [w(`${s.spacing ?? 1000}FT`, 111.5, 337, 'start')]),
      w(`${s.count}A154A`, 551.5, 186, 'end'), w('PWR', 551.5, 250, 'end'), w(s.align ? 'ON' : 'OFF', 551.5, 268, 'end'), w('BIT', 551.5, 337, 'end'),
      w('ATK AZ 0°', 261, 332, 'start'), w('ECEA 2000 FT', 261, 375, 'start'), w('ROB 5.0 NM', 261, 423, 'start'),
      ...(s.align ? [w(s.align, 379, 186)] : []),
      ...(left.includes('3') ? [w('3', 112, 471.5, 'start', true)] : []),
      w('7', 546, 471.5, 'end', left[0] === '7' || ripple !== 'single'),
      ...(s.rdy ? [w('RDY', 332, 511)] : []),
      ...FOOT,
    ],
  };
}
function entry(id: string, typed: string): Page {
  return {
    id, words: [
      w('ENTR', 259, 117), w('RTN', 332, 117), w('RCL', 404, 117),
      ...['1', '2', '3', '4', '5'].map((d, i) => w(d, 111.5, [186, 258, 337, 415, 493][i], 'start')),
      ...['6', '7', '8', '9', '0'].map((d, i) => w(d, 551.5, [186, 258, 337, 415, 493][i], 'end')),
      w('ENTER', 332, 270), w('IMPACT SPACING', 332, 295), w(typed || ' ', 332, 330, undefined, true),
      ...FOOT,
    ],
  };
}

const LOADED = { count: 4, align: 'RDY' } as const;
const PAIRS = { ...LOADED, ripple: 'long' } as const;
const STATES: Record<string, [SmsJsow, string]> = {
  'sms-js-off': [{ count: 4 }, 'four AGM-154A on stations 3 and 7, PRE, power off'],
  'sms-js-align': [{ count: 4, align: 'A10' }, 'four AGM-154A, power on, aligning (A10)'],
  'sms-js-pre': [LOADED, 'four AGM-154A, PRE, aligned (RDY), single release'],
  'sms-js-pairs': [PAIRS, 'pairs release, one behind the other, 1,000 ft spacing'],
  'sms-js-set': [{ ...PAIRS, spacing: 500 }, 'pairs release, 500 ft spacing'],
  'sms-js-rdy': [{ ...PAIRS, spacing: 500, rdy: true }, 'pairs release, master arm on'],
  'sms-js-pair-away': [{ ...PAIRS, spacing: 500, rdy: true, count: 2 }, 'a pair gone, two left'],
  'sms-js-lat': [{ ...PAIRS, rdy: true, count: 2, ripple: 'lat', spacing: 500 }, 'pairs release, side by side'],
  'sms-js-single': [{ ...LOADED, rdy: true, count: 2 }, 'two left, single release, master arm on'],
  'sms-js-away': [{ ...LOADED, rdy: true, count: 1 }, 'one AGM-154A left, on station 7'],
  'sms-js-safe': [{ ...LOADED, count: 1 }, 'one AGM-154A left, master arm off'],
};
const ENTRIES: [string, string][] = [['sms-js-entry', ''], ['sms-js-entry-5', '5'], ['sms-js-entry-50', '50'], ['sms-js-entry-500', '500']];
export const smsJsowPages: Page[] = [...Object.entries(STATES).map(([id, [s]]) => sms(id, s)), ...ENTRIES.map(([id, typed]) => entry(id, typed))];
export const smsJsowPageLabels: Record<string, string> = Object.fromEntries([
  ...Object.entries(STATES).map(([id, [, label]]) => [id, `SMS A-G: ${label}`]),
  ...ENTRIES.map(([id, typed]) => [id, `SMS: impact spacing entry${typed ? `, ${typed} typed` : ''}`]),
]);
