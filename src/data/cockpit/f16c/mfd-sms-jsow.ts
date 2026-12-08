import type { MfdDisplay } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C SMS page with an AGM-154A selected (guide pp. 646-648), for the shared MFD (`mfd.ts`). Words are placed from the
 * p. 646 figure onto the grid of the other SMS pages (`mfd-sms-bomb.ts`), the single release triangle from p. 648.
 * Assumed: the PWR OFF state's blank alignment field, the quantity of two on stations 3 and 7, and that BIT shows
 * before power is on.
 */
const PX = 4.8;
const { mm } = tracer(PX);
const SC: [number, number] = [329.5, 330];
type Page = MfdDisplay['pages'][number];
type Word = Page['words'][number];
const w = (t: string, x: number, y: number, a?: Word['a'], inv?: boolean): Word =>
  ({ t, at: [mm(x - SC[0]), mm(y - SC[1])], ...(a ? { a } : {}), ...(inv ? { inv } : {}) });
const SINGLE_RELEASE = `M${[[124, 262], [135, 280], [113, 280]].map(([x, y]) => `${mm(x - SC[0])} ${mm(y - SC[1])}`).join('L')}Z`;

interface SmsJsow {
  /** Alignment status: blank with the weapons unpowered. */
  align?: 'A10' | 'RDY';
  /** RDY with MASTER ARM at ARM. */
  rdy?: boolean;
  left: ('3' | '7')[];
}
function sms(id: string, s: SmsJsow): Page {
  return {
    id, fine: SINGLE_RELEASE, words: [
      w('A-G', 186, 117), w('PRE', 259, 117), w('INV', 404, 117), w('CNTL', 477, 117),
      w('TGT', 111.5, 178, 'start'), w('MED', 111.5, 196, 'start'),
      w(`${s.left.length}A154A`, 551.5, 186, 'end'), w('PWR', 551.5, 250, 'end'), w(s.align ? 'ON' : 'OFF', 551.5, 268, 'end'), w('BIT', 551.5, 337, 'end'),
      w('ATK AZ 0°', 261, 332, 'start'), w('ECEA 2000 FT', 261, 375, 'start'), w('ROB 5.0 NM', 261, 423, 'start'),
      ...(s.align ? [w(s.align, 379, 186)] : []),
      ...(s.left.includes('3') ? [w('3', 112, 471.5, 'start', true)] : []),
      ...(s.left.includes('7') ? [w('7', 546, 471.5, 'end', s.left[0] === '7')] : []),
      ...(s.rdy ? [w('RDY', 332, 511)] : []),
      w('SWAP', 186.5, 538.5), w('SMS', 259.5, 538.5, undefined, true), w('HSD', 332, 538.5), w('S-J', 478, 538.5),
    ],
  };
}

const BOTH: SmsJsow['left'] = ['3', '7'];
const STATES: Record<string, [SmsJsow, string]> = {
  'sms-js-off': [{ left: BOTH }, 'two AGM-154A on stations 3 and 7, PRE, power off'],
  'sms-js-align': [{ left: BOTH, align: 'A10' }, 'two AGM-154A, power on, aligning (A10)'],
  'sms-js-pre': [{ left: BOTH, align: 'RDY' }, 'two AGM-154A, PRE, aligned (RDY), master arm off'],
  'sms-js-rdy': [{ left: BOTH, align: 'RDY', rdy: true }, 'two AGM-154A, PRE, master arm on'],
  'sms-js-away': [{ left: ['7'], align: 'RDY', rdy: true }, 'one AGM-154A left, on station 7'],
  'sms-js-safe': [{ left: ['7'], align: 'RDY' }, 'one AGM-154A left, master arm off'],
};
export const smsJsowPages: Page[] = Object.entries(STATES).map(([id, [s]]) => sms(id, s));
export const smsJsowPageLabels: Record<string, string> = Object.fromEntries(Object.entries(STATES).map(([id, [, label]]) => [id, `SMS A-G: ${label}`]));
