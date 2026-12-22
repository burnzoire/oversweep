import type { PanelSpec } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C Data Entry Display (DED), DCS: a five-line, 24-character display to
 * the right of the ICP. It has no controls of its own; the ICP drives it.
 *
 * Reference: the guide's p. 101 figure (1203 x 1069 JPEG, `pdfimages -j -f
 * 101 -l 101`, image 000), which shows each DED page in its bezel. The CNI
 * page (crop 0,280–285,400) is the trace reference; the T-ILS page (crop
 * 148,573–433,693) has the same bezel and grid. Both are square-on, so there
 * is no warp. Values below are pixels in the CNI crop.
 *
 * Character grid, fitted to the lit characters of both pages (cells with no
 * ink between them): pitch 9.92 px, 24 cells from x 22.5 (first cell centre
 * 27.5); five lines 16.25 px apart, centred 27 to 92; characters 12 px high
 * and about 7 px wide. Bezel 10.5–271.5 x 10.5–107.5 (panel-edge row 60,
 * column 140), screen inside it about 4.5 px in.
 *
 * Pages are drawn as the guide shows them (the CNI page with its example
 * frequencies and steerpoint, the T-ILS page with its example TACAN channel).
 * Procedures pick the page (cockpit:indicate `pages`); issue #350.
 */
const PX = 3.57;

/**
 * TACAN states of the T-ILS and CNI pages for the TACAN navigation procedure, laid out as the guide's tuning figures
 * (p. 237) show them: line 1 mode and ILS status, line 3 the beacon identifier and (while the asterisks are not on
 * the channel) the asterisks round CMD STRG, line 4 channel, line 5 band. The ILS side is the figure's: ON, CMD STRG,
 * 108.10, course 0°.
 */
const tcnLines = (o: { mode: 'REC' | 'T/R' | 'A/A TR'; bcn?: string; chan: string; band: 'X' | 'Y'; onChan?: boolean; edit?: boolean }) => [
  ` TCN ${o.mode.padEnd(8)}ILS  ON    `,
  '',
  o.onChan ? `${o.bcn ? `BCN ${o.bcn}` : ''}`.padEnd(15) + 'CMD STRG ' : `${o.bcn ? `BCN ${o.bcn}` : '       '}{*}      {*}CMD STRG `,
  o.onChan ? `CHAN{*}${o.edit ? `{${o.chan.padStart(3)}}` : o.chan.padStart(3)}{*}   FRQ  108.10 ` : `CHAN${o.chan.padStart(4)}    FRQ  108.10 `,
  `BAND ${o.band}(0)   CRS    0°   `,
];
/** The T-ILS page as an ILS is tuned: the asterisks round FRQ or CRS, a field being typed, CMD STRG lit with a localizer received. */
const ilsLines = (o: { frq: string; crs: string; on?: 'frq' | 'crs'; edit?: boolean; strg?: boolean }) => {
  const field = (name: 'frq' | 'crs', v: string, w: number) => {
    const text = o.on === name && o.edit ? `{${v.padStart(w)}}` : v.padStart(w);
    return o.on === name ? `{*}${text}{*}` : ` ${text} `;
  };
  return [
    ' TCN T/R     ILS  ON    ',
    '',
    `BCN BTM        ${o.strg ? '{CMD STRG}' : 'CMD STRG'} `,
    `CHAN  16    FRQ${field('frq', o.frq, 6)}`,
    `BAND X(0)   CRS${field('crs', o.crs, 5)}  `,
  ];
};
const cniLines = (t: string, stpt = 4, time = '14:14:18') => [
  ` UHF  330.50  STPT ^${String(stpt).padStart(3)} `,
  '                257°010 ',
  ` VHF  147.25   ${time} `,
  '                0:03:50 ',
  ` M   4   1337      ${t}`,
];
const cniTcn = (t: string) => cniLines(t);

/**
 * STPT page states for the steerpoint entry procedure, laid out as the guide's STPT figure (p. 207) and its DEST DIR
 * entry figures (pp. 212-213) show them: line 1 the steerpoint number (asterisks round it, the up/down field arrow)
 * and MAN sequencing, then LAT, LNG, ELEV and TOS. An empty steerpoint reads N 00°00.000', E000°00.000', 0FT, 00:00:00.
 * A field being typed is highlighted whole with its asterisks. The characters typed so far are drawn left to right
 * (the ° . ' marks as they are reached); the guide shows only the finished entry, so partial states are assumed.
 */
type SField = 'num' | 'lat' | 'lon' | 'elev' | 'tos';
interface SData { n: number; lat: string; lon: string; elev: string; tos: string }
const SP4: SData = { n: 4, lat: "N 35°44.295'", lon: "E037°02.898'", elev: '823FT', tos: '09:01:35' };
const SP5_EMPTY: SData = { n: 5, lat: "N 00°00.000'", lon: "E000°00.000'", elev: '0FT', tos: '00:00:00' };
const SP5_LAT = "N 36°35.822'", SP5_LON = "E036°35.014'", SP5_ELEV = '892FT';
/** A field's cells: columns either side of the value are blank, asterisk boxes (focus) or the highlighted whole (typing). */
const stptField = (value: string, width: number, focus: boolean, typed: boolean, pad = '') =>
  typed ? `{*${pad}${value.padEnd(width)}*}` : focus ? `{*}${pad}${value}{*}` : ` ${pad}${value} `;
const stptLines = (d: SData, focus?: SField, typed?: string) => {
  const on = (f: SField) => focus === f, ed = (f: SField) => focus === f && typed !== undefined;
  const num = ed('num') ? typed!.padStart(3) : String(d.n).padStart(3);
  return [
    '      STPT ' + (ed('num') ? `{*${num}*}` : on('num') ? `{*}${num}{*}` : ` ${num} `) + '^ MAN',
    '    LAT' + stptField(ed('lat') ? typed! : d.lat, 12, on('lat'), ed('lat')),
    '    LNG' + stptField(ed('lon') ? typed! : d.lon, 12, on('lon'), ed('lon')),
    '   ELEV' + stptField(ed('elev') ? `${typed}FT`.padStart(5) : d.elev.padStart(5), 5, on('elev'), ed('elev'), '  '),
    '    TOS' + stptField(ed('tos') ? typed! : d.tos, 8, on('tos'), ed('tos')),
  ];
};
/** A time typed as HHMMSS, its colons appearing as each pair is complete. */
const typedTime = (digits: string) => (digits.match(/.{1,2}/g) ?? []).join(':') + (digits.length % 2 === 0 && digits.length > 0 && digits.length < 6 ? ':' : '');
/** Hemisphere letter, digits and the marks between them, as far as they are typed (the marks appear once reached). */
const typedPosition = (hemi: string, digits: string, deg: number) => {
  const gap = deg === 2 ? ' ' : '';
  const d = digits.slice(0, deg), m = digits.slice(deg, deg + 2), f = digits.slice(deg + 2);
  return `${hemi}${digits ? gap : ''}${d}${d.length === deg ? '°' : ''}${m}${m.length === 2 ? '.' : ''}${f}${f.length === 3 ? "'" : ''}`;
};
export interface SPage { id: string; label: string; lines: string[] }
/** Steerpoint 5 is entered as N 36°35.822', E036°35.014', 892 ft: the figure values of the guide's STPT page. */
const stptPages = (): SPage[] => {
  const withLat = { ...SP5_EMPTY, lat: SP5_LAT }, withLon = { ...withLat, lon: SP5_LON }, done = { ...withLon, elev: SP5_ELEV };
  const out: SPage[] = [
    { id: 'cni-5', label: 'CNI page, steerpoint 5 selected', lines: cniLines('T 21X', 5) },
    { id: 'stpt-4', label: 'STPT page: steerpoint 4, asterisks on the number', lines: stptLines(SP4, 'num') },
    { id: 'stpt-5-edit', label: 'STPT: typing 5', lines: stptLines(SP5_EMPTY, 'num', '5') },
    { id: 'stpt-5-empty', label: 'STPT: steerpoint 5 selected, empty', lines: stptLines(SP5_EMPTY, 'num') },
    { id: 'stpt-lat-0', label: 'STPT: asterisks on LAT', lines: stptLines(SP5_EMPTY, 'lat') },
  ];
  const field = (key: SField, text: (i: number) => string, n: number, before: SData, after: SData, name: string, next?: SField) => {
    for (let i = 1; i <= n; i++) out.push({ id: `stpt-${key}-${i}`, label: `STPT: typing ${name} (key ${i} of ${n})`, lines: stptLines(before, key, text(i)) });
    out.push({ id: `stpt-${key}-done`, label: `STPT: ${name} accepted`, lines: stptLines(after, key) });
    if (next) out.push({ id: `stpt-${next}-0`, label: `STPT: asterisks on ${next === 'lon' ? 'LNG' : 'ELEV'}`, lines: stptLines(after, next) });
  };
  field('lat', i => typedPosition('N', '3635822'.slice(0, i - 1), 2), 8, SP5_EMPTY, withLat, 'latitude', 'lon');
  field('lon', i => typedPosition('E', '03635014'.slice(0, i - 1), 3), 9, withLat, withLon, 'longitude', 'elev');
  field('elev', i => '892'.slice(0, i), 3, withLon, done, 'elevation');
  return out;
};
const STPT_PAGES = stptPages();

/**
 * Time over steerpoint states (guide pp. 108-109, 207-208). On the STPT page the TOS of steerpoint 5 (as entered in the
 * steerpoint procedure) is set to 10:15:00, typed like the other fields (the colons appear as each pair is complete,
 * assumed). The CRUS TOS page is laid out as the p. 108 figure shows it (550 x 210 px, pitch 20.9 px, first cell centre
 * x 33): CRUS cols 7-10 with the mode select at 12-16 and the selected steerpoint at 22-23; TIME from col 7, DES TOS
 * from col 4, #n ETA from col 5, REQ G/S from col 4, times at cols 13-20 and the speed ending at col 19. Its values are
 * the p. 109 example's: 45 s early at 10:04:25 (ETA 10:14:15, 391 kt required), with steerpoint 5 selected so DES TOS
 * shows. The jet then slows to the required speed: the later times and ETAs are worked out for a deceleration of about
 * 1 kt a second from 421 to 390 kt ground speed, 69 NM out, on time 30 s later (illustrative).
 */
interface TosData { time: string; eta: string; req: number }
const crusTosLines = (d: TosData, on: boolean) => [
  `       CRUS ${on ? '{*TOS*}' : '{*}TOS{*}'}     5^`,
  `       TIME  ${d.time}`,
  '    DES TOS  10:15:00',
  `     #5 ETA  ${d.eta}`,
  `    REQ G/S   ${String(d.req).padStart(3)}KTS`,
];
const TOS_SP5: SData = { ...SP5_EMPTY, lat: SP5_LAT, lon: SP5_LON, elev: SP5_ELEV };
const TOS_EARLY: TosData = { time: '10:04:25', eta: '10:14:15', req: 391 };
/** Seconds after 10:04:25 for each slowing state, with its ETA and required ground speed. */
const TOS_SLOWING: (TosData & { s: number })[] = [
  { s: 10, time: '10:04:35', eta: '10:14:30', req: 391 },
  { s: 20, time: '10:04:45', eta: '10:14:45', req: 390 },
];
const TOS_ON_TIME: TosData = { time: '10:04:55', eta: '10:15:00', req: 390 };
const TOS_PAGES: SPage[] = [
  { id: 'tos-cni', label: 'CNI page, steerpoint 5, system time 10:03:40', lines: cniLines('T 21X', 5, '10:03:40') },
  { id: 'tos-stpt', label: 'STPT page: steerpoint 5, asterisks on the number, TOS 00:00:00', lines: stptLines(TOS_SP5, 'num') },
  { id: 'tos-stpt-lat', label: 'STPT page (TOS): asterisks on LAT', lines: stptLines(TOS_SP5, 'lat') },
  { id: 'tos-stpt-lon', label: 'STPT page (TOS): asterisks on LNG', lines: stptLines(TOS_SP5, 'lon') },
  { id: 'tos-stpt-elev', label: 'STPT page (TOS): asterisks on ELEV', lines: stptLines(TOS_SP5, 'elev') },
  { id: 'tos-stpt-tos', label: 'STPT page: asterisks on TOS', lines: stptLines(TOS_SP5, 'tos') },
  ...[1, 2, 3, 4, 5, 6].map(i => ({ id: `tos-stpt-t${i}`, label: `STPT page: typing the TOS (key ${i} of 6)`, lines: stptLines(TOS_SP5, 'tos', typedTime('101500'.slice(0, i))) })),
  { id: 'tos-stpt-done', label: 'STPT page: TOS 10:15:00 accepted', lines: stptLines({ ...TOS_SP5, tos: '10:15:00' }, 'tos') },
  { id: 'crus-tos', label: 'CRUS TOS page: TOS mode off, asterisks on TOS; 45 s early', lines: crusTosLines(TOS_EARLY, false) },
  { id: 'crus-tos-on', label: 'CRUS TOS page: TOS mode on (highlighted); 45 s early, ETA 10:14:15', lines: crusTosLines(TOS_EARLY, true) },
  ...TOS_SLOWING.map(d => ({ id: `crus-tos-on-${d.s}`, label: `CRUS TOS page: slowing, ETA ${d.eta}`, lines: crusTosLines(d, true) })),
  { id: 'crus-tos-on-time', label: 'CRUS TOS page: on time, ETA 10:15:00', lines: crusTosLines(TOS_ON_TIME, true) },
];
/**
 * INS page states for the after-start procedure (a Stored Heading alignment at Incirlik), laid out as the guide's INS
 * figure (p. 170) shows them: line 1 elapsed minutes / status, RDY and the selected steerpoint; then LAT, LNG, SALT and
 * THDG with G/S. The position is Incirlik's from the airfield data; the true heading is illustrative. The times are
 * assumed (the guide gives about 90 s for a Stored Heading alignment) and the asterisks sit on LAT as the figure shows.
 */
const insLines = (status: string, rdy: boolean, mode: 'align' | 'nav' = 'align') => [
  (`INS ${status}` + (rdy ? ' RDY' : '')).padEnd(21) + '  1',
  mode === 'align' ? "LAT {*}N 37°00.1'{*}" : "LAT  N 37°00.1'",
  "LNG  E035°25.6'",
  'SALT    191FT',
  'THDG  232.0°  G/S    0',
];
const INS_PAGES: SPage[] = [
  { id: 'ins-0', label: 'INS page: alignment started (0.0/99)', lines: insLines('00.0/99', false) },
  { id: 'ins-1', label: 'INS page: attitude attained, coarse alignment begins (0.5/90)', lines: insLines('00.5/90', false) },
  { id: 'ins-2', label: 'INS page: coarse alignment usable, RDY (0.8/62)', lines: insLines('00.8/62', true) },
  { id: 'ins-3', label: 'INS page: fine alignment under way, RDY (1.1/30)', lines: insLines('01.1/30', true) },
  { id: 'ins-4', label: 'INS page: fully aligned, RDY (1.5/10)', lines: insLines('01.5/10', true) },
  { id: 'ins-4-off', label: 'INS page: fully aligned, RDY blank (the flash)', lines: insLines('01.5/10', false) },
  { id: 'ins-nav', label: 'INS page: INS knob in NAV, RDY removed', lines: insLines('01.5/10', false, 'nav') },
];

/**
 * INS and INS INFLT ALGN pages for the alignment procedures, laid out as the guide's figures show them (INS pp. 170,
 * 174, 175, 177, 178; INFLT ALGN pp. 172, 178). The normal alignment is parked at Incirlik; the in-flight alignment
 * with GPS starts after departure from it; the one without GPS is the position fix scene at Abu al-Duhur. Elapsed
 * times, in-between statuses, positions and speeds are illustrative; the in-flight figures show the time standing
 * still, and are followed.
 */
interface InsPage { status: string; rdy?: boolean; focus?: 'lat' | 'lon' | 'alt'; typed?: string; lat: string; lon: string; alt: string; thdg: string; gs?: number; stpt?: number }
const alignLines = (p: InsPage) => {
  const field = (f: 'lat' | 'lon' | 'alt', value: string, width: number) => {
    if (p.focus !== f) return ` ${value} `;
    return p.typed === undefined ? `{*}${value}{*}` : `{*${p.typed.padEnd(width)}*}`;
  };
  return [
    (`INS ${p.status}` + (p.rdy ? ' RDY' : '')).padEnd(21) + `  ${p.stpt ?? 1}`,
    'LAT ' + field('lat', p.lat, 10),
    'LNG ' + field('lon', p.lon, 10),
    'SALT' + field('alt', p.alt.padStart(8), 8),
    `THDG ${p.thdg.padStart(6)}  G/S ${String(p.gs ?? 0).padStart(4)}`,
  ];
};
const inflightLines = (heading: string, fixNeeded: boolean, typed = false) => [
  `     INS INFLT ALGN    ${fixNeeded ? 4 : 1}`,
  '',
  '  COMPASS HDG ' + (typed ? `{*${heading.padStart(4)}*}` : `{*}${heading.padStart(4)}{*}`),
  fixNeeded ? '  FIX NECESSARY' : '',
  '',
];

const NORM_MOVED = { lat: "N 37°00.4'", lon: "E035°24.9'" };
const NORM_HERE = { lat: "N 37°00.1'", lon: "E035°25.6'" };
const normPage = (status: string, o: Partial<InsPage> = {}) => alignLines({ status, alt: '191FT', thdg: '232.0°', focus: 'alt', ...NORM_HERE, ...o });
const normTyping = (field: 'lat' | 'lon', status: string, hemi: string, digits: string, deg: number, before: Partial<InsPage>): SPage[] =>
  Array.from({ length: digits.length + 1 }, (_, i) => ({
    id: `align-norm-${field}-${i + 1}`,
    label: `INS page: typing ${field === 'lat' ? 'latitude' : 'longitude'} (key ${i + 1} of ${digits.length + 2})`,
    lines: normPage(status, { ...before, focus: field, typed: typedPosition(hemi, digits.slice(0, i), deg) }),
  }));

const gpsPage = (status: string, lat: string, lon: string, thdg: string, gs: number) => alignLines({ status, lat, lon, thdg, gs, alt: '15000FT', focus: 'lat' });
const noGpsPage = (status: string) => alignLines({ status, lat: "N 35°44.6'", lon: "E037°10.6'", thdg: '267.0°', gs: 350, alt: '3820FT', focus: 'lat', stpt: 4 });
const ALIGN_PAGES: SPage[] = [
  { id: 'align-norm-start', label: 'INS page: normal alignment started, last position shown', lines: normPage('00.0/99', { ...NORM_MOVED, thdg: '0.0°', focus: 'lat' }) },
  ...normTyping('lat', '00.2/95', 'N', '37001', 2, { ...NORM_MOVED, thdg: '0.0°' }),
  { id: 'align-norm-lat-done', label: 'INS page: latitude accepted', lines: normPage('00.3/94', { lon: NORM_MOVED.lon, thdg: '0.0°', focus: 'lat' }) },
  { id: 'align-norm-lon', label: 'INS page: asterisks on LNG', lines: normPage('00.4/92', { lon: NORM_MOVED.lon, thdg: '0.0°', focus: 'lon' }) },
  ...normTyping('lon', '00.5/90', 'E', '035256', 3, { lon: NORM_MOVED.lon }),
  { id: 'align-norm-lon-done', label: 'INS page: longitude accepted', lines: normPage('00.6/84', { focus: 'lon' }) },
  { id: 'align-norm-alt', label: 'INS page: asterisks on SALT', lines: normPage('00.7/79') },
  { id: 'align-norm-alt-done', label: 'INS page: altitude confirmed', lines: normPage('00.8/76') },
  { id: 'align-norm-70', label: 'INS page: coarse alignment (70)', lines: normPage('01.2/70') },
  { id: 'align-norm-rdy', label: 'INS page: usable alignment, RDY (62)', lines: normPage('01.6/62', { rdy: true }) },
  { id: 'align-norm-40', label: 'INS page: fine alignment (40)', lines: normPage('03.1/40', { rdy: true }) },
  { id: 'align-norm-20', label: 'INS page: fine alignment (20)', lines: normPage('05.6/20', { rdy: true }) },
  { id: 'align-norm-10', label: 'INS page: fully aligned, RDY (10)', lines: normPage('07.9/10', { rdy: true }) },
  { id: 'align-norm-10-off', label: 'INS page: fully aligned, RDY blank (the flash)', lines: normPage('07.9/10') },
  { id: 'align-norm-nav', label: 'INS page: INS knob in NAV after a normal alignment', lines: normPage('07.9/10') },
  { id: 'align-gps-algn', label: 'INS INFLT ALGN page with GPS', lines: inflightLines('0°', false) },
  { id: 'align-gps-99', label: 'INS page: in-flight alignment started', lines: gpsPage('00.0/99', "N 36°57.1'", "E035°18.4'", '0.0°', 0) },
  { id: 'align-gps-97', label: 'INS page: true heading attained', lines: gpsPage('00.0/97', "N 36°55.2'", "E035°15.5'", '232.0°', 441) },
  { id: 'align-gps-45', label: 'INS page: in-flight alignment (45)', lines: gpsPage('00.0/45', "N 36°50.9'", "E035°08.8'", '232.0°', 440) },
  { id: 'align-gps-10', label: 'INS page: in-flight alignment complete (10)', lines: gpsPage('00.0/10', "N 36°46.6'", "E035°02.1'", '232.0°', 439) },
  { id: 'align-nogps-algn', label: 'INS INFLT ALGN page without GPS: FIX NECESSARY', lines: inflightLines('0°', true) },
  ...['2', '26', '267'].map((h, i) => ({ id: `align-nogps-hdg-${i + 1}`, label: `INS INFLT ALGN: typing heading (${h})`, lines: inflightLines(`${h}°`, true, true) })),
  { id: 'align-nogps-hdg-done', label: 'INS INFLT ALGN: heading 267 accepted', lines: inflightLines('267°', true) },
  { id: 'align-nogps-98', label: 'INS page: in-flight alignment without GPS (98)', lines: noGpsPage('00.5/98') },
  { id: 'align-nogps-85', label: 'INS page: in-flight alignment without GPS (85)', lines: noGpsPage('00.5/85') },
  { id: 'align-nogps-75', label: 'INS page: ready for the position fix (75)', lines: noGpsPage('00.5/75') },
];

/**
 * LIST, MISC and HTS (manual threat class) pages for the advanced HTS procedure, laid out on the 24-cell grid as
 * the guide's p. 121 figure (1207 x 786 JPEG, image 000: the LIST and MISC pages and the empty HTS MAN page; cells
 * fitted 10 px apart) and the p. 538 HTS figure (550 x 209 px, pitch 20.9 px, first cell centre x 33) show them.
 * LIST and MISC: each entry's key character inverse. HTS: line 1 HTS MAN and the selected steerpoint with the
 * up/down arrow (cols 8-14, 22-23); entries 1-4 at col 1 and 5-8 at col 10, each a four-cell code field (cols 3-6,
 * 12-15) between its asterisk cells; an empty slot reads XXXX. The codes are the ALIC codes of Appendix B: 108 the
 * SA-6 STRAIGHT FLUSH, 115 the SA-11 FIRE DOME. The guide shows only finished entries: a code being typed is drawn
 * highlighted and right-aligned in its field, which is assumed.
 */
const LIST_LINES = ['          LIST', '{1}DEST {2}BNGO {3}VIP  {R}INTG', '{4}NAV  {5}MAN  {6}INS  {E}DLNK', '{7}CMDS {8}MODE {9}VRP  {0}MISC'];
const MISC_LINES = ['          MISC', '{1}CORR {2}MAGV {3}OFP  {R}HMCS', '{4}INSM {5}LASR {6}GPS  {E}HTS', '{7}DRNG {8}BULL {9}     {0}HARM'];
const htsLines = (codes: string[], focus: number, typing?: string) => {
  const field = (k: number) => {
    const v = (k === focus && typing !== undefined ? typing : codes[k] ?? '').padStart(4);
    const shown = v.trim() ? v : 'XXXX';
    return k === focus ? (typing !== undefined ? `{*${shown}*}` : `{*}${shown}{*}`) : ` ${shown} `;
  };
  return ['        HTS MAN       4^', ...[0, 1, 2, 3].map(r => ` ${r + 1}${field(r)}  ${r + 5}${field(r + 4)}`)];
};
/** MAN DED page (p. 119 figure): the EEGS wingspan under the asterisks; the ballistics below are not implemented. */
const manLines = (span: string, typing = false) => [
  '        MAN          1^', ' WSPAN ' + (typing ? `{*${span}FT*}` : `{*}${span}FT{*}`), '       MBAL', '       RNG  12000FT', '       TOF   4.25SEC',
];
const MAN_PAGES: SPage[] = [
  { id: 'man', label: 'MAN page (LIST, 5): wingspan 33 ft', lines: manLines(' 33') },
  { id: 'man-t1', label: 'MAN page: typing 3 as the wingspan', lines: manLines('  3', true) },
  { id: 'man-t2', label: 'MAN page: typing 37 as the wingspan', lines: manLines(' 37', true) },
  { id: 'man-done', label: 'MAN page: wingspan 37 ft', lines: manLines(' 37') },
];
/** CMDS pages (LIST, 7), laid out after the pp. 700-701 figures. */
const CMDS_PAGES: SPage[] = [
  { id: 'cmds-bingo', label: 'CMDS BINGO page: chaff 20, flares 10, voice messages on', lines: ['     CMDS  BINGO     4^', ' CH {*}20{*}', ' FL  10    FDBK   ON', ' O1   0    REQCTR ON', ' O2   0    BINGO  ON'] },
  { id: 'cmds-chaff-1', label: 'CMDS CHAFF page, manual program 1', lines: ['   CMDS CHAFF  PROG  1^', '     BQ {*}4{*}', '     BI   0.500', '     SQ   2', '     SI    2.00'] },
];
/**
 * BNGO and CRUS pages (guide pp. 110-118), laid out on the 24-cell grid as the guide's DED figures show them: BNGO a
 * title with the selected steerpoint, the SET line (asterisk cells round the value) and TOTAL; the CRUS pages four or five
 * rows from column 9. The values are the guide's figures (bingo 3,500 lb, total 10,636 lb; RNG 1,709 lb; HOME 3,533 lb and
 * 38,968 ft; EDR 44:09 and Mach 0.52). A bingo value being typed is drawn highlighted and right-aligned, which is assumed.
 */
const bngoLines = (set: string, mode: 'focus' | 'typing' | 'plain') => [
  '        BINGO       2^',
  '',
  '     SET ' + (mode === 'typing' ? `{*${(set + 'LBS').padStart(8)}*}` : mode === 'focus' ? `{*}${set.padStart(5)}LBS{*}` : ` ${set.padStart(5)}LBS `),
  '     TOTAL   10636LBS',
  '',
];
const FUEL_PAGES: SPage[] = [
  { id: 'bngo', label: 'BNGO page (LIST, 2): bingo 2,500 lb, total 10,636 lb', lines: bngoLines('2500', 'focus') },
  ...['3', '35', '350', '3500'].map((t, i) => ({ id: `bngo-t${i + 1}`, label: `BNGO page: typing ${t}`, lines: bngoLines(t, 'typing') })),
  { id: 'bngo-done', label: 'BNGO page: bingo 3,500 lb', lines: bngoLines('3500', 'focus') },
  { id: 'crus-rng', label: 'CRUS RNG page: steerpoint 5, 1,709 lb over it', lines: ['         CRUS {*}RNG{*}', '         STPT  5^', '         FUEL    1709LBS', '', '         WIND 256°  9KTS'] },
  { id: 'crus-home', label: 'CRUS HOME page: home point 12, 3,533 lb over it, optimum altitude 38,968 ft', lines: ['         CRUS {*}HOME{*}', '         HMPT 12^', '         FUEL   3533LBS', '      OPT ALT 38968FT', '         WIND 257°  9KTS'] },
  { id: 'crus-edr', label: 'CRUS EDR page: 44 minutes to bingo, optimum Mach 0.52', lines: ['         CRUS {*}EDR{*}', '         STPT  5^', '      TO BNGO 00:44:09', '      OPT MACH 0.52', '         WIND 257°  9KTS'] },
];
/**
 * BULL page (MISC, 8), as the p. 357 figure (550 x 207 px, pitch 20.8 px; BULL from col 6) and p. 121 show it: line 1
 * BULLSEYE between its asterisk cells (cols 5-14), highlighted whole when bullseye is on; line 2 the bullseye point,
 * steerpoint 25, at cols 13-14 with the up/down arrow at col 16. The guide shows only the on state: off is drawn with
 * BULLSEYE plain between inverse asterisks, as other DED select fields (HMCS, TCN) show it.
 */
const bullLines = (on: boolean) => [`     ${on ? '{*BULLSEYE*}' : '{*}BULLSEYE{*}'}`, '      BULL   25 ^'];
const BULL_PAGES: SPage[] = [
  { id: 'bull-off', label: 'BULL page (MISC, 8): bullseye off, steerpoint 25', lines: bullLines(false) },
  { id: 'bull-on', label: 'BULL page: bullseye on (highlighted), steerpoint 25', lines: bullLines(true) },
];
const HTS_PAGES: SPage[] = [
  { id: 'list', label: 'LIST page', lines: LIST_LINES },
  { id: 'misc', label: 'MISC page (LIST, 0)', lines: MISC_LINES },
  { id: 'hts-1', label: 'HTS page: manual class empty, asterisks on entry 1', lines: htsLines([], 0) },
  ...['1', '10', '108'].map((t, i) => ({ id: `hts-1-t${i + 1}`, label: `HTS page: typing ${t} in entry 1`, lines: htsLines([], 0, t) })),
  { id: 'hts-1-done', label: 'HTS page: entry 1 is 108 (SA-6)', lines: htsLines(['108'], 0) },
  { id: 'hts-2', label: 'HTS page: asterisks on entry 2', lines: htsLines(['108'], 1) },
  ...['1', '11', '115'].map((t, i) => ({ id: `hts-2-t${i + 1}`, label: `HTS page: typing ${t} in entry 2`, lines: htsLines(['108'], 1, t) })),
  { id: 'hts-2-done', label: 'HTS page: entry 2 is 115 (SA-11)', lines: htsLines(['108', '115'], 1) },
];

/**
 * LASR page (guide p. 503: TGP code, LST code, A-G laser mode, laser start time, the selected steerpoint), for the GBU-12
 * procedure. The guide's figure was not traced: the order is the guide's numbered key (items 1-5), the rows and columns
 * are assumed. The pod's code starts at 1688 (assumed) and is typed over like an HTS entry (highlighted, right-aligned).
 * LASER ST TIME is 0: no automatic lasing (p. 511), so the pilot lases by hand.
 */
const lasrLines = (tgp: string, typing = false) => [
  '        LASR         4^',
  ' TGP CODE  ' + (typing ? `{*${tgp}*}` : `{*}${tgp}{*}`),
  ' LST CODE   1688',
  ' A-G MODE   CMBT',
  ' LASER ST TIME  0',
];
const LASR_PAGES: SPage[] = [
  { id: 'lasr', label: 'LASR page: TGP code 1688, asterisks on it', lines: lasrLines('1688') },
  ...['1', '15', '156', '1564'].map((t, i) => ({ id: `lasr-t${i + 1}`, label: `LASR page: typing ${t} as the TGP code`, lines: lasrLines(t.padStart(4), true) })),
  { id: 'lasr-done', label: 'LASR page: TGP code 1564', lines: lasrLines('1564') },
  ...(['lst', 'mode', 'trng'] as const).map(on => ({
    id: `lasr-${on}`,
    label: { lst: 'LASR page: asterisks on the LST code', mode: 'LASR page: asterisks on the A-G laser mode, CMBT', trng: 'LASR page: A-G laser mode TRNG' }[on],
    lines: [
      '        LASR         4^', ' TGP CODE  1564', on === 'lst' ? ' LST CODE  {*}1688{*}' : ' LST CODE   1688',
      on === 'lst' ? ' A-G MODE   CMBT' : ` A-G MODE  {*}${on === 'trng' ? 'TRNG' : 'CMBT'}{*}`, ' LASER ST TIME  0',
    ],
  })),
];

/**
 * Pop-up planning pages (guide pp. 347-348 figures for TGT-TO-VRP and TGT-TO-PUP, p. 214 figures for DEST OA1): the
 * numbers are the briefing card of the offset pop-up procedure (illustrative). TGT-TO-VRP and TGT-TO-PUP show the title
 * between asterisks (the text highlighted once the mode is enabled), then TGT with the up/down arrow, TBRG, RNG and
 * ELEV; DEST OA1 shows the steerpoint with its arrow, then RNG, BRG and ELEV. A field being typed is highlighted whole
 * with its asterisks and shows the digits typed so far, which the guide does not show (as on the STPT page). The
 * first DEST page is drawn from the guide's UTM DEST figure, whose steerpoint there is 21; the P1>, P2> tags are kept
 * only where the figures show them.
 */
type PopKind = 'oa1' | 'vrp' | 'pup';
type PopVals = Record<string, string>;
const popValue = (label: string, value: string, focus: boolean, typed?: string) =>
  `   ${label.padEnd(5)}` + (typed !== undefined ? `{*${typed.padStart(9)}*}` : focus ? `{*}${value.padStart(9)}{*}` : `${value.padStart(10)} `);
const popRender = (kind: PopKind) => (v: PopVals, focus?: string, typed?: string, on = false) => {
  if (kind === 'oa1') {
    return ['DEST OA1{*} 4{*}^', ...['rng', 'brg', 'elev'].map(f => popValue(f.toUpperCase(), v[f], focus === f, focus === f ? typed : undefined))];
  }
  const name = kind === 'vrp' ? 'TGT-TO-VRP' : 'TGT-TO-PUP';
  return [
    '    ' + (on ? `{*${name}*}` : focus === 'title' ? `{*}${name}{*}` : ` ${name} `),
    '   TGT   4 ^',
    ...['brg', 'rng', 'elev'].map(f => popValue(f === 'brg' ? 'TBRG' : f.toUpperCase(), v[f], focus === f, focus === f ? typed : undefined)),
  ];
};
const fmtBrg = (d: string) => `${d.slice(0, 3)}.${d.slice(3)}°`;
/** The pages while one field is entered: asterisks on it (`-0`), the digits typed so far (`-1`…), then accepted (`-done`). */
const popField = (kind: PopKind, field: string, digits: string, before: PopVals, format: (d: string) => string): { pages: SPage[]; after: PopVals } => {
  const draw = popRender(kind), name = field === 'brg' && kind !== 'oa1' ? 'bearing' : { rng: 'range', brg: 'bearing', elev: 'elevation' }[field]!;
  const pages: SPage[] = [{ id: `${kind}-${field}-0`, label: `${kind.toUpperCase()}: asterisks on the ${name}`, lines: draw(before, field) }];
  [...digits].forEach((_, n) => pages.push({ id: `${kind}-${field}-${n + 1}`, label: `${kind.toUpperCase()}: typing the ${name} (key ${n + 1} of ${digits.length})`, lines: draw(before, field, digits.slice(0, n + 1)) }));
  const after = { ...before, [field]: format(digits) };
  pages.push({ id: `${kind}-${field}-done`, label: `${kind.toUpperCase()}: ${name} accepted`, lines: draw(after, field) });
  return { pages, after };
};
const POP_PAGES: SPage[] = (() => {
  const out: SPage[] = [
    { id: 'dest-utm', label: 'DEST page 1: steerpoint 4 selected', lines: ['UTM DEST{*} 4{*}^', '   GRID  31N   CNVRT', '   SQUARE  AA', 'EAST/NORTH', '  66021/00000    P1>'] },
    { id: 'dest-dir', label: 'DEST DIR page: steerpoint 4', lines: ['DEST DIR{*} 4{*}^', `    LAT ${SP4.lat}`, `    LNG ${SP4.lon}`, `   ELEV ${SP4.elev}`, `    TOS ${SP4.tos}  P2>`] },
  ];
  const oa0: PopVals = { rng: '0 FT', brg: '0.0°', elev: '0FT' }, none: PopVals = { brg: '0.0°', rng: '0FT', elev: '0FT' };
  out.push({ id: 'oa1-0', label: 'DEST OA1 page: steerpoint 4, nothing entered', lines: popRender('oa1')(oa0) });
  const rng = popField('oa1', 'rng', '14000', oa0, d => `${d} FT`), brg = popField('oa1', 'brg', '2680', rng.after, fmtBrg), elev = popField('oa1', 'elev', '1500', brg.after, d => `${d}FT`);
  out.push(...rng.pages, ...brg.pages, ...elev.pages);
  for (const [kind, range] of [['vrp', '25500'], ['pup', '20500']] as const) {
    const draw = popRender(kind), tb = popField(kind, 'brg', '2700', none, fmtBrg), rg = popField(kind, 'rng', range, tb.after, d => `${d}FT`);
    out.push({ id: `${kind}-0`, label: `TGT-TO-${kind.toUpperCase()} page: target 4, nothing entered`, lines: draw(none) }, ...tb.pages, ...rg.pages,
      { id: `${kind}-title`, label: `TGT-TO-${kind.toUpperCase()}: asterisks on the title`, lines: draw(rg.after, 'title') },
      { id: `${kind}-on`, label: `TGT-TO-${kind.toUpperCase()}: ${kind.toUpperCase()} enabled`, lines: draw(rg.after, undefined, undefined, true) });
  }
  // VIP-TO-TGT (p. 353): the range from a visual initial point is in nautical miles.
  out.push({ id: 'vip-on', label: 'VIP-TO-TGT page: VIP steerpoint 3, VIP enabled', lines: [
    '    {*VIP-TO-TGT*}', '   VIP   3 ^', popValue('TBRG', '90.0°', false), popValue('RNG', '4.2 NM', false), popValue('ELEV', '0FT', false),
  ] });
  return out;
})();

/**
 * MARK page states for the markpoint procedure, laid out as the guide's MARK figures show them (p. 219 figure, 550 x
 * 209 px, pitch 20.9 px, first cell centre x 33; p. 220 with the highlighted STPT; p. 225 OFLY, before and after the
 * store): line 1 MARK, the sensor option in a four-cell field between its asterisk cells (cols 6-11), the displayed
 * markpoint and the up/down arrow (cols 15-17) and, once it is the selected steerpoint, STPT highlighted (cols 19-22);
 * then LAT and LNG (hemisphere col 6), ELEV right-aligned to col 13 and MGRS. Markpoint 26 is stored over Abu
 * al-Duhur's runway midpoint (the map's airfield data: N 35°43.938', E037°06.246', 820 ft; MGRS computed from them).
 */
type MarkField = 'sensor' | 'lat' | 'lon' | 'elev';
interface MarkData { lat: string; lon: string; elev: string; mgrs: string }
const EMPTY_MARK: MarkData = { lat: "N 00°00.000'", lon: "E000°00.000'", elev: '0FT', mgrs: '31NAA 66021/0' };
const OVERFLY_MARK: MarkData = { lat: "N 35°43.938'", lon: "E037°06.246'", elev: '820FT', mgrs: '37SCV 28541/55914' };

function markLines(sensor: 'HUD' | 'FCR' | 'TGP' | 'OFLY', data: MarkData, focus: MarkField = 'sensor', typed?: string, selected = false, slot = 26) {
  const field = (key: MarkField, value: string, width: number, pad = '') => {
    const editing = focus === key && typed !== undefined;
    return stptField(editing ? typed : value, width, focus === key, editing, pad);
  };
  const elevation = `${focus === 'elev' && typed !== undefined ? typed + 'FT' : data.elev}`.padStart(5);
  return [
    ' MARK ' + field('sensor', sensor.padEnd(4), 4) + '   ' + slot + '^' + (selected ? ' {STPT}' : ''),
    '  LAT' + field('lat', data.lat, 12),
    '  LNG' + field('lon', data.lon, 12),
    ' ELEV' + stptField(elevation, 5, focus === 'elev', focus === 'elev' && typed !== undefined, '   '),
    ' MGRS ' + data.mgrs,
  ];
}

export const MANUAL_MARK_KEYS = { lat: '23635822', lon: '603635014', elev: '892', correction: '982' };
const MANUAL_MARK_LAT = { ...EMPTY_MARK, lat: typedPosition('N', MANUAL_MARK_KEYS.lat.slice(1), 2), mgrs: '' };
const MANUAL_MARK_POSITION = {
  ...MANUAL_MARK_LAT, lon: typedPosition('E', MANUAL_MARK_KEYS.lon.slice(1), 3), mgrs: '37SBA 83847/52889',
};
const MANUAL_MARK = { ...MANUAL_MARK_POSITION, elev: MANUAL_MARK_KEYS.elev + 'FT' };
const CORRECTED_MARK = { ...MANUAL_MARK, elev: MANUAL_MARK_KEYS.correction + 'FT' };

function manualMarkPages(): SPage[] {
  const pages: SPage[] = [];
  const add = (id: string, label: string, data: MarkData, focus: MarkField, typed?: string, selected = false) => {
    pages.push({ id: `mark-manual-${id}`, label: `MARK page: ${label}`, lines: markLines('HUD', data, focus, typed, selected) });
  };
  const edit = (id: keyof typeof MANUAL_MARK_KEYS, field: MarkField, before: MarkData, after: MarkData, text: (keys: string) => string) => {
    const keys = MANUAL_MARK_KEYS[id];
    add(`${id}-0`, `asterisks on ${field}`, before, field);
    for (let i = 1; i <= keys.length; i++) {
      add(`${id}-${i}`, `typing ${id} (key ${i} of ${keys.length})`, before, field, text(keys.slice(0, i)));
    }
    add(`${id}-done`, `${id} accepted`, after, field);
  };
  edit('lat', 'lat', EMPTY_MARK, MANUAL_MARK_LAT, keys => typedPosition('N', keys.slice(1), 2));
  edit('lon', 'lon', MANUAL_MARK_LAT, MANUAL_MARK_POSITION, keys => typedPosition('E', keys.slice(1), 3));
  edit('elev', 'elev', MANUAL_MARK_POSITION, MANUAL_MARK, keys => keys);
  add('saved', 'markpoint 26 with original elevation', MANUAL_MARK, 'sensor');
  add('saved-lat', 'markpoint 26 with LAT in focus', MANUAL_MARK, 'lat');
  add('saved-lon', 'markpoint 26 with LNG in focus', MANUAL_MARK, 'lon');
  edit('correction', 'elev', MANUAL_MARK, CORRECTED_MARK, keys => keys);
  add('corrected-lon', 'corrected markpoint 26 with LNG in focus', CORRECTED_MARK, 'lon');
  add('corrected-lat', 'corrected markpoint 26 with LAT in focus', CORRECTED_MARK, 'lat');
  add('corrected', 'corrected markpoint 26', CORRECTED_MARK, 'sensor');
  add('selected', 'corrected markpoint 26 selected', CORRECTED_MARK, 'sensor', undefined, true);
  return pages;
}
const MARK_PAGES: SPage[] = [
  { id: 'cni-2', label: 'CNI page, steerpoint 2 selected', lines: cniLines('T 21X', 2) },
  { id: 'cni-3', label: 'CNI page, steerpoint 3 selected', lines: cniLines('T 21X', 3) },
  { id: 'mark-hud', label: 'MARK page: HUD sensor option, markpoint 26 empty', lines: markLines('HUD', EMPTY_MARK) },
  { id: 'mark-ofly', label: 'MARK page: OFLY sensor option, markpoint 26 empty', lines: markLines('OFLY', EMPTY_MARK) },
  { id: 'mark-26', label: 'MARK page: markpoint 26 stored (OFLY)', lines: markLines('OFLY', OVERFLY_MARK) },
  { id: 'mark-26-stpt', label: 'MARK page: markpoint 26 is the selected steerpoint (STPT)', lines: markLines('OFLY', OVERFLY_MARK, 'sensor', undefined, true) },
  { id: 'mark-hud-26', label: 'MARK page: markpoint 26 stored (HUD)', lines: markLines('HUD', OVERFLY_MARK) },
  { id: 'mark-hud-26-stpt', label: 'MARK page: markpoint 26 is the selected steerpoint (HUD, STPT)', lines: markLines('HUD', OVERFLY_MARK, 'sensor', undefined, true) },
  { id: 'mark-tgp', label: 'MARK page: TGP sensor option, markpoint 26 empty', lines: markLines('TGP', EMPTY_MARK) },
  { id: 'mark-tgp-next', label: 'MARK page: TGP sensor option, markpoint 27 empty', lines: markLines('TGP', EMPTY_MARK, 'sensor', undefined, false, 27) },
  { id: 'mark-tgp-26', label: 'MARK page: markpoint 26 stored (TGP)', lines: markLines('TGP', MANUAL_MARK) },
  { id: 'mark-tgp-selected', label: 'MARK page: markpoint 26 is the selected steerpoint (TGP, STPT)', lines: markLines('TGP', MANUAL_MARK, 'sensor', undefined, true) },
  { id: 'mark-fcr', label: 'MARK page: FCR sensor option, markpoint 26 empty', lines: markLines('FCR', EMPTY_MARK) },
  { id: 'mark-fcr-26', label: 'MARK page: markpoint 26 stored (FCR)', lines: markLines('FCR', OVERFLY_MARK) },
  { id: 'mark-fcr-26-stpt', label: 'MARK page: markpoint 26 is the selected steerpoint (FCR, STPT)', lines: markLines('FCR', OVERFLY_MARK, 'sensor', undefined, true) },
  { id: 'cni-26', label: 'CNI page, markpoint 26 selected', lines: cniLines('T 21X', 26) },
  ...manualMarkPages(),
];

/**
 * FIX, AUTO ACAL and MAN ACAL pages for the navigation update procedures, laid out as the guide's figures show them
 * (FIX p. 192, AUTO ACAL p. 186, MAN ACAL p. 198; columns read off the figures). A sensor option that can be used is
 * highlighted with its asterisks, as the figures draw HUD, RALT and GPS; one that cannot (GPS with no satellites
 * tracked) is not. Steerpoint 4 is the checkpoint at Abu al-Duhur's runway midpoint, 820 ft. The deltas before a
 * sensor has measured anything and after ENTR are drawn as zero: the guide shows neither.
 */
const fixLines = (sensor: 'HUD' | 'FCR', delta: string) => [
  `       FIX {*${sensor} *}`,
  '     STPT      4^',
  `     DELTA${delta.padStart(11)}`,
  '     SYS ACCUR MED',
  '     GPS ACCUR NO TRK',
];
const acalLines = (alt: string, pos: string) => [
  ' ACAL {*RALT*} ALT     4^',
  '       MAN',
  '       ELEV      820FT',
  `  ALT  DELTA${alt.padStart(10)}`,
  `  POS  DELTA${pos.padStart(10)}`,
];
const NAV_UPDATE_PAGES: SPage[] = [
  { id: 'cni-4', label: 'CNI page, steerpoint 4 selected', lines: cniLines('T 21X', 4) },
  ...(['HUD', 'FCR'] as const).flatMap(s => [
    { id: `fix-${s.toLowerCase()}`, label: `FIX page: ${s} sensor option, no delta yet`, lines: fixLines(s, '0.00NM') },
    { id: `fix-${s.toLowerCase()}-delta`, label: `FIX page: ${s} sensor option, delta 0.67 NM`, lines: fixLines(s, '0.67NM') },
    { id: `fix-${s.toLowerCase()}-done`, label: `FIX page: ${s} fix accepted`, lines: fixLines(s, '0.00NM') },
  ]),
  { id: 'acal-auto', label: 'AUTO ACAL page: GPS selected but not tracking, DTS acquiring', lines: [
    ' AUTO ACAL {*}GPS {*}    4^',
    ' NAV FILTER  AUTO',
    ' GPS ACCUR   NO TRK',
    '       DTS  ACQ      H:L',
    '                     V:L',
  ] },
  { id: 'acal-man', label: 'MAN ACAL page: RALT, ALT update, nothing frozen', lines: acalLines('0FT', '0.00NM') },
  { id: 'acal-man-frozen', label: 'MAN ACAL page: deltas frozen over the steerpoint (115 ft, 0.02 NM)', lines: acalLines('115FT', '0.02NM') },
  { id: 'acal-man-done', label: 'MAN ACAL page: altitude calibration accepted', lines: acalLines('0FT', '0.00NM') },
];

/**
 * CNI, UHF, VHF and backup pages for the radio procedures, on the columns of the guide's figures (CNI p. 103 and, with a
 * preset tuned, p. 257; UHF p. 253; VHF p. 255; BACKUP p. 254; AM GUARD p. 256; preset entry p. 258). Assumed, as no
 * figure shows them: the frequency shown in GUARD and BACKUP on the CNI page, a preset number without the
 * increment/decrement symbol, and digits as they are typed.
 */
interface Cni { uhf?: string; vhf?: string; arrow?: 'stpt' | 'uhf'; uhfStatus?: string; vhfStatus?: string; iff?: string }
/** A frequency starts one cell left of a preset number. */
const radioField = (v: string) => (v.includes('.') ? v : ' ' + v).padEnd(6);
const radioCni = ({ uhf = '330.50', vhf = '147.25', arrow = 'stpt', uhfStatus = '', vhfStatus = '', iff = '' }: Cni) => [
  ` UHF${arrow === 'uhf' ? ' ^' : '  '}${radioField(uhf)}  STPT ${arrow === 'stpt' ? '^' : ' '}  4 `,
  ` ${uhfStatus.padEnd(15)}257°010 `,
  ` VHF  ${radioField(vhf)}   14:14:18 `,
  ` ${vhfStatus.padEnd(15)}0:03:50 `,
  ` M   4   1337 ${iff.padEnd(5)}T 21X`,
];
interface ComPage { radio: 'UHF' | 'VHF'; tuned: string; pre: number; preFreq: string; mode?: string; on?: 'pad' | 'num' | 'freq'; typed?: string }
const comPage = ({ radio, tuned, pre, preFreq, mode, on = 'pad', typed }: ComPage) => {
  const uhf = radio === 'UHF';
  const box = (field: 'pad' | 'num' | 'freq', value: string, width: number) => {
    if (on !== field) return ` ${value.padStart(width)} `;
    return typed === undefined ? `{*}${value.padStart(width)}{*}` : `{*${typed.padStart(width)}*}`;
  };
  return [
    (uhf ? '     UHF     ' : '        VHF  ') + (mode ?? (uhf ? 'BOTH' : 'ON')),
    '  ' + tuned,
    ' '.repeat(13) + box('pad', tuned, 6),
    '  PRE ' + box('num', String(pre), 2) + '^' + (uhf ? '      TOD' : ''),
    '    ' + box('freq', preFreq, 6) + '      NB',
  ];
};
/** A frequency as its digits are keyed: the point follows the third. */
const keyedFrequency = (digits: string) => (digits.length > 3 ? `${digits.slice(0, 3)}.${digits.slice(3)}` : digits);
const radioTyping = (id: string, label: string, digits: string, page: ComPage, drawn = keyedFrequency): SPage[] =>
  [...digits].map((_, i) => {
    const typed = drawn(digits.slice(0, i + 1));
    return { id: `${id}-${i + 1}`, label: `${label}: typing ${typed}`, lines: comPage({ ...page, typed }) };
  });

const UHF_4: ComPage = { radio: 'UHF', tuned: '330.50', pre: 4, preFreq: '238.75' };
const UHF_6: ComPage = { ...UHF_4, pre: 6, preFreq: '269.00' };
const UHF_6_NEW: ComPage = { ...UHF_6, preFreq: '360.40' };
const VHF_8: ComPage = { radio: 'VHF', tuned: '147.25', pre: 8, preFreq: '143.85' };
const asTyped = (digits: string) => digits;
const RADIO_PAGES: SPage[] = [
  { id: 'rad-cni', label: 'CNI page: UHF 330.50, VHF 147.25', lines: radioCni({}) },
  { id: 'rad-cni-5', label: 'CNI page: UHF preset 5', lines: radioCni({ uhf: '5' }) },
  { id: 'rad-cni-5-arrow', label: 'CNI page: UHF preset 5, increment/decrement symbol beside UHF', lines: radioCni({ uhf: '5', arrow: 'uhf' }) },
  { id: 'rad-cni-6-arrow', label: 'CNI page: UHF preset 6, increment/decrement symbol beside UHF', lines: radioCni({ uhf: '6', arrow: 'uhf' }) },
  { id: 'rad-cni-vhf', label: 'CNI page: UHF preset 6, VHF 134.25', lines: radioCni({ uhf: '6', vhf: '134.25', arrow: 'uhf' }) },
  { id: 'rad-cni-pre6', label: 'CNI page: UHF preset 6', lines: radioCni({ uhf: '6' }) },
  { id: 'rad-cni-uhf-grd', label: 'CNI page: UHF in GUARD (GRD)', lines: radioCni({ uhf: '243.00', uhfStatus: 'GRD' }) },
  { id: 'rad-cni-vhf-grd', label: 'CNI page: VHF in GUARD (GRD)', lines: radioCni({ uhf: '6', vhf: '121.50', vhfStatus: 'GRD' }) },
  { id: 'rad-cni-bup', label: 'CNI page: C & I at BACK UP, UHF preset 1', lines: radioCni({ uhf: '1', uhfStatus: 'BUP', vhfStatus: 'BUP', iff: 'BUP' }) },
  { id: 'rad-cni-bup-6', label: 'CNI page: BACK UP, UHF preset 6', lines: radioCni({ uhf: '6', uhfStatus: 'BUP', vhfStatus: 'BUP', iff: 'BUP' }) },
  { id: 'rad-uhf', label: 'UHF page: tuned 330.50, preset 4', lines: comPage(UHF_4) },
  ...radioTyping('rad-uhf-t', 'UHF page', '5', UHF_4, asTyped),
  { id: 'rad-uhf-p5', label: 'UHF page: preset 5 on the preset field', lines: comPage({ ...UHF_4, pre: 5, preFreq: '251.10' }) },
  { id: 'rad-uhf-p6', label: 'UHF page: preset 6 on the preset field, 269.00', lines: comPage(UHF_6) },
  { id: 'rad-uhf-num', label: 'UHF page: asterisks on the preset number', lines: comPage({ ...UHF_6, on: 'num' }) },
  { id: 'rad-uhf-freq', label: 'UHF page: asterisks on the preset frequency', lines: comPage({ ...UHF_6, on: 'freq' }) },
  ...radioTyping('rad-uhf-edit', 'UHF page, preset 6', '36040', { ...UHF_6, on: 'freq' }),
  { id: 'rad-uhf-edited', label: 'UHF page: preset 6 is 360.40', lines: comPage({ ...UHF_6_NEW, on: 'freq' }) },
  { id: 'rad-uhf-reopen', label: 'UHF page: tuned 330.50, preset 6 is 360.40', lines: comPage(UHF_6_NEW) },
  ...radioTyping('rad-uhf-tune', 'UHF page', '6', UHF_6_NEW, asTyped),
  // A tuned preset reads as its channel number, not its frequency (p. 253).
  { id: 'rad-uhf-both', label: 'UHF page: preset 6 tuned, BOTH', lines: comPage({ ...UHF_6_NEW, tuned: '6' }) },
  { id: 'rad-uhf-main', label: 'UHF page: preset 6 tuned, MAIN', lines: comPage({ ...UHF_6_NEW, tuned: '6', mode: 'MAIN' }) },
  { id: 'rad-uhf-bup', label: 'UHF page in BACKUP format: preset 6, 360.40', lines: ['        UHF  ON', '', '         BACKUP', '', '         6 360.40'] },
  { id: 'rad-vhf', label: 'VHF page: tuned 147.25, preset 8', lines: comPage(VHF_8) },
  ...radioTyping('rad-vhf-t', 'VHF page', '13425', VHF_8),
  { id: 'rad-vhf-guard', label: 'VHF page in AM GUARD format', lines: ['        VHF  ON', '', '        AM  GUARD'] },
];

const { pt, mm } = tracer(PX);
const src = 'DCS F-16C guide p. 101';
const C: [number, number] = [141, 59];
const rel = (x: number, y: number): [number, number] => [mm(x - C[0]), mm(y - C[1])];

/**
 * DLNK pages for the datalink (TNDL) procedures, on the columns of the guide's figures (NET STATUS p. 459 and p. 462,
 * TNDL p. 460 and pp. 463-464, TNDL STN p. 461 and p. 465; 550 x 211 px crops, grid fitted to pitch 21 px, first cell
 * centre x 30). The scene: Viper 1-2 (callsign VR12, number 2 of four), fighter channel 11, mission channel 22,
 * steerpoint 4 selected. NET STATUS: GPS TIME ON (asterisks on it as the page opens), TIME blank with GPS as the time
 * source, NTR OFF, SYNC from blank to FINE. TNDL: FC, MC and SC down the left (three digits), the callsign letters
 * (cols 11-12, asterisks 10 and 13, the up/down symbol at 14) and number (cols 16-17, asterisks 15 and 18), FL (field
 * 16-18) and XMT (field 16-19); the letter being set is inverse inside the asterisks (p. 463). TNDL STN: members 1-4
 * and 5-8, each with its TDOA T cell and STN (member 1: asterisks 1 and 3 round T, 3 and 9 round the STN), OWN # at the
 * right (asterisks 21 and 23). As the STN page opens the asterisks are on member 1's T field (p. 461). An STN being
 * typed is drawn highlighted with its asterisks, digits right-aligned (the guide shows only the full entry).
 */
const dlStpt = (n: number) => `${String(n).padStart(3)}^`;
const netLines = (sync: string) => [
  `     NET STATUS     ${dlStpt(4)}`,
  'GPS TIME{*}ON {*}',
  '    TIME',
  '     NTR OFF',
  `    SYNC ${sync}`.padEnd(21) + 'P1>',
];
type TndlField = 'fc' | 'mc' | 'vnum' | 'let1' | 'let2' | 'fl' | 'xmt';
const tndlLines = (on: TndlField, xmt: string) => {
  const box = (f: TndlField | 'sc', v: string) => (on === f ? `{*}${v}{*}` : ` ${v} `);
  const letters = on === 'let1' ? '{*}{V}R{*}^' : on === 'let2' ? '{*}V{R}{*}^' : ' VR  ';
  return [
    `         TNDL       ${dlStpt(4)}`,
    `   FC${box('fc', '011')}${letters}${box('vnum', '12')}`,
    `   MC${box('mc', '022')}  FL ${box('fl', 'NO ')}`,
    `   SC${box('sc', '001')} XMT ${box('xmt', xmt.padEnd(4))}`,
    '                     P2>',
  ];
};
type Stn = [string, string, string, string];
/** `on`: the field in asterisks (a member's STN, a member's TDOA T field `T<k>`, or OWN #); `team`: members marked T, in the TDOA sub-team (p. 545). */
const stnLines = (stn: Stn, on?: number | `T${number}` | 'own', typed?: string, team: number[] = []) => {
  const stnField = (k: number) => {
    const v = stn[k - 1];
    if (on === k) return typed !== undefined ? `{*${typed.padStart(5)}*}` : `{*}${v}{*}`;
    return on === `T${k}` ? `{*}${v} ` : ` ${v} `;
  };
  const tField = (k: number) => `${on === `T${k}` ? '{*}' : ' '}${team.includes(k) ? 'T' : ' '}`;
  const row = (k: number) => `${k}${tField(k)}${stnField(k)}${k + 4}   00000 `;
  return [
    `       TNDL   STN   ${dlStpt(4)}`,
    row(1) + 'OWN',
    row(2) + (on === 'own' ? '#{*}2{*}' : '# 2'),
    row(3),
    row(4) + ' P3>',
  ];
};
const STN_OLD: Stn = ['01111', '01112', '01113', '01140'];
const STN_NEW: Stn = ['01111', '01112', '01113', '01114'];
const DL_MKPT_DATA: SData = { n: 501, lat: "N 36°13.920'", lon: "E037°17.360'", elev: '1290FT', tos: '00:00:00' };
const DL_SEAD_DATA: SData = { n: 107, lat: "N 36°25.814'", lon: "E037°08.700'", elev: '1460FT', tos: '00:00:00' };
const DL_PAGES: SPage[] = [
  { id: 'dl-cni-4', label: 'CNI page, steerpoint 4 selected', lines: cniLines('T 21X', 4) },
  { id: 'dl-cni-501', label: 'CNI page, steerpoint 501 (the received markpoint) selected', lines: cniLines('T 21X', 501) },
  { id: 'dl-cni-107', label: 'CNI page, steerpoint 107 (the received SEAD target) selected', lines: cniLines('T 21X', 107) },
  { id: 'dl-stpt-open', label: 'STPT page: steerpoint 501, asterisks on the number', lines: stptLines(DL_MKPT_DATA, 'num') },
  ...['1', '10', '107'].map((t, i) => ({ id: `dl-stpt-t${i + 1}`, label: `STPT page: typing ${t}`, lines: stptLines(DL_MKPT_DATA, 'num', t) })),
  { id: 'dl-stpt-107', label: 'STPT page: steerpoint 107, the SEAD target\'s position', lines: stptLines(DL_SEAD_DATA, 'num') },
  { id: 'dl-net-blank', label: 'NET STATUS page: GPS TIME ON, SYNC blank', lines: netLines('') },
  { id: 'dl-net-inprog', label: 'NET STATUS page: SYNC INPROG', lines: netLines('INPROG') },
  { id: 'dl-net-coarse', label: 'NET STATUS page: SYNC COARSE', lines: netLines('COARSE') },
  { id: 'dl-net-fine', label: 'NET STATUS page: SYNC FINE', lines: netLines('FINE') },
  { id: 'dl-tndl-fc', label: 'TNDL page: asterisks on FC (fighter channel 11)', lines: tndlLines('fc', 'NONE') },
  { id: 'dl-tndl-mc', label: 'TNDL page: asterisks on MC (mission channel 22)', lines: tndlLines('mc', 'NONE') },
  { id: 'dl-tndl-vnum', label: 'TNDL page: asterisks on the callsign number (12)', lines: tndlLines('vnum', 'NONE') },
  { id: 'dl-tndl-let1', label: 'TNDL page: callsign letters, first letter (V) selected', lines: tndlLines('let1', 'NONE') },
  { id: 'dl-tndl-let2', label: 'TNDL page: callsign letters, second letter (R) selected', lines: tndlLines('let2', 'NONE') },
  { id: 'dl-tndl-fl', label: 'TNDL page: asterisks on FL (NO)', lines: tndlLines('fl', 'NONE') },
  { id: 'dl-tndl-xmt', label: 'TNDL page: asterisks on XMT (NONE)', lines: tndlLines('xmt', 'NONE') },
  { id: 'dl-tndl-xmt-hi', label: 'TNDL page: XMT HI', lines: tndlLines('xmt', 'HI') },
  { id: 'dl-tndl-xmt-med', label: 'TNDL page: XMT MED', lines: tndlLines('xmt', 'MED') },
  { id: 'dl-tndl-xmt-lo', label: 'TNDL page: XMT LO', lines: tndlLines('xmt', 'LO') },
  { id: 'dl-stn', label: 'TNDL STN page as opened: asterisks on member 1\'s T field, member 4 at 01140', lines: stnLines(STN_OLD, 'T1') },
  ...[1, 2, 3, 4].map(k => ({ id: `dl-stn-${k}`, label: `TNDL STN page: asterisks on member ${k}'s STN`, lines: stnLines(STN_OLD, k) })),
  ...[1, 2, 3, 4, 5].map(n => ({ id: `dl-stn-4-t${n}`, label: `TNDL STN page: typing member 4's STN (${'01114'.slice(0, n)})`, lines: stnLines(STN_OLD, 4, '01114'.slice(0, n)) })),
  { id: 'dl-stn-4-done', label: 'TNDL STN page: member 4\'s STN 01114 accepted', lines: stnLines(STN_NEW, 4) },
  { id: 'dl-stn-own', label: 'TNDL STN page: asterisks on OWN # (2)', lines: stnLines(STN_NEW, 'own') },
  // TDOA sub-team (p. 545): the asterisks on each member's T field in turn; a keypad press adds the member (T).
  ...[1, 2, 3, 4].flatMap(k => {
    const before = [1, 2, 3, 4].filter(m => m < k), after = [...before, k];
    return [
      ...(k > 1 ? [{ id: `dl-stn-t${k}-stn`, label: `TNDL STN page: asterisks on member ${k - 1}'s STN, T on ${before.join(', ')}`, lines: stnLines(STN_NEW, k - 1, undefined, before) }] : []),
      { id: `dl-stn-t${k}`, label: `TNDL STN page: asterisks on member ${k}'s T field${before.length ? `, T on ${before.join(', ')}` : ''}`, lines: stnLines(STN_NEW, `T${k}`, undefined, before) },
      { id: `dl-stn-t${k}-on`, label: `TNDL STN page: member ${k} added to the TDOA sub-team (T on ${after.join(', ')})`, lines: stnLines(STN_NEW, `T${k}`, undefined, after) },
    ];
  }),
];

/**
 * HMCS DISPLAY and HMCS ALIGN pages (MISC, RCL; guide pp. 553-555), laid out on the 24-cell grid as the p. 553 and p. 554
 * figures (550 x 209 px, pitch 20.9 px, first cell centre x 33) show them: the title from col 6, the steerpoint and the
 * up/down arrow at cols 21 and 23, the fields from col 2 with their asterisk cells either side. An alignment in progress
 * highlights its whole field with the asterisks, as the p. 555 figures show it.
 */
type HmcsAlign = 'COARSE' | 'AZ/EL' | 'ROLL';
const hmcsAlignLines = (on: HmcsAlign, running = false) => [
  '      HMCS ALIGN     1 ^',
  ...(['COARSE', 'AZ/EL', 'ROLL'] as const).map(f => (f !== on ? `  ${f}` : running ? ` {*${f}*}` : ` {*}${f}{*}`)),
  '',
];
const HMCS_PAGES: SPage[] = [
  { id: 'hmcs-display', label: 'HMCS DISPLAY page: HUD and cockpit blanking on, declutter LVL1, RWR display on', lines: ['      HMCS DISPLAY   1 ^', '  {HUD BLNK}', '  {CKPT BLNK}', '  DECLUTTER{*} LVL1{*}', '  RWR DSPLY  ON'] },
  { id: 'hmcs-align', label: 'HMCS ALIGN page: asterisks on COARSE', lines: hmcsAlignLines('COARSE') },
  { id: 'hmcs-align-coarse', label: 'HMCS ALIGN page: COARSE alignment running (highlighted)', lines: hmcsAlignLines('COARSE', true) },
  { id: 'hmcs-align-azel', label: 'HMCS ALIGN page: asterisks on AZ/EL', lines: hmcsAlignLines('AZ/EL') },
  { id: 'hmcs-align-azel-on', label: 'HMCS ALIGN page: AZ/EL alignment running (highlighted)', lines: hmcsAlignLines('AZ/EL', true) },
  { id: 'hmcs-align-roll', label: 'HMCS ALIGN page: asterisks on ROLL', lines: hmcsAlignLines('ROLL') },
  { id: 'hmcs-align-roll-on', label: 'HMCS ALIGN page: ROLL alignment running (highlighted)', lines: hmcsAlignLines('ROLL', true) },
];

export const ded: PanelSpec = {
  id: 'ded',
  title: 'Data entry display (DED)',
  canvas: [mm(285), mm(120)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide (EN, 16 August 2026)',
    page: 101,
    image: 'p. 101 DED pages figure (1203 x 1069 JPEG), CNI page crop 0,280–285,400',
    rectify: 'none: square-on; crop with PIL Image.crop((0, 280, 285, 400))',
    pxPerMm: PX,
    scale: 'No shared component on the DED. Its lettering was measured against the ICP in the p. 44 instrument panel overview: the ICP corner screws are 169 px apart there (136.4 mm on the ICP drawing, 1.24 px/mm) and the CNI text line (first to last character) about 78 px, so it is 63 mm long; it is 225 px in the figure, so the guide figure 3.57 px/mm. The bezel is then 73 mm wide and the characters 3.4 mm high.',
    shown: { display: 'cni' },
    unresolved: [
      'Physical size is scaled from the perspective overview (the DED sits in the instrument panel, angled slightly toward the pilot), so it may be a few per cent off.',
      'The DED font is drawn with a bold monospace face, not the display\'s own dot shapes. The up/down field arrow (CNI line 1) is drawn as two triangles.',
      'The asterisks that bracket the selected field show in the guide as lit boxes with a dark asterisk; they are drawn inverse. The left box on the T-ILS page spills into the next cell in the guide; it is drawn in its own cell.',
      'The TACAN states (T-ILS pages and the two extra CNI pages) follow the guide\'s tuning figures on p. 237. How the display shows a digit as it is typed (here right-aligned and highlighted, as the figure shows 21) and the first asterisk position after the page opens are read from that figure. The ILS side is the figure\'s own (ON, CMD STRG, 108.10, course 0°) and is not part of the TACAN procedure.',
      'The STPT page states (steerpoint 5, empty and as entered) follow the guide\'s STPT figure (p. 207) and DEST DIR entry figures (pp. 212–213): column places from the figures. The guide does not show a field part-typed, so the characters typed so far are drawn left to right, with the ° . and \' marks added as they are reached, and the elevation as typed digits before FT; that, and whether the asterisks stay on a field after ENTR, are assumed. TOS is left at 00:00:00 there; the time over steerpoint states type it like the other fields, the colons appearing as each pair of digits is complete (assumed).',
      'CRUS TOS pages (p. 108 figure; values from the p. 109 example, 45 s early, with steerpoint 5 selected so DES TOS shows): the slowing and on-time values are worked out for an illustrative deceleration, not read off the guide. Whether the CRUS key opens TOS or RNG first with no CRUS mode enabled is not stated (p. 108 says SEQ as necessary).',
      'TDOA sub-team (TNDL STN page, p. 545): the T sits between the member number and its STN, the asterisks round it (cols 1 and 3), as both p. 545 figures show. The pages add members 1 to 4 in order, as the second figure ends with all four marked; the DCS switch Down stops on each member\'s STN field between one T field and the next (the guide steps between them in one move).',
      'DLNK pages (pp. 459-465): column places from the figures. The callsign, channels, FL and STNs are the datalink scene\'s. How an STN shows part-typed (digits right-aligned, highlighted with its asterisks) is assumed, as is which fields the DCS switch stops on between FC and the callsign number and between the STNs (the guide\'s steps move from FC to the callsign number, and from one member\'s STN to the next, in one move each).',
      'Cold and dark, the DED is blank; the CNI page is shown when the reader picks it.',
      'The instrument panel around the bezel is not in the figure.',
    ],
  },
  plate: [],
  engraving: [],
  placements: [
    { component: 'text-display', indicator: 'display', at: pt(...C), display: {
      bezel: [mm(261), mm(97)], screen: [mm(252), mm(88)],
      cols: 24, rows: 5, pitch: [mm(9.92), mm(16.25)], origin: rel(27.46, 26.5), cap: mm(12), width: mm(8),
      pages: [
        { id: 'cni', lines: [
          ' UHF  330.50  STPT ^  4 ',
          '                257°010 ',
          ' VHF  147.25   14:14:18 ',
          '                0:03:50 ',
          ' M   4   1337      T 21X',
        ] },
        { id: 't-ils', lines: [
          ' TCN T/R     ILS  ON    ',
          '',
          'BCN DAN{*}      {*}CMD STRG ',
          'CHAN  21    FRQ  109.30 ',
          'BAND X(0)   CRS   50°   ',
        ] },
        // ILS tuning states for the night ILS landing.
        { id: 'ils-tils', lines: ilsLines({ frq: '108.10', crs: '0°' }) },
        { id: 'ils-frq', lines: ilsLines({ frq: '108.10', crs: '0°', on: 'frq' }) },
        { id: 'ils-f1', lines: ilsLines({ frq: '1', crs: '0°', on: 'frq', edit: true }) },
        { id: 'ils-f2', lines: ilsLines({ frq: '11', crs: '0°', on: 'frq', edit: true }) },
        { id: 'ils-f3', lines: ilsLines({ frq: '110', crs: '0°', on: 'frq', edit: true }) },
        { id: 'ils-f4', lines: ilsLines({ frq: '1103', crs: '0°', on: 'frq', edit: true }) },
        { id: 'ils-f5', lines: ilsLines({ frq: '11030', crs: '0°', on: 'frq', edit: true }) },
        { id: 'ils-frq-done', lines: ilsLines({ frq: '110.30', crs: '0°', on: 'frq', strg: true }) },
        { id: 'ils-crs', lines: ilsLines({ frq: '110.30', crs: '0°', on: 'crs', strg: true }) },
        { id: 'ils-c1', lines: ilsLines({ frq: '110.30', crs: '1°', on: 'crs', edit: true, strg: true }) },
        { id: 'ils-c2', lines: ilsLines({ frq: '110.30', crs: '12°', on: 'crs', edit: true, strg: true }) },
        { id: 'ils-c3', lines: ilsLines({ frq: '110.30', crs: '124°', on: 'crs', edit: true, strg: true }) },
        { id: 'ils-set', lines: ilsLines({ frq: '110.30', crs: '124°', on: 'crs', strg: true }) },
        // TACAN procedure states: MIDS LVT off (no TACAN field), on with the old setting, and the T-ILS page as it is tuned.
        { id: 'cni-blank', lines: cniTcn('     ') },
        { id: 'cni-1x', lines: cniTcn('T  1X') },
        { id: 'tils-rec-1x', lines: tcnLines({ mode: 'REC', chan: '1', band: 'X' }) },
        { id: 'tils-tr-1x', lines: tcnLines({ mode: 'T/R', chan: '1', band: 'X' }) },
        { id: 'tils-tr-1x-chan', lines: tcnLines({ mode: 'T/R', chan: '1', band: 'X', onChan: true }) },
        { id: 'tils-tr-2-edit', lines: tcnLines({ mode: 'T/R', chan: '2', band: 'X', onChan: true, edit: true }) },
        { id: 'tils-tr-21-edit', lines: tcnLines({ mode: 'T/R', chan: '21', band: 'X', onChan: true, edit: true }) },
        { id: 'tils-tr-21x', lines: tcnLines({ mode: 'T/R', bcn: 'DAN', chan: '21', band: 'X', onChan: true }) },
        // Air-to-air refuelling states: the CNI page, then the T-ILS page in air-to-air TACAN and back in REC.
        { id: 'cni-aa', lines: cniTcn(' 04.2') },
        { id: 'tils-aatr-1y', lines: tcnLines({ mode: 'A/A TR', chan: '1', band: 'Y' }) },
        { id: 'tils-rec-1y', lines: tcnLines({ mode: 'REC', chan: '1', band: 'Y' }) },
        // Steerpoint entry procedure states (STPT page, steerpoint 5).
        // SEAD page (p. 544 figure, 550 x 209 px; grid fitted: pitch 21 px, first cell centre x 55): the designated SEAD target's position, elevation and time on target.
        { id: 'sead', lines: ['   SEAD', ' LAT  N 36°26.2\'', ' LNG  E037°07.7\'', ' ELV  1442FT', ' TOT  00:05:34'] },
        ...STPT_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...TOS_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...INS_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...ALIGN_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...CMDS_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...HTS_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...BULL_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...FUEL_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...MAN_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...LASR_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...POP_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...MARK_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...NAV_UPDATE_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...RADIO_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...DL_PAGES.map(({ id, lines }) => ({ id, lines })),
        ...HMCS_PAGES.map(({ id, lines }) => ({ id, lines })),
      ],
    } },
  ],
  controls: [],
  indicators: [
    {
      id: 'display', name: 'DED', type: 'display', restPage: 'off',
      pages: [{ id: 'off', label: 'Off (blank)' }, { id: 'cni', label: 'CNI page' }, { id: 't-ils', label: 'T-ILS page (TACAN/ILS)' }, { id: 'ils-tils', label: 'T-ILS: ILS on' }, { id: 'ils-frq', label: 'T-ILS: asterisks on FRQ' }, { id: 'ils-f1', label: 'T-ILS: typing frequency, digit 1' }, { id: 'ils-f2', label: 'T-ILS: typing frequency, digit 2' }, { id: 'ils-f3', label: 'T-ILS: typing frequency, digit 3' }, { id: 'ils-f4', label: 'T-ILS: typing frequency, digit 4' }, { id: 'ils-f5', label: 'T-ILS: typing frequency, digit 5' }, { id: 'ils-frq-done', label: 'T-ILS: 110.30' }, { id: 'ils-crs', label: 'T-ILS: asterisks on CRS' }, { id: 'ils-c1', label: 'T-ILS: typing course, digit 1' }, { id: 'ils-c2', label: 'T-ILS: typing course, digit 2' }, { id: 'ils-c3', label: 'T-ILS: typing course, digit 3' }, { id: 'ils-set', label: 'T-ILS: 110.30, course 124' }, { id: 'sead', label: 'SEAD page (designated HTS target)' },
        { id: 'cni-blank', label: 'CNI page, MIDS LVT off (no TACAN field)' }, { id: 'cni-1x', label: 'CNI page, TACAN 1X' },
        { id: 'tils-rec-1x', label: 'T-ILS: REC, channel 1, band X' }, { id: 'tils-tr-1x', label: 'T-ILS: T/R, channel 1, band X' },
        { id: 'tils-tr-1x-chan', label: 'T-ILS: asterisks on CHAN' }, { id: 'tils-tr-2-edit', label: 'T-ILS: typing 2' },
        { id: 'tils-tr-21-edit', label: 'T-ILS: typing 21' }, { id: 'tils-tr-21x', label: 'T-ILS: 21X, beacon DAN' },
        { id: 'cni-aa', label: 'CNI page, air-to-air TACAN range 4.2 NM' }, { id: 'tils-aatr-1y', label: 'T-ILS: A/A TR, channel 1, band Y' }, { id: 'tils-rec-1y', label: 'T-ILS: REC, channel 1, band Y' },
        ...STPT_PAGES.map(({ id, label }) => ({ id, label })),
        ...TOS_PAGES.map(({ id, label }) => ({ id, label })),
        ...INS_PAGES.map(({ id, label }) => ({ id, label })),
        ...ALIGN_PAGES.map(({ id, label }) => ({ id, label })),
        ...CMDS_PAGES.map(({ id, label }) => ({ id, label })),
        ...HTS_PAGES.map(({ id, label }) => ({ id, label })),
        ...BULL_PAGES.map(({ id, label }) => ({ id, label })),
        ...FUEL_PAGES.map(({ id, label }) => ({ id, label })),
        ...MAN_PAGES.map(({ id, label }) => ({ id, label })),
        ...LASR_PAGES.map(({ id, label }) => ({ id, label })),
        ...POP_PAGES.map(({ id, label }) => ({ id, label })),
        ...MARK_PAGES.map(({ id, label }) => ({ id, label })),
        ...NAV_UPDATE_PAGES.map(({ id, label }) => ({ id, label })),
        ...RADIO_PAGES.map(({ id, label }) => ({ id, label })),
        ...DL_PAGES.map(({ id, label }) => ({ id, label })),
        ...HMCS_PAGES.map(({ id, label }) => ({ id, label }))],
      restNote: 'blank',
      description: 'Five lines of 24 characters. The CNI page (communications, navigation, IFF) is the home page: UHF and VHF frequencies or channels, the selected steerpoint number, the wind direction (magnetic) and speed, the system time (Zulu), the hack time when one is set, the IFF/transponder modes and Mode 3 code (not implemented in DCS), and the TACAN channel and band. The ICP override buttons and, from the CNI page, the priority function keys call up other pages; DCS RTN returns to CNI. The STPT page (key 4) shows the selected steerpoint\'s position, elevation and time over steerpoint, and edits them. The T-ILS page (key 1) sets the TACAN mode, channel and band and the ILS frequency and course. Asterisks mark the field that new data goes into.',
      source: src,
    },
  ],
};
