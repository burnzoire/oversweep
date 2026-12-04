import type { MfdDisplay } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C SMS pages with a GBU-38 selected (guide pp. 639-645), for the shared MFD (`mfd.ts`). Words are placed from the
 * p. 639 (employment page) and p. 640 (control page) figures onto the grid of the other SMS pages (`mfd-sms-bomb.ts`).
 * Assumed: the PWR OFF state's blank alignment field, the VIS page being the PRE page with the mode word changed, the
 * place of the FD option on the control page (the p. 640 figure shows AIR, which has none) and the quantity zero.
 */
const PX = 4.8;
const { mm } = tracer(PX);
const SC: [number, number] = [329.5, 330];
type Page = MfdDisplay['pages'][number];
type Word = Page['words'][number];
const w = (t: string, x: number, y: number, a?: Word['a'], inv?: boolean): Word =>
  ({ t, at: [mm(x - SC[0]), mm(y - SC[1])], ...(a ? { a } : {}), ...(inv ? { inv } : {}) });

interface SmsJdam {
  mode?: 'PRE' | 'VIS';
  cntl?: boolean;
  /** Alignment status: blank with the weapons unpowered. */
  align?: 'A10' | 'RDY';
  /** RDY with MASTER ARM at ARM. */
  rdy?: boolean;
  left: ('3' | '7')[];
}
const stations = (left: SmsJdam['left']) => [
  ...(left.includes('3') ? [w('3', 112, 471.5, 'start', true)] : []),
  ...(left.includes('7') ? [w('7', 546, 471.5, 'end', left[0] === '7')] : []),
];
const foot = (rdy?: boolean) => [
  ...(rdy ? [w('RDY', 332, 511)] : []),
  w('SWAP', 186.5, 538.5), w('SMS', 259.5, 538.5, undefined, true), w('HSD', 332, 538.5), w('S-J', 478, 538.5),
];
function sms(id: string, s: SmsJdam): Page {
  const status = s.align ? [w(s.align, 379, 186)] : [];
  if (s.cntl) {
    return {
      id, words: [
        w('A-G', 186, 117), w('INV', 404, 117), w('CNTL', 477, 117, undefined, true),
        w('PROF', 111.5, 178, 'start'), w('1', 111.5, 196, 'start'), w('AD 4SEC', 111.5, 258, 'start'), w('FD 0', 111.5, 337, 'start'), w('GND', 111.5, 415, 'start'),
        w('IMP ANG', 551.5, 178, 'end'), w('60', 551.5, 196, 'end'), w('IMP AZ', 551.5, 250, 'end'), w('0', 551.5, 268, 'end'), w('IMP VEL', 551.5, 329, 'end'), w('700', 551.5, 347, 'end'),
        ...status, ...foot(s.rdy),
      ],
    };
  }
  return {
    id, words: [
      w('A-G', 186, 117), w(s.mode ?? 'PRE', 259, 117), w('INV', 404, 117), w('CNTL', 477, 117),
      w('PROF', 111.5, 178, 'start'), w('1', 111.5, 196, 'start'),
      w(`${s.left.length}GB38`, 551.5, 186, 'end'), w('PWR', 551.5, 250, 'end'), w(s.align ? 'ON' : 'OFF', 551.5, 268, 'end'), w('BIT', 551.5, 337, 'end'),
      w('AD 4.00SEC', 254, 240, 'start'), w('FD 0.00', 254, 288, 'start'), w('IMP ANG 60°', 254, 336, 'start'), w('IMP AZ 0°', 254, 384, 'start'), w('IMP VEL 700', 254, 432, 'start'),
      ...status, ...stations(s.left), ...foot(s.rdy),
    ],
  };
}

const BOTH: SmsJdam['left'] = ['3', '7'];
const STATES: Record<string, [SmsJdam, string]> = {
  'sms-jd-off': [{ left: BOTH }, 'two GBU-38 on stations 3 and 7, PRE, power off'],
  'sms-jd-align': [{ left: BOTH, align: 'A10' }, 'two GBU-38, power on, aligning (A10)'],
  'sms-jd-pre': [{ left: BOTH, align: 'RDY' }, 'two GBU-38, PRE, aligned (RDY), master arm off'],
  'sms-jd-cntl': [{ left: BOTH, align: 'RDY', cntl: true }, 'GBU-38 control page: profile 1'],
  'sms-jd-pre-rdy': [{ left: BOTH, align: 'RDY', rdy: true }, 'two GBU-38, PRE, master arm on'],
  'sms-jd-pre-away': [{ left: ['7'], align: 'RDY', rdy: true }, 'one GBU-38 left, on station 7, PRE'],
  'sms-jd-vis': [{ left: ['7'], align: 'RDY', rdy: true, mode: 'VIS' }, 'one GBU-38, VIS'],
  'sms-jd-empty': [{ left: [], align: 'RDY', rdy: true, mode: 'VIS' }, 'no GBU-38 left'],
  'sms-jd-safe': [{ left: [], align: 'RDY', mode: 'VIS' }, 'no GBU-38 left, master arm off'],
};
export const smsJdamPages: Page[] = Object.entries(STATES).map(([id, [s]]) => sms(id, s));
export const smsJdamPageLabels: Record<string, string> = Object.fromEntries(Object.entries(STATES).map(([id, [, label]]) => [id, `SMS A-G: ${label}`]));
