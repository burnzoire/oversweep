import type { MfdDisplay } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C SMS air-to-air missile page with an AIM-120 type selected (guide p. 599 image, 660 x 660 px, the same
 * square-on MFD as p. 122), for the shared MFD (`mfd.ts`). Measured on the figure: AAM centred x 185.5 and INV x 406
 * on the top row (y 117); SLAVE from x 112, RDY centred x 373.5 and 4A120B ending x 551 on OSB 19 and OSB 7's row
 * (y 257); the stations on y 471.5, left wing 1, M, 3 centred x 118, 144, 170 (the selected station inverse), right
 * wing 7, M, 9 centred x 494.5, 520, 546; the second RDY centred x 332, y 511; the format row SWAP, SMS (inverse),
 * HSD and S-J.
 *
 * The load is the figure's: four AIM-120Bs on stations 1, 3, 7 and 9 and two AIM-9s (M, the other missile type) on
 * 2 and 8. OSB 1 reads MSL in missile override (p. 599 item 1).
 */
const PX = 4.8;
const { mm } = tracer(PX);
const SC: [number, number] = [329.5, 330];
type Page = MfdDisplay['pages'][number];
type Word = Page['words'][number];
const w = (t: string, x: number, y: number, a?: Word['a'], inv?: boolean): Word =>
  ({ t, at: [mm(x - SC[0]), mm(y - SC[1])], ...(a ? { a } : {}), ...(inv ? { inv } : {}) });

type Station = '1' | '3' | '7' | '9';
interface SmsAa {
  /** OSB 1: AAM in A-A master mode, MSL in missile override. */
  mode: 'AAM' | 'MSL';
  los: 'SLAVE' | 'BORE';
  /** Status: RDY with MASTER ARM at ARM, blank with it off. */
  rdy: boolean;
  /** AIM-120s left, by station, and the selected station. */
  left: Station[];
  sel: Station;
}
const X: Record<Station | '2' | '8', number> = { 1: 118, 2: 144, 3: 170, 7: 494.5, 8: 520, 9: 546 };
function sms(id: string, s: SmsAa): Page {
  const st = (k: Station) => (s.left.includes(k) ? [w(k, X[k], 471.5, undefined, k === s.sel)] : []);
  return {
    id, words: [
      w(s.mode, 185.5, 117), w('INV', 406, 117),
      w(s.los, 112, 257, 'start'), ...(s.rdy ? [w('RDY', 373.5, 257)] : []), w(`${s.left.length}A120B`, 551, 257, 'end'),
      ...st('1'), w('M', X[2], 471.5), ...st('3'), ...st('7'), w('M', X[8], 471.5), ...st('9'),
      ...(s.rdy ? [w('RDY', 332, 511)] : []),
      w('SWAP', 186.5, 538.5), w('SMS', 259.5, 538.5, undefined, true), w('HSD', 332, 538.5), w('S-J', 478, 538.5),
    ],
  };
}

/**
 * The same page with an AIM-9 type selected (pp. 579-581; the DGFT page from the p. 586 figure, which adds the gun's
 * EEGS, scoring and ammunition fields). FOV (SPOT) shows for the A-9LM only; the A-9NP has neither line-of-sight nor
 * cooling options.
 */
interface SmsSrm {
  mode: 'MSL' | 'DGFT';
  type: 'A-9LM' | 'A-9NP' | 'A-9X';
  los?: 'SLAVE' | 'BORE';
  cool?: 'WARM' | 'COOL';
  rdy: boolean;
  left: ('2' | '8')[];
  /** Gun rounds in tens (DGFT). */
  gun?: number;
}
function srm(id: string, s: SmsSrm): Page {
  const dgft = s.mode === 'DGFT', sel = s.left[0], missileRdy = s.rdy && s.cool !== 'WARM';
  const st = (k: '2' | '8') => (s.left.includes(k) ? [w(k, X[k], 471.5, undefined, k === sel)] : []);
  return {
    id, words: [
      w(s.mode, 185.5, 117), ...(dgft ? [w('EEGS', 258, 117)] : []), ...(s.type === 'A-9LM' ? [w('SPOT', 331, 117)] : []), w('INV', 406, 117),
      ...(dgft ? [w('SCOR', 111, 178, 'start'), w('OFF', 111, 196, 'start'), ...(s.rdy ? [w('RDY', 391, 187)] : []), w(`${s.gun ?? 51}GUN`, 551, 187, 'end')] : []),
      ...(s.los ? [w(s.los, 112, 257, 'start')] : []), ...(missileRdy ? [w('RDY', dgft ? 391 : 373.5, 257)] : []), w(`${s.left.length}${s.type}`, 551, 257, 'end'),
      ...(s.cool ? [w(s.cool, 551, 330, 'end', dgft && s.cool === 'COOL')] : []),
      w('M', X[1], 471.5), ...st('2'), w('M', X[3], 471.5), w('M', X[7], 471.5), ...st('8'), w('M', X[9], 471.5),
      ...(missileRdy ? [w('RDY', 332, 511)] : []),
      w('SWAP', 186.5, 538.5), w('SMS', 259.5, 538.5, undefined, true), w('S-J', 478, 538.5),
    ],
  };
}
const BOTH: ('2' | '8')[] = ['2', '8'];
const LM = { mode: 'MSL', type: 'A-9LM', los: 'SLAVE', cool: 'COOL', rdy: true, left: BOTH } satisfies SmsSrm;
const NP = { mode: 'MSL', type: 'A-9NP', rdy: false, left: BOTH } satisfies SmsSrm;
const X9 = { mode: 'DGFT', type: 'A-9X', los: 'BORE', cool: 'COOL', rdy: true, left: BOTH } satisfies SmsSrm;
const D9 = { ...LM, mode: 'DGFT', cool: 'WARM' } satisfies SmsSrm;
const SRM_STATES: Record<string, [SmsSrm, string]> = {
  'sms9d': [{ ...D9, rdy: false }, 'dogfight, gun and 2 AIM-9LM, MASTER ARM off'],
  'sms9d-rdy': [D9, 'dogfight, gun ready with 510 rounds, 2 AIM-9LM warm'],
  'sms9d-cool': [{ ...D9, cool: 'COOL' }, 'dogfight, gun and 2 AIM-9LM, ready and cooled'],
  'sms9d-fired': [{ ...D9, gun: 41 }, 'dogfight, gun ready with 410 rounds left, 2 AIM-9LM warm'],
  'sms9-warm': [{ ...LM, cool: 'WARM', rdy: false }, 'missile override, 2 AIM-9LM, SLAVE, warm'],
  'sms9-cool': [{ ...LM, rdy: false }, 'missile override, 2 AIM-9LM, SLAVE, cooling'],
  'sms9-rdy': [LM, 'missile override, 2 AIM-9LM, SLAVE, ready'],
  'sms9-fired': [{ ...LM, left: ['8'] }, 'missile override, 1 AIM-9LM left, station 8 next'],
  'sms9p': [NP, 'missile override, 2 AIM-9NP, MASTER ARM off'],
  'sms9p-rdy': [{ ...NP, rdy: true }, 'missile override, 2 AIM-9NP, ready'],
  'sms9p-fired': [{ ...NP, rdy: true, left: ['8'] }, 'missile override, 1 AIM-9NP left, station 8 next'],
  'sms9x': [{ ...X9, los: 'SLAVE', cool: 'WARM', rdy: false }, 'dogfight, 2 AIM-9X, SLAVE, warm'],
  'sms9x-bore': [{ ...X9, cool: 'WARM', rdy: false }, 'dogfight, 2 AIM-9X, BORE, warm'],
  'sms9x-rdy': [X9, 'dogfight, 2 AIM-9X, BORE, cooling and ready'],
  'sms9x-fired': [{ ...X9, left: ['8'] }, 'dogfight, 1 AIM-9X left, station 8 next'],
};

const ALL: Station[] = ['1', '3', '7', '9'];
export const SMS_AA_STATES = {
  'sms-msl': { mode: 'MSL', los: 'SLAVE', rdy: false, left: ALL, sel: '1' },
  'sms-msl-rdy': { mode: 'MSL', los: 'SLAVE', rdy: true, left: ALL, sel: '1' },
  'sms-msl-3': { mode: 'MSL', los: 'SLAVE', rdy: true, left: ['3', '7', '9'], sel: '9' },
  'sms-msl-2': { mode: 'MSL', los: 'SLAVE', rdy: true, left: ['3', '7'], sel: '3' },
  'sms-msl-1': { mode: 'MSL', los: 'SLAVE', rdy: true, left: ['7'], sel: '7' },
  'sms-aam': { mode: 'AAM', los: 'SLAVE', rdy: false, left: ALL, sel: '1' },
  'sms-aam-rdy': { mode: 'AAM', los: 'SLAVE', rdy: true, left: ALL, sel: '1' },
  'sms-aam-bore': { mode: 'AAM', los: 'BORE', rdy: false, left: ALL, sel: '1' },
  'sms-aam-bore-rdy': { mode: 'AAM', los: 'BORE', rdy: true, left: ALL, sel: '1' },
  'sms-aam-bore-3': { mode: 'AAM', los: 'BORE', rdy: true, left: ['3', '7', '9'], sel: '9' },
} satisfies Record<string, SmsAa>;
export type SmsAaPage = keyof typeof SMS_AA_STATES;
export const smsAaPages: Page[] = [
  ...Object.entries(SMS_AA_STATES).map(([id, s]) => sms(id, s as SmsAa)),
  ...Object.entries(SRM_STATES).map(([id, [s]]) => srm(id, s)),
];
export const smsAaPageLabels: Record<string, string> = {
  ...Object.fromEntries(Object.entries(SRM_STATES).map(([id, [, label]]) => [id, `SMS: ${label}`])),
  'sms-msl': 'SMS: missile override, 4 AIM-120B, SLAVE, MASTER ARM off',
  'sms-msl-rdy': 'SMS: missile override, 4 AIM-120B, SLAVE, ready',
  'sms-msl-3': 'SMS: missile override, 3 AIM-120B left, station 9 next',
  'sms-msl-2': 'SMS: missile override, 2 AIM-120B left, station 3 next',
  'sms-msl-1': 'SMS: missile override, 1 AIM-120B left, station 7 next',
  'sms-aam': 'SMS: A-A, AAM, 4 AIM-120B, SLAVE',
  'sms-aam-rdy': 'SMS: A-A, AAM, 4 AIM-120B, SLAVE, ready',
  'sms-aam-bore': 'SMS: A-A, AAM, 4 AIM-120B, BORE, MASTER ARM off',
  'sms-aam-bore-rdy': 'SMS: A-A, AAM, AIM-120B, BORE, ready',
  'sms-aam-bore-3': 'SMS: A-A, AAM, BORE, 3 AIM-120B left',
};
/** A hint box in p. 599 pixels (`#x0 y0 x1 y1` in mm about the screen centre). */
export const smsBox = (x0: number, y0: number, x1: number, y1: number) => `#${[x0 - SC[0], y0 - SC[1], x1 - SC[0], y1 - SC[1]].map(v => +mm(v).toFixed(3)).join(' ')}`;
