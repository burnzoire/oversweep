import type { MarkdownInstance } from 'astro';
import registry from './encyclopedia.json';
import { reviewTrainers } from './experiences';
import { airfieldRoles, basings, branches, coverageStatuses, eras, nations, sims, validateCatalogue } from './airfield-model.mjs';
import { purchaseSims, validatePurchases } from './purchase.mjs';

// Encyclopedia records. Like modules, `publication` decides whether a record
// ships in normal builds and is independent of `maturity`, which is internal
// and never shown. Each record's text and structured data live in
// content/encyclopedia/<category>/<slug>.md, where the SME review reads them.
export type EncyclopediaRecord = (typeof registry)[number] & { publication: 'published' | 'excluded' };

export const records = registry as EncyclopediaRecord[];
export const includedRecords = records.filter(r => r.publication === 'published' || reviewTrainers);
export const recordRoute = (r: EncyclopediaRecord) => `encyclopedia/${r.category}/${r.slug}/`;
export const categoryRecords = (category: string) => includedRecords.filter(r => r.category === category);

export interface Source {
  n: number;
  title: string;
  publisher: string;
  date?: string;
  url: string;
  accessed: string;
  note?: string;
}

// Published engagement limits. Distances in km, heights in m; null where the
// cited sources give no figure, which the figures draw dashed.
export interface Envelope {
  basis: string;
  minRangeKm: number | null;
  maxRangeKm: number;
  minAltM: number | null;
  maxAltM: number | null;
  cite: number[];
  // What the limits are when they are not the default (engagement limits for
  // missiles, effective limits for guns), e.g. a gun's maximum reach.
  labels?: { range: string; altitude: string };
}

export interface Radar {
  name: string;
  nato?: string;
  role: string;
  band?: string;
}

// A photo self-hosted under public/, credited to where it was found. Any
// record may carry one; the licence is checked on the source page first.
export interface Photo {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  author: string;
  date?: string;
  licence: string;
  sourceUrl: string;
  accessed: string;
}

export interface BatteryItem {
  kind: 'radar' | 'launcher' | 'reload' | 'command' | 'gunner' | 'gun';
  label: string;
  count?: number;
  missiles?: number;
}

// Threat Systems are listed in these groups. Missiles are grouped by where
// they come from; missiles and guns carry an engagement envelope, and
// early-warning radars carry detection coverage instead.
export const threatGroups = [
  { slug: 'sam', title: 'Soviet and Russian surface-to-air missiles' },
  { slug: 'sam-western', title: 'Western surface-to-air missiles' },
  { slug: 'sam-chinese', title: 'Chinese surface-to-air missiles' },
  { slug: 'aaa', title: 'Anti-aircraft guns' },
  { slug: 'ewr', title: 'Early-warning radars' },
] as const;
export type ThreatGroup = (typeof threatGroups)[number]['slug'];

export interface Coverage {
  basis: string;
  rangeKm: number;
  altM: number | null;
  cite: number[];
}

export interface ThreatData {
  group: ThreatGroup;
  // The NATO or other reporting name (SA-21 Growler, CH-SA-9), or for a
  // Western system its common name (Patriot).
  nato: string;
  // Short label for figures and record navigation where the title's first
  // word is not enough, e.g. "Patriot" rather than "MIM-104".
  short?: string;
  designation: string;
  role: string;
  inService: string;
  // How a missile is guided or a gun aimed; early-warning radars have none.
  guidance?: string;
  seeker?: 'radar' | 'infrared';
  mobility: string;
  envelope?: Envelope;
  coverage?: Coverage;
  radars: Radar[];
  radarsCite?: number[];
  // Symbols from the cited RWR threat table; empty when the system has none.
  rwr: { symbol: string; emitter: string }[];
  rwrNote?: string;
  photo?: Photo;
  battery?: { pattern: 'ring' | 'rings' | 'group'; spacing?: string; cite: number[]; items: BatteryItem[] };
  sources: Source[];
}

// A photograph with its credit. `src` is a file under public/, such as
// encyclopedia/aircraft/f-16.jpg; `sourceUrl` is the page the photo and its
// licence were taken from.
export interface Photo {
  src: string;
  alt: string;
  caption: string;
  author: string;
  licence: string;
  licenceUrl?: string;
  sourceUrl: string;
  accessed: string;
  // 'contain' shows the whole picture instead of cropping it to the frame,
  // for long, thin subjects such as a bomb photographed side on.
  fit?: 'contain';
}

// One sim product behind an aircraft or map record, rendered as the data
// plate's Purchase row (rules in purchase.mjs).
export interface Purchase {
  sim: keyof typeof purchaseSims;
  product: string;
  by: string;
  links?: { store: string; url: string }[];
  free?: string;
  unavailable?: string;
}

// Aircraft records: the data plate gives cited text for the variant named in
// `variant`; `quick` holds plain numbers for the category's comparison table.
export interface AircraftData {
  group: 'jet' | 'propeller' | 'helicopter' | 'tanker';
  // Short label for the record nav when the title's first word is not enough.
  short?: string;
  name: string;
  variant: string;
  role: string;
  origin: string;
  manufacturer: string;
  crew: string;
  firstFlight: string;
  inService: string;
  status: string;
  powerplant: string;
  maxSpeed: string;
  ceiling: string;
  range: string;
  armament: string[];
  sensors?: string[];
  // Tankers: the refuelling systems the variant carries.
  refuelling?: string[];
  // The first photo leads the page; the others follow the record text.
  photos: Photo[];
  quick: { firstFlight: number; maxSpeedKt: number | null; ceilingFt: number | null };
  purchase?: Purchase[];
  sources: Source[];
}

export const aircraftGroups = [
  { slug: 'jet', title: 'Jet aircraft' },
  { slug: 'propeller', title: 'Propeller aircraft' },
  { slug: 'helicopter', title: 'Helicopters' },
  { slug: 'tanker', title: 'Tankers' },
] as const;

// Groups on the ordnance list, in display order. Groups without records are
// not shown, so later ordnance batches only add records.
export const ordnanceGroups = [
  { slug: 'air-to-air', title: 'Air-to-air missiles' },
  { slug: 'guided-air-to-ground', title: 'Guided air-to-ground weapons' },
  { slug: 'gun', title: 'Aircraft guns' },
  { slug: 'bomb', title: 'General-purpose bombs' },
  { slug: 'cluster', title: 'Cluster bombs' },
  { slug: 'fire-practice', title: 'Fire bombs and practice bombs' },
  { slug: 'rocket', title: 'Rockets' },
] as const;

// Ordnance records: the data plate gives cited text for the weapon and the
// variants it names; `quick` holds the comparison table's columns: weight in
// kilograms and the year or decade the weapon entered service.
export interface OrdnanceData {
  group: (typeof ordnanceGroups)[number]['slug'];
  // Short label for the record nav when the title's first word is not enough.
  short?: string;
  name: string;
  type: string;
  origin: string;
  inService: string;
  weight: string;
  dimensions: string;
  // Bombs, rockets and missiles fill the warhead to delivery rows; guns leave
  // them out and fill the gun rows instead.
  warhead?: string;
  guidance?: string;
  motor?: string;
  fuzing?: string;
  delivery?: string;
  range?: string;
  calibre?: string;
  action?: string;
  rateOfFire?: string;
  muzzleVelocity?: string;
  ammunition?: string;
  carriers: string[];
  variants?: string[];
  // The first photo leads the page; the others follow the record text.
  photos: Photo[];
  quick: { introduced: string | null; weightKg: number | null };
  sources: Source[];
}

// Groups on the Radar & Sensors list, in display order. Groups without
// records are not shown, so later sensor batches only add records.
export const sensorGroups = [
  { slug: 'fighter-radar', title: 'Fighter radars' },
  { slug: 'rwr', title: 'Radar warning receivers' },
  { slug: 'targeting-pod', title: 'Targeting pods and laser spot trackers' },
  { slug: 'helicopter-sensor', title: 'Helicopter sensors' },
  { slug: 'countermeasure', title: 'Countermeasures: dispensers and jamming pods' },
] as const;

// Sensor records: the data plate gives cited text for the sensor and the
// variants it names; `quick` holds the comparison table's columns. Pods fill
// the laser rows; radars and warning receivers fill band, modes and display.
export interface SensorData {
  group: (typeof sensorGroups)[number]['slug'];
  short?: string;
  name: string;
  type: string;
  origin: string;
  manufacturer: string;
  inService: string;
  weight?: string;
  dimensions?: string;
  // Radio frequency band (radars) or the band a receiver covers (RWRs).
  band?: string;
  sensors?: string;
  modes?: string;
  laser?: string;
  spotTracker?: string;
  range?: string;
  // What the crew sees: the display and the cues the sensor gives.
  display?: string;
  carriers: string[];
  variants?: string[];
  // The first photo leads the page; the others follow the record text.
  photos: Photo[];
  quick: { introduced: string | null; designates?: boolean; band?: string };
  sources: Source[];
}

// An official chart reproduced as an image, such as an FAA airport diagram.
// `chart` names the edition, since charts are reissued every few weeks.
export interface Chart {
  src: string;
  alt: string;
  caption: string;
  chart: string;
  publisher: string;
  sourceUrl: string;
  accessed: string;
}

// A runway drawn to scale from its published threshold coordinates, for
// fields with no public airport diagram: [latitude, longitude] in degrees.
export interface RunwayLine {
  id: string;
  widthFt: number;
  ends: [[number, number], [number, number]];
}

// Airfields & Carriers records. The model, its controlled lists and the
// validation the build runs are in airfield-model.mjs; these types describe
// the frontmatter it checks. Dates are "YYYY", "YYYY-MM" or "YYYY-MM-DD".
export type Nation = keyof typeof nations;
export type Branch = keyof typeof branches;
export type Sim = keyof typeof sims;

// When a fact applies: `from` and `to` bound it; `asOf` is when a source
// described it as current; `ended` marks a past period with no known end.
// All are optional, and none means no date is known.
export interface Period { from?: string; to?: string; asOf?: string; ended?: boolean }

export interface AirfieldName extends Period { name: string; former?: boolean; cite: string }
export interface Operator extends Period { name: string; detail?: string; nation: Nation; branch: Branch; cite: string }
export interface Unit extends Period {
  name: string;
  nation: Nation;
  branch: Branch;
  // Left out when the sources do not say whether the unit is based or visiting.
  basing?: keyof typeof basings;
  aircraft?: string[];
  cite: string;
}
export interface Runway {
  id: string;
  // A second field of the same base, such as "South Field".
  field?: string;
  lengthFt: number | null;
  widthFt?: number;
  surface?: string;
  unpaved?: boolean;
  note?: string;
  cite: string;
}
export interface SimDifference { topic: string; text: string }

// How one sim map shows the airfield. A map the airfield does not list has
// not been checked; `unchecked` keeps a sourced remark without a claim.
export interface MapCoverage {
  map: string;
  status: keyof typeof coverageStatuses;
  inSimName?: string;
  checked: string;
  cite?: string;
  note?: string;
  facts?: string[];
  differences?: SimDifference[];
}

export interface AirfieldData {
  kind: 'airfield';
  short?: string;
  name: string;
  status: 'active' | 'closed';
  names?: AirfieldName[];
  identifiers?: { icao?: string; iata?: string; faa?: string; others?: string[] };
  country: Nation;
  location: string;
  coordinates: { lat: number; lon: number; cite: string };
  elevationFt: number;
  elevationCite: string;
  opened: { year?: number; text: string };
  closed?: { year?: number; text: string };
  roles: (keyof typeof airfieldRoles)[];
  operators?: Operator[];
  units?: Unit[];
  facilities: { asOf?: string; runways: Runway[]; arresting?: string[]; navaids?: string[]; other?: string[] };
  theatres?: string[];
  maps?: MapCoverage[];
  // FAA airport diagrams for US fields; `runwayPlan` draws the runways of
  // fields without one, from the coordinates its `cite` names. (Astro reserves
  // the frontmatter key `layout`.)
  charts?: Chart[];
  runwayPlan?: { runways: RunwayLine[]; cite: string };
  // The first photo leads the page; the others follow the record text.
  photos: Photo[];
  sources: Source[];
}

// A real-world region. Its airfields and maps are found from their records.
// The body has the sections Historical significance and Forces deployed.
export interface TheatreData {
  kind: 'theatre';
  short?: string;
  name: string;
  region: string;
  countries: Nation[];
  photos: Photo[];
  sources: Source[];
}

// One simulator map: its own coverage and historical setting. The body has a
// Coverage section.
export interface TheatreOverview {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
}

export interface MapData {
  kind: 'map';
  overview?: TheatreOverview;
  interactiveMap?: boolean;
  sim: Sim;
  short: string;
  name: string;
  publisher: string;
  setting: Period & { era: keyof typeof eras; text: string };
  area: string;
  theatres?: string[];
  differences?: SimDifference[];
  photos?: Photo[];
  purchase?: Purchase[];
  sources: Source[];
}

export type AirfieldCatalogueData = AirfieldData | TheatreData | MapData;

// Terminology records are glossary sets, one per source family (brevity
// words, joint terms, airfield terms, carrier terms). The category page merges
// every set into one A–Z list, so a word defined differently by two sources
// shows both meanings side by side.
export interface Term {
  // The word as the source prints it, such as "BINGO" or "MERGE(D)".
  term: string;
  // Fill-ins the source prints after the word, such as "[direction]".
  form?: string;
  // What an abbreviation stands for.
  expansion?: string;
  definition: string;
  // Who uses the word, when it differs from the set's `usage`.
  usage?: string;
  // Brevity domains from the publication's key, such as "Air-to-air".
  domains?: string[];
  // How the meaning differs between services, NATO or ICAO, with [n] citations.
  note?: string;
  cite: { n: number; page?: string }[];
}

export interface TerminologyData {
  // Short name for the glossary filter buttons.
  short: string;
  usage: string;
  // Leads the set page; the first set's photo is also the category's cover.
  photo?: Photo;
  terms: Term[];
  sources: Source[];
}

// The anchor of a word on the glossary and set pages: "MERGE(D)" is merged,
// "Feet Wet/Dry" is feet-wet-dry. Words sharing an anchor are one glossary entry.
export const termSlug = (term: string) =>
  term.toLowerCase().replace(/[()]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Eras for the aircraft list filter, in display order, set by `era` on each
// aircraft registry entry. Early jets are the first jet generation, retired
// from front-line service.
export const aircraftEras = [
  { slug: 'modern', title: 'Modern' },
  { slug: 'early-jet', title: 'Early jets' },
  { slug: 'wwii', title: 'Second World War' },
] as const;
export type AircraftEra = (typeof aircraftEras)[number]['slug'];
export const aircraftEra = (r: EncyclopediaRecord): AircraftEra => {
  const era = aircraftEras.find((e) => e.slug === (r as { era?: string }).era);
  if (!era) throw new Error(`Aircraft record ${r.id} has no valid era`);
  return era.slug;
};

type RecordFile<T extends Record<string, any> = ThreatData> = MarkdownInstance<T>;
const files = import.meta.glob<RecordFile<Record<string, unknown>>>('/content/encyclopedia/*/*.md', { eager: true });

function contentFile(r: EncyclopediaRecord) {
  const file = files[`/content/encyclopedia/${r.category}/${r.slug}.md`];
  if (!file) throw new Error(`Encyclopedia record ${r.id} has no content file`);
  return file;
}

export const recordContent = (r: EncyclopediaRecord) => contentFile(r) as unknown as RecordFile;
export const aircraftContent = (r: EncyclopediaRecord) => {
  const file = contentFile(r) as unknown as RecordFile<AircraftData>;
  const problems = validatePurchases(file.frontmatter.purchase, `aircraft ${r.slug}`);
  if (problems.length) throw new Error(problems.join('\n'));
  return file;
};
export const ordnanceContent = (r: EncyclopediaRecord) => contentFile(r) as unknown as RecordFile<OrdnanceData>;
export const sensorContent = (r: EncyclopediaRecord) => contentFile(r) as unknown as RecordFile<SensorData>;
export const terminologyContent = (r: EncyclopediaRecord) => contentFile(r) as unknown as RecordFile<TerminologyData>;
export const airfieldContent = (r: EncyclopediaRecord) => contentFile(r) as unknown as RecordFile<AirfieldCatalogueData>;

// Reference data: tables kept once in the Encyclopedia and shown both on their
// record page and, through <ReferenceTable>, in any module that needs them, so
// a module never copies the numbers. A table is found by record slug + table id.
export interface ReferenceColumn { key: string; label: string; code?: boolean }
export interface ReferenceTableData {
  id: string;
  title: string;
  caption?: string;
  source: number; // the record's source the table comes from
  pages?: string;
  groupBy?: string; // rows sharing this column's value are listed under one heading row
  columns: ReferenceColumn[];
  rows: Record<string, string | null>[];
}
export interface ReferenceData { short: string; photo?: Photo; tables: ReferenceTableData[]; sources: Source[] }
export interface Quote {
  speaker: string;
  line: string;
  cite: number;
  reply?: { speaker: string; line: string; cite?: number };
  // Ask Oversweep's own comeback, for a line the film does not answer.
  answer?: string;
  // Other ways of typing the line.
  cues?: string[];
  finish?: { cue: string; rest: string };
}
// A studio's poster, not freely licensed: shown beside the film's introduction and
// cropped on the film's card, never as the category cover or a share image.
export interface Poster {
  src: string;
  width: number;
  height: number;
  alt: string;
  // How far down the poster its card crop sits.
  crop: string;
  title: string;
  owner: string;
  sourceUrl: string;
  accessed: string;
}
export interface PopCultureData {
  poster?: Poster;
  // Takings in millions of US dollars, as printed (not adjusted for inflation); orders the films.
  gross: number;
  facts: { released: string; director: string; studio: string; cast: string; aircraft?: string; boxOffice: string };
  photos?: Photo[];
  // Aircraft records the film features; each record's page lists the film back.
  featuredAircraft?: { slug: string; label?: string; note?: string }[];
  quotes: Quote[];
  sources: Source[];
}
export const popCultureContent = (r: EncyclopediaRecord) => contentFile(r) as unknown as RecordFile<PopCultureData>;
export function filmsFeaturing(aircraftSlug: string) {
  return categoryRecords('pop-culture')
    .sort(byBoxOffice)
    .flatMap((film) => {
      const entry = popCultureContent(film).frontmatter.featuredAircraft?.find((a) => a.slug === aircraftSlug);
      return entry ? [{ film, note: entry.note }] : [];
    });
}
export const byBoxOffice = (a: EncyclopediaRecord, b: EncyclopediaRecord) => popCultureContent(b).frontmatter.gross - popCultureContent(a).frontmatter.gross;

export const referenceContent = (r: EncyclopediaRecord) => contentFile(r) as unknown as RecordFile<ReferenceData>;
export function referenceTable(slug: string, id: string) {
  const record = records.find((r) => r.category === 'reference-data' && r.slug === slug);
  if (!record) throw new Error(`No reference-data record "${slug}"`);
  const data = referenceContent(record).frontmatter;
  const table = data.tables.find((t) => t.id === id);
  if (!table) throw new Error(`Reference-data record "${slug}" has no table "${id}"`);
  const source = data.sources.find((s) => s.n === table.source);
  if (!source) throw new Error(`Table "${slug}/${id}" cites missing source ${table.source}`);
  const missing = table.groupBy && !table.columns.some((c) => c.key === table.groupBy);
  if (missing) throw new Error(`Table "${slug}/${id}" groups by unknown column "${table.groupBy}"`);
  return { record, table, source };
}

type Entry<T> = { record: EncyclopediaRecord; data: T };

// One DCS map's airfields, as scripts/import_map_airfields.py writes them.
export interface MapAirfieldTable {
  map: string;
  source: { title: string; publisher: string; url: string; commit: string; beacons: boolean; radioFallback?: { title: string; url: string } | null };
  airfields: {
    name: string;
    elevationFt?: number;
    lat?: number;
    lon?: number;
    runways: { name: string; lengthFt?: number; ends: { name: string; heading?: number }[] }[];
    radio: { vhf?: number; uhf?: number; vhfLow?: number; hf?: number };
    radioSource?: 'pydcs';
    otherRadio?: { atis?: number; ground?: number; approach?: number; operations?: number; unicomUhf?: number; unicomVhf?: number };
    navaids: { type: string; callsign?: string; channel?: number; band?: 'X' | 'Y'; frequency?: number; unit?: 'kHz' | 'MHz' }[];
    approaches: { type: string; runway: string; callsign?: string; frequency?: number; channel?: number }[];
  }[];
}

export interface AirfieldEntry extends Entry<AirfieldData> { theatres: Entry<TheatreData>[]; maps: (Entry<MapData> & { coverage: MapCoverage })[] }
export interface TheatreEntry extends Entry<TheatreData> { airfields: AirfieldEntry[]; maps: MapEntry[] }
export interface MapEntry extends Entry<MapData> { theatres: Entry<TheatreData>[]; airfields: { airfield: AirfieldEntry; coverage: MapCoverage }[] }

// Locations holds distinct airfield, theatre and sim map record kinds.
export const airfieldCategories = ['locations'];

// The airfield catalogue, validated once per build: every record in the
// Locations category, resolved into airfields, theatres and maps with their
// relationships both ways. Throws, failing the build, on any problem.
let catalogue: { airfields: AirfieldEntry[]; theatres: TheatreEntry[]; maps: MapEntry[] } | undefined;
export function airfieldCatalogue() {
  if (catalogue) return catalogue;
  // Validate every registered record, published or not, so a draft cannot hide a broken link.
  const all = records.filter((r) => airfieldCategories.includes(r.category)).map((record) => ({ record, data: airfieldContent(record).frontmatter }));
  const problems = validateCatalogue(all.map(({ record, data }) => ({ slug: record.slug, data })), { plans: new Set(Object.values(planFiles).map((p) => p.record)) });
  if (problems.length) throw new Error(`Airfield, theatre and sim map records are invalid:\n- ${problems.join('\n- ')}`);
  const shipped = all.filter(({ record }) => includedRecords.includes(record));
  const ofKind = <T extends AirfieldCatalogueData>(kind: T['kind']) => shipped.filter((e): e is Entry<T> => e.data.kind === kind);
  const theatreEntries = ofKind<TheatreData>('theatre');
  const mapEntries = ofKind<MapData>('map');
  const airfields: AirfieldEntry[] = ofKind<AirfieldData>('airfield').map((e) => ({
    ...e,
    theatres: theatreEntries.filter((t) => e.data.theatres?.includes(t.record.slug)),
    maps: (e.data.maps ?? []).flatMap((coverage) => mapEntries.filter((m) => m.record.slug === coverage.map).map((m) => ({ ...m, coverage }))),
  }));
  const maps: MapEntry[] = mapEntries.map((m) => ({
    ...m,
    theatres: theatreEntries.filter((t) => m.data.theatres?.includes(t.record.slug)),
    airfields: airfields.flatMap((airfield) => airfield.maps.filter((x) => x.record === m.record).map(({ coverage }) => ({ airfield, coverage }))),
  }));
  const theatres: TheatreEntry[] = theatreEntries.map((t) => ({
    ...t,
    airfields: airfields.filter((a) => a.theatres.some((x) => x.record === t.record)),
    maps: maps.filter((m) => m.theatres.some((x) => x.record === t.record)),
  }));
  return (catalogue = { airfields, theatres, maps });
}

// An airfield map's geometry from OpenStreetMap, as
// scripts/import_airfield_plans.py writes it: [latitude, longitude] pairs.
export interface AirfieldPlan {
  record: string;
  source: { title: string; publisher: string; url: string; api: string; licence: string; licenceUrl: string; retrieved: string };
  aerodrome: { name?: string; rings: [number, number][][] };
  features: { type: 'runway' | 'taxiway' | 'apron' | 'hangar' | 'terminal' | 'helipad'; area: boolean; ref?: string; widthM?: number; surface?: string; line?: [number, number][]; rings?: [number, number][][] }[];
}
const planFiles = import.meta.glob<AirfieldPlan>('./airfield-plans/*.json', { eager: true, import: 'default' });
export const airfieldPlan = (slug: string) => Object.values(planFiles).find((p) => p.record === slug);

// The id of an airfield's row in its map's "Airfields on this map" table.
export const mapAirfieldAnchor = (name: string) => `af-${name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

const mapTableFiles = import.meta.glob<MapAirfieldTable>('./map-airfields/*.json', { eager: true, import: 'default' });
export const mapAirfieldTables = () => Object.values(mapTableFiles);

// One real airfield as the sims show it, gathered from every map table.
export interface SimAirfield {
  name: string;
  names: string[];
  maps: { map: MapEntry; name: string; field: MapAirfieldTable['airfields'][number]; source: MapAirfieldTable['source'] }[];
  record?: AirfieldEntry;
  theatres: Entry<TheatreData>[];
  longestFt?: number;
}

// Every airfield with a runway on every map, one entry per airfield. Entries
// on two maps less than 3 km apart are the same airfield; where a table gives
// no coordinates (The Channel), the same name on another map is. An airfield
// record claims the entries named in its represented map coverage.
let simList: SimAirfield[] | undefined;
export function simAirfields(): SimAirfield[] {
  if (simList) return simList;
  const { airfields, maps } = airfieldCatalogue();
  const key = (name: string) => mapAirfieldAnchor(name);
  const km = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
    const rad = Math.PI / 180;
    const x = (b.lon - a.lon) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
    return Math.hypot(x, (b.lat - a.lat) * rad) * 6371;
  };
  const groups: { at?: { lat: number; lon: number }; keys: Set<string>; mapSlugs: Set<string>; record?: AirfieldEntry; maps: SimAirfield['maps']; lengths: number[] }[] = [];
  for (const table of mapAirfieldTables()) {
    const map = maps.find((m) => m.record.slug === table.map);
    if (!map) continue;
    for (const field of table.airfields.filter((x) => x.runways.length)) {
      const at = field.lat !== undefined && field.lon !== undefined ? { lat: field.lat, lon: field.lon } : undefined;
      const record = airfields.find((a) => a.maps.some((x) => x.record === map.record && x.coverage.status === 'represented' && x.coverage.inSimName === field.name));
      let group = groups.find((g) => !g.mapSlugs.has(table.map)
        && (record && g.record ? record === g.record : at && g.at ? km(at, g.at) < 3 : g.keys.has(key(field.name))));
      if (!group) groups.push((group = { at, keys: new Set(), mapSlugs: new Set(), maps: [], lengths: [] }));
      group.at ??= at;
      group.record ??= record;
      group.keys.add(key(field.name));
      group.mapSlugs.add(table.map);
      group.maps.push({ map, name: field.name, field, source: table.source });
      group.lengths.push(...field.runways.flatMap((r) => r.lengthFt ?? []));
    }
  }
  simList = groups.map((g) => {
    const names = [...new Set(g.maps.map((x) => x.name))];
    return {
      name: g.record?.record.title ?? names[0],
      names,
      maps: g.maps,
      record: g.record,
      theatres: [...new Set(g.maps.flatMap((x) => x.map.theatres))],
      longestFt: g.lengths.length ? Math.max(...g.lengths) : undefined,
    };
  }).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return simList;
}

export function getRecord(category: string, slug: string): EncyclopediaRecord {
  const found = records.find(r => r.category === category && r.slug === slug);
  if (!found) throw new Error(`Unregistered encyclopedia record: ${category}/${slug}`);
  return found;
}
