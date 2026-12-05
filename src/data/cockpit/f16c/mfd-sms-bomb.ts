import type { MfdDisplay } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C SMS air-to-ground page with a GBU-12 selected (guide pp. 618-622), for the shared MFD (`mfd.ts`). The guide's
 * figure was not traced: the words sit at the OSBs the text names (OSB 2 the sub-mode, OSB 6 the weapon, OSB 7 the
 * profile, OSB 8 SGL or PAIR, OSB 9 the release interval, OSB 10 the release pulses, OSB 18 the fuze option), on the
 * same grid as the other SMS pages (`mfd-sms-aa.ts`). The words for the interval and pulses (RS, RP), the A-G label,
 * and the status word under the station row are assumed.
 *
 * The load is two GBU-12s on stations 3 and 7, released singly (the profile's defaults: NSTL, SGL, one pulse). The same page
 * with two Mk-82s (`MK82`, slick) or two Mk-82 AIR (`M82AIR`, retarded by the ballute with a tail fuze) serves the unguided bomb
 * procedures; the guide does not show those weapon labels, so they are assumed. The CBU-87 (`CB87B`, p. 368) adds its height of
 * function and spin rate (p. 617), whose words and place on the page are assumed.
 */
const PX = 4.8;
const { mm } = tracer(PX);
const SC: [number, number] = [329.5, 330];
type Page = MfdDisplay['pages'][number];
type Word = Page['words'][number];
const w = (t: string, x: number, y: number, a?: Word['a'], inv?: boolean): Word =>
  ({ t, at: [mm(x - SC[0]), mm(y - SC[1])], ...(a ? { a } : {}), ...(inv ? { inv } : {}) });

interface SmsBomb {
  mode: 'CCIP' | 'CCRP';
  /** The height of function and spin rate dialled on a cluster bomb. */
  dispenser?: boolean;
  /** The weapon word without its count. */
  label?: string;
  /** RDY with MASTER ARM at ARM, blank with it off. */
  rdy: boolean;
  /** Bombs left, by station, and the station that releases next. */
  left: ('3' | '7')[];
  next: '3' | '7';
}
const X = { 3: 170, 7: 494.5 };
function sms(id: string, s: SmsBomb): Page {
  const st = (k: '3' | '7') => (s.left.includes(k) ? [w(k, X[k], 471.5, undefined, k === s.next)] : []);
  return {
    id, words: [
      w('A-G', 186, 117), w(s.mode, 259, 117),
      w(`${s.left.length}${s.label ?? 'GB12'}`, 551.5, 186, 'end'), w('PROF1', 551.5, 258, 'end'), w('SGL', 551.5, 337, 'end'), w('RS 50', 551.5, 415, 'end'), w('RP 1', 551.5, 493, 'end'),
      w('NSTL', 111.5, 337, 'start'),
      ...(s.dispenser ? [w('HOF 1500FT', 254, 264, 'start'), w('RPM 1500', 254, 312, 'start')] : []),
      ...st('3'), ...st('7'),
      ...(s.rdy ? [w('RDY', 332, 511)] : []),
      w('SWAP', 186.5, 538.5), w('SMS', 259.5, 538.5, undefined, true), w('HSD', 332, 538.5), w('S-J', 478, 538.5),
    ],
  };
}

export const SMS_BOMB_STATES = {
  'sms-gb12-ccip': { mode: 'CCIP', rdy: false, left: ['3', '7'], next: '3' },
  'sms-gb12-ccrp': { mode: 'CCRP', rdy: false, left: ['3', '7'], next: '3' },
  'sms-gb12-rdy': { mode: 'CCRP', rdy: true, left: ['3', '7'], next: '3' },
  'sms-gb12-away': { mode: 'CCRP', rdy: true, left: ['7'], next: '7' },
} satisfies Record<string, SmsBomb>;
const UNGUIDED = [{ key: 'm82', label: 'MK82', name: 'Mk-82' }, { key: 'm82a', label: 'M82AIR', name: 'Mk-82 AIR' }, { key: 'cb87', label: 'CB87B', name: 'CBU-87', dispenser: true }] as const;
const UNGUIDED_STATES = Object.fromEntries(UNGUIDED.flatMap(u => (['ccip', 'ccrp'] as const).flatMap(m => ([
  [`sms-${u.key}-${m}`, { mode: m.toUpperCase(), label: u.label, dispenser: 'dispenser' in u, rdy: false, left: ['3', '7'], next: '3' }],
  [`sms-${u.key}-${m}-rdy`, { mode: m.toUpperCase(), label: u.label, dispenser: 'dispenser' in u, rdy: true, left: ['3', '7'], next: '3' }],
  [`sms-${u.key}-${m}-away`, { mode: m.toUpperCase(), label: u.label, dispenser: 'dispenser' in u, rdy: true, left: ['7'], next: '7' }],
  [`sms-${u.key}-${m}-safe`, { mode: m.toUpperCase(), label: u.label, dispenser: 'dispenser' in u, rdy: false, left: ['7'], next: '7' }],
  [`sms-${u.key}-${m}-empty`, { mode: m.toUpperCase(), label: u.label, dispenser: 'dispenser' in u, rdy: true, left: [], next: '7' }],
] as [string, SmsBomb][])))) as Record<string, SmsBomb>;
export const smsBombPages: Page[] = [...Object.entries(SMS_BOMB_STATES), ...Object.entries(UNGUIDED_STATES)].map(([id, s]) => sms(id, s as SmsBomb));
export const smsBombPageLabels: Record<string, string> = {
  'sms-gb12-ccip': 'SMS A-G: two GBU-12 on stations 3 and 7, CCIP, master arm off',
  'sms-gb12-ccrp': 'SMS A-G: two GBU-12, CCRP, master arm off',
  'sms-gb12-rdy': 'SMS A-G: two GBU-12, CCRP, RDY (master arm on)',
  'sms-gb12-away': 'SMS A-G: one GBU-12 left, on station 7, after the release',
};

Object.assign(smsBombPageLabels, Object.fromEntries(UNGUIDED.flatMap(u => (['ccip', 'ccrp'] as const).flatMap(m => [
  [`sms-${u.key}-${m}`, `SMS A-G: two ${u.name} on stations 3 and 7, ${m.toUpperCase()}, master arm off`],
  [`sms-${u.key}-${m}-rdy`, `SMS A-G: two ${u.name}, ${m.toUpperCase()}, RDY (master arm on)`],
  [`sms-${u.key}-${m}-away`, `SMS A-G: one ${u.name} left, on station 7, after the release`],
  [`sms-${u.key}-${m}-safe`, `SMS A-G: one ${u.name} left, on station 7, master arm off`],
  [`sms-${u.key}-${m}-empty`, `SMS A-G: no ${u.name} left, after the second release`],
]))));
