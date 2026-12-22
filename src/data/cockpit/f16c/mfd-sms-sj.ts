import type { MfdDisplay } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C SMS Inventory (INV) page in NAV and Selective Jettison (S-J) page (guide pp. 366-370), for the shared MFD
 * (`mfd.ts`). Both figures (p. 366 image 002, p. 369 image 001, 660 x 660 px) come from the same square-on camera as the
 * other SMS pages and show the same load as the E-J page (`mfd-sms-ej.ts`): MAU-12s with 370 gal tanks on stations 4 and
 * 6, a TER with two GBU-12s on 3, a BRU-57 with two GBU-38s on 7, an ECM pod on 5 and AIM-9X and AIM-120C on the rails.
 * Words are placed on those images in pixels. Each station's lines start at one x; on S-J a selected store is highlighted
 * across its seven-character field, the width of the dash lines (p. 369).
 *
 * Selection (p. 369): the first press of a station's OSB selects its lowest store (station 3 in the figure), the second
 * the next store up as well (station 7), a third clears the station. A station with one store toggles. What is left on
 * the page after WPN REL is not shown: jettisoned stores are taken off their station's lines, and a station left with
 * nothing on it is no longer drawn (p. 369: only stores that can be jettisoned are listed), which is assumed.
 */
const PX = 4.8;
const { mm } = tracer(PX);
const SC: [number, number] = [329.5, 330];
const PITCH = 12.65, W = 11;
type Page = MfdDisplay['pages'][number];
type Word = Page['words'][number];
const w = (t: string, x: number, y: number, a?: Word['a'], inv?: boolean): Word => ({ t, at: [mm(x - SC[0]), mm(y - SC[1])], ...(a ? { a } : {}), ...(inv ? { inv } : {}) });
const FIELD = 7;
const DASHES = '-'.repeat(FIELD);
/** Ink width of `n` characters. */
const ink = (n: number) => (n - 1) * PITCH + W;
const FOOT = (inv: boolean) => [w('SWAP', 186.5, 538.5), w('SMS', 259.5, 538.5, undefined, true), ...(inv ? [w('HSD', 332, 538.5), w('TGP', 405, 538.5)] : []), w('S-J', 478, 538.5)];

/** Line starts (x) and first-line y of the stations S-J can jettison, as the p. 369 figure (and the p. 372 E-J figure) place them. */
export const SJ_STATIONS = {
  3: { x: 155.7, y: 325, osb: 18, stores: ['TER', 'GB12'], counts: [1, 2] },
  4: { x: 217, y: 257, osb: 19, stores: ['TK370'], counts: [1] },
  6: { x: 373, y: 257, osb: 7, stores: ['TK370'], counts: [1] },
  7: { x: 434.2, y: 325, osb: 8, stores: ['BRU', 'GB38'], counts: [1, 2] },
} as const;
export type SjStation = keyof typeof SJ_STATIONS;
const LINE = 18.25;
/** Stores selected on each station: 0 none, 1 the lowest, 2 the lowest and the next up. */
export type SjSelection = Partial<Record<SjStation, 0 | 1 | 2>>;

/**
 * A station's three lines; `removed` drops its lowest stores, released earlier;
 * `gone` drops the selected stores (after the jettison).
 */
function station(k: SjStation, sel: 0 | 1 | 2, gone: boolean, removed = 0): Word[] {
  const s = SJ_STATIONS[k], n = s.stores.length - removed;
  const lines = s.stores.slice(0, n).map((name, i) => ({ t: `${s.counts[i]} ${name}`, on: i >= n - sel }));
  const kept = gone ? lines.filter(l => !l.on) : lines;
  if (!kept.length) return [];
  return Array.from({ length: 3 }, (_, i) => {
    const l = kept[i], y = s.y + i * LINE;
    if (!l) return w(DASHES, s.x + ink(FIELD) / 2, y);
    return l.on && !gone ? w(l.t.padEnd(FIELD), s.x, y, 'start', true) : w(l.t, s.x, y, 'start');
  });
}

export function sjPage(id: string, sel: SjSelection = {}, gone = false, removed: SjSelection = {}): Page {
  return {
    id, words: [
      w('S-J', 186, 117),
      ...(Object.keys(SJ_STATIONS).map(Number) as SjStation[]).flatMap(k => station(k, sel[k] ?? 0, gone, removed[k] ?? 0)),
      ...FOOT(false),
    ],
  };
}

/**
 * INV page in NAV (p. 366): every station, MAU and rails included, the gun's rounds (tens) and type.
 * `removed` drops a station's lowest stores, jettisoned earlier; the MAU stays (S-J does not offer it)
 * and a tank station with its tank gone goes blank (assumed: the guide shows no INV page after a jettison).
 */
function invPage(id: string, removed: SjSelection = {}): Page {
  const lines = (x: number, y: number, ts: string[]) => ts.map((t, i) => (t === DASHES ? w(t, x + ink(FIELD) / 2, y + i * LINE) : w(t, x, y + i * LINE, 'start')));
  const left = (k: SjStation, ts: string[]) => {
    const kept = ts.slice(0, ts.length - (removed[k] ?? 0));
    return kept.length ? [...kept, DASHES, DASHES].slice(0, 3) : [];
  };
  return {
    id, words: [
      w('STBY', 186, 117), w('51GUN', 111.5, 183, 'start'), w('PGU28', 111.5, 211, 'start'),
      ...lines(296, 162, ['1 MAU', '1 AL119', DASHES]),
      ...lines(217, 257, left(4, ['1 TK370'])), ...lines(373, 257, left(6, ['1 TK370'])),
      ...lines(155.7, 325, left(3, ['1 MAU', '1 TER', '2 GB12'])), ...lines(434.2, 325, left(7, ['1 MAU', '1 BRU', '2 GB38'])),
      ...lines(123, 402, ['1 MRL', '1 A-9X']), ...lines(466, 402, ['1 MRL', '1 A-9X']),
      ...lines(123, 459, ['1 MRL', '1 A120C']), ...lines(466, 459, ['1 MRL', '1 A120C']),
      ...FOOT(true),
    ],
  };
}

const BOMBS_GONE: SjSelection = { 3: 1, 7: 2 };
const ALL_GONE: SjSelection = { 3: 1, 4: 1, 6: 1, 7: 2 };

const SJ_STATES: [string, SjSelection, boolean, string, SjSelection?][] = [
  ['sms-sj', {}, false, 'nothing selected'],
  ['sms-sj-3a', { 3: 1 }, false, 'station 3: the GBU-12s selected'],
  ['sms-sj-3b', { 3: 2 }, false, 'station 3: the TER and its GBU-12s selected'],
  ['sms-sj-3a-7a', { 3: 1, 7: 1 }, false, 'station 3 GBU-12s and station 7 GBU-38s selected'],
  ['sms-sj-3a-7b', { 3: 1, 7: 2 }, false, 'station 3 GBU-12s, station 7 BRU and GBU-38s selected (as the guide\'s figure)'],
  ['sms-sj-3a-7b-gone', { 3: 1, 7: 2 }, true, 'after the jettison: the TER left on station 3, station 7 empty'],
  ['sms-sj-4-6', { 4: 1, 6: 1 }, false, 'both tanks selected'],
  ['sms-sj-4-6-gone', { 4: 1, 6: 1 }, true, 'after the jettison: both tanks gone'],
  ['sms-sj-bombs-gone-4', { 4: 1 }, false, 'bombs already jettisoned, station 4 tank selected', BOMBS_GONE],
  ['sms-sj-bombs-gone-4-6', { 4: 1, 6: 1 }, false, 'bombs already jettisoned, both tanks selected', BOMBS_GONE],
  ['sms-sj-all-gone', {}, false, 'after both jettisons: only the TER left on station 3', ALL_GONE],
];

export const smsSelectiveJettisonPages: Page[] = [
  invPage('sms-inv-nav'), invPage('sms-inv-nav-bombs-gone', BOMBS_GONE), invPage('sms-inv-nav-all-gone', ALL_GONE),
  ...SJ_STATES.map(([id, sel, gone, , removed]) => sjPage(id, sel, gone, removed)),
];
export const smsSelectiveJettisonPageLabels: Record<string, string> = {
  'sms-inv-nav': 'SMS Inventory page (NAV): tanks on 4 and 6, TER with two GBU-12 on 3, BRU with two GBU-38 on 7',
  'sms-inv-nav-bombs-gone': 'SMS Inventory page (NAV) after the bomb jettison: tanks on 4 and 6, TER on 3, MAU only on 7',
  'sms-inv-nav-all-gone': 'SMS Inventory page (NAV) after the bomb and tank jettisons: TER on 3, MAU only on 7, no tanks',
  ...Object.fromEntries(SJ_STATES.map(([id, , , label]) => [id, `SMS Selective Jettison page: ${label}`])),
};
/** OSBs that select each S-J station (p. 369 key): 3 and 4 on the left (OSB 18, 19), 6 and 7 on the right (OSB 7, 8). */
export const SJ_OSB = Object.fromEntries(Object.entries(SJ_STATIONS).map(([k, s]) => [k, `osb-${s.osb}`])) as Record<SjStation, string>;
/** A hint box round a station's lines on the S-J page (`#x0 y0 x1 y1` in mm about the screen centre). */
export const sjSpot = (k: SjStation) => {
  const s = SJ_STATIONS[k], x0 = s.x - 5, x1 = s.x + ink(FIELD) + 5, y0 = s.y - 13, y1 = s.y + 2 * LINE + 13;
  return `#${[x0 - SC[0], y0 - SC[1], x1 - SC[0], y1 - SC[1]].map(v => +mm(v).toFixed(3)).join(' ')}`;
};
