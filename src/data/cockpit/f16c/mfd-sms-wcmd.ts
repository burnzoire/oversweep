import type { MfdDisplay } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C SMS pages with a CBU-105 selected (guide pp. 651-654), for the shared MFD (`mfd.ts`). Words are placed from the
 * p. 651 (employment page) and p. 653 (control page) figures onto the grid of the other SMS pages (`mfd-sms-bomb.ts`).
 * Assumed: the PWR OFF state's blank alignment field, the word SGL for single release (the p. 651 figure shows the pairs
 * icon and a spacing) and the station layout. The burst altitude is the scenario's, not the figure's.
 */
const PX = 4.8;
const { mm } = tracer(PX);
const SC: [number, number] = [329.5, 330];
type Page = MfdDisplay['pages'][number];
type Word = Page['words'][number];
const w = (t: string, x: number, y: number, a?: Word['a'], inv?: boolean): Word =>
  ({ t, at: [mm(x - SC[0]), mm(y - SC[1])], ...(a ? { a } : {}), ...(inv ? { inv } : {}) });

interface SmsWcmd {
  cntl?: boolean;
  /** Alignment status: blank with the weapons unpowered. */
  align?: 'A10' | 'RDY';
  /** RDY with MASTER ARM at ARM. */
  rdy?: boolean;
  left: ('3' | '7')[];
}
const stations = (left: SmsWcmd['left']) => [
  ...(left.includes('3') ? [w('3', 112, 471.5, 'start', true)] : []),
  ...(left.includes('7') ? [w('7', 546, 471.5, 'end', left[0] === '7')] : []),
];
const foot = (rdy?: boolean) => [
  ...(rdy ? [w('RDY', 332, 511)] : []),
  w('SWAP', 186.5, 538.5), w('SMS', 259.5, 538.5, undefined, true), w('HSD', 332, 538.5), w('S-J', 478, 538.5),
];
function sms(id: string, s: SmsWcmd): Page {
  const status = s.align ? [w(s.align, 379, 186)] : [];
  if (s.cntl) {
    return {
      id, words: [
        w('A-G', 186, 117), w('INV', 404, 117), w('CNTL', 477, 117, undefined, true),
        w('ATK AZ', 111.5, 178, 'start'), w('0°', 111.5, 196, 'start'), w('AD 2.87SEC', 111.5, 258, 'start'), w('BA 3000FT', 111.5, 337, 'start'), w('SPIN', 111.5, 415, 'start'), w('500RPM', 111.5, 433, 'start'),
        w('TGT WD', 551.5, 178, 'end'), w('0 0KTS', 551.5, 196, 'end'), w('WD SOURCE', 551.5, 250, 'end'), w('MP', 551.5, 268, 'end'),
        ...status, ...foot(s.rdy),
      ],
    };
  }
  return {
    id, words: [
      w('A-G', 186, 117), w('PRE', 259, 117), w('INV', 404, 117), w('CNTL', 477, 117),
      w(`${s.left.length}CB105`, 551.5, 186, 'end'), w('PWR', 551.5, 250, 'end'), w(s.align ? 'ON' : 'OFF', 551.5, 268, 'end'),
      w('SGL', 111.5, 258, 'start'),
      w('TGT WD 0/0MP', 254, 240, 'start'), w('SPIN 500RPM', 254, 276, 'start'), w('AD 2.87SEC', 254, 312, 'start'), w('BA 3000FT', 254, 348, 'start'), w('ATK AZ 0°', 254, 384, 'start'),
      ...status, ...stations(s.left), ...foot(s.rdy),
    ],
  };
}

const BOTH: SmsWcmd['left'] = ['3', '7'];
const STATES: Record<string, [SmsWcmd, string]> = {
  'sms-wc-off': [{ left: BOTH }, 'two CBU-105 on stations 3 and 7, PRE, power off'],
  'sms-wc-align': [{ left: BOTH, align: 'A10' }, 'two CBU-105, power on, aligning (A10)'],
  'sms-wc-pre': [{ left: BOTH, align: 'RDY' }, 'two CBU-105, PRE, aligned (RDY), master arm off'],
  'sms-wc-cntl': [{ left: BOTH, align: 'RDY', cntl: true }, 'CBU-105 control page: burst altitude, spin and winds'],
  'sms-wc-rdy': [{ left: BOTH, align: 'RDY', rdy: true }, 'two CBU-105, PRE, master arm on'],
  'sms-wc-away': [{ left: ['7'], align: 'RDY', rdy: true }, 'one CBU-105 left, on station 7'],
  'sms-wc-safe': [{ left: ['7'], align: 'RDY' }, 'one CBU-105 left, master arm off'],
};
export const smsWcmdPages: Page[] = Object.entries(STATES).map(([id, [s]]) => sms(id, s));
export const smsWcmdPageLabels: Record<string, string> = Object.fromEntries(Object.entries(STATES).map(([id, [, label]]) => [id, `SMS A-G: ${label}`]));
