import type { MfdDisplay } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C SMS air-to-ground pages with 2.75 in rockets selected (guide pp. 614-615), for the shared MFD (`mfd.ts`). Words are
 * placed from the guide's figures onto the grid of the other SMS pages (`mfd-sms-bomb.ts`). The figures show RDY both beside
 * the rocket count and above the bottom labels; that both are blank with MASTER ARM off is assumed.
 */
const PX = 4.8;
const { mm } = tracer(PX);
const SC: [number, number] = [329.5, 330];
type Page = MfdDisplay['pages'][number];
type Word = Page['words'][number];
const w = (t: string, x: number, y: number, a?: Word['a'], inv?: boolean): Word =>
  ({ t, at: [mm(x - SC[0]), mm(y - SC[1])], ...(a ? { a } : {}), ...(inv ? { inv } : {}) });

interface SmsRocket { count: number; release: 'SGL' | 'PAIR'; rdy?: boolean }
const sms = (id: string, s: SmsRocket): Page => ({
  id, words: [
    w('A-G', 186, 117), w('CCIP', 259, 117), w('INV', 404, 117),
    w(`${s.count}M151`, 551.5, 186, 'end'), w(s.release, 551.5, 337, 'end'),
    ...(s.rdy ? [w('RDY', 379, 186), w('RDY', 332, 511)] : []),
    w('SWAP', 186.5, 538.5), w('SMS', 259.5, 538.5, undefined, true), w('HSD', 332, 538.5), w('S-J', 478, 538.5),
  ],
});

const STATES: Record<string, [SmsRocket, string]> = {
  'sms-rk-sgl': [{ count: 38, release: 'SGL' }, '38 rockets, single, master arm off'],
  'sms-rk-pair': [{ count: 38, release: 'PAIR' }, '38 rockets, pair, master arm off'],
  'sms-rk-rdy': [{ count: 38, release: 'PAIR', rdy: true }, '38 rockets, pair, master arm on'],
  'sms-rk-away': [{ count: 36, release: 'PAIR', rdy: true }, 'one pair fired, 36 rockets left'],
  'sms-rk-safe': [{ count: 36, release: 'PAIR' }, '36 rockets, master arm off'],
};
export const smsRocketPages: Page[] = Object.entries(STATES).map(([id, [s]]) => sms(id, s));
export const smsRocketPageLabels: Record<string, string> = Object.fromEntries(Object.entries(STATES).map(([id, [, label]]) => [id, `SMS A-G rockets: ${label}`]));
