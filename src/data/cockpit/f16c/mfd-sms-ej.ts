import type { MfdDisplay } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C SMS Emergency Jettison (E-J) page (guide p. 372), for the shared MFD (`mfd.ts`). Words are placed from the
 * guide's figure onto the grid of the other SMS pages (`mfd-sms-bomb.ts`). The figure shows every count at 0, so it is
 * the page once the sequence has run; the page before that is not documented.
 */
const PX = 4.8;
const { mm } = tracer(PX);
const SC: [number, number] = [329.5, 330];
type Page = MfdDisplay['pages'][number];
type Word = Page['words'][number];
const w = (t: string, x: number, y: number, inv?: boolean): Word => ({ t, at: [mm(x - SC[0]), mm(y - SC[1])], ...(inv ? { inv } : {}) });
const DASHES = '-------';

export const smsEmergencyJettisonPages: Page[] = [{
  id: 'sms-ej', words: [
    w('E-J', 186, 117),
    w('0 TK370', 260.5, 256.5), w(DASHES, 261, 281.5), w(DASHES, 261, 300),
    w('0 TK370', 416.5, 256.5), w(DASHES, 417, 281.5), w(DASHES, 417, 300),
    w('0 TER', 186.5, 325), w('0 GB12', 193.5, 343), w(DASHES, 200, 367.5),
    w('0 BRU', 465, 325), w('0 GB38', 471.5, 343), w(DASHES, 478, 367.5),
    w('SWAP', 186.5, 538.5), w('SMS', 259.5, 538.5, true), w('S-J', 478, 538.5),
  ],
}];
export const smsEmergencyJettisonPageLabels: Record<string, string> = { 'sms-ej': 'SMS Emergency Jettison page: tanks, TER with GBU-12 and BRU with GBU-38 all at 0' };
