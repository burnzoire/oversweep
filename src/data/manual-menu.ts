import { subjectEntries } from './availability';
import { manualSubjects } from './catalogue';
import { procedures, visibleProcedures, procedureRoute } from './aircraft-procedures';
import { cardMedia } from './card-media';
import { cockpits, cockpitRoute, panelRoute } from './cockpit/f16c/index.ts';

// The Manual menu: three sub-areas (General Flight, Tactics, Aircraft). Built
// groups link even when empty. Unwritten articles are grey and unlinked. Modules come from
// the module registry, the F-16C tree from the cockpit catalogue and the
// procedure list. Issue #429 holds the structure.

export interface MenuNode {
  id: string;
  title: string;
  href?: string;
  /** One line for the card on the parent's landing page. */
  summary?: string;
  /** Listed but not written: shown grey; groups remain navigable. */
  planned?: boolean;
  children?: MenuNode[];
  /** A group with its own written article page (it lists its children itself), not the generic landing page. */
  article?: boolean;
  /** A group whose children load on first open, from this JSON file (see menuFor). */
  lazy?: string;
}

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const plan = (title: string, summary?: string, children?: MenuNode[]): MenuNode => ({
  id: slugify(title),
  title,
  summary,
  planned: true,
  children,
});
const group = (id: string, title: string, children: MenuNode[], href?: string, summary?: string): MenuNode => ({ id, title, href, summary, children });

// ---- General Flight and Tactics: subjects, each with its modules -------------

interface SubjectSpec { subject: string; title?: string; only?: string[]; skip?: string[]; summary?: string }
const subjectNode = (spec: SubjectSpec): MenuNode => {
  const subject = manualSubjects.find(s => s.slug === spec.subject)!;
  const entries = subjectEntries(spec.subject).filter(e => (!spec.only || spec.only.includes(e.id)) && !spec.skip?.includes(e.id));
  const children = entries.map(e => ({ id: e.id, title: e.title, href: e.href }));
  return {
    id: `subject-${spec.subject}-${spec.title ? slugify(spec.title) : 'all'}`,
    title: spec.title ?? subject.title,
    summary: spec.summary,
    href: spec.title ? `manual/tactics/${slugify(spec.title)}/` : `manual/${spec.subject}/`,
    planned: children.length === 0,
    children,
  };
};

const generalFlight: SubjectSpec[] = [
  { subject: 'flight-fundamentals', summary: 'How aircraft fly: forces, stability and control, for fixed-wing and rotor-wing.' },
  { subject: 'instrument-flight', summary: 'Flying by reference to the instruments, and instrument procedures.' },
  { subject: 'navigation', summary: 'Finding your way: charts, radio navigation and dead reckoning.' },
  { subject: 'radio-communications', summary: 'Radio procedure and phraseology.' },
  { subject: 'airfield-operations', summary: 'The airfield, the traffic pattern, takeoff and landing.' },
  { subject: 'naval-operations', summary: 'Operating from carriers and amphibious ships.' },
  { subject: 'formation-flying', summary: 'Flying close to other aircraft, from two-ship to display formations.' },
  { subject: 'air-to-air-refuelling', summary: 'Taking fuel from a tanker in flight.' },
  { subject: 'flight-planning', summary: 'Planning a sortie, weather and performance.' },
  { subject: 'abnormal-operations', skip: ['module.threat-avoidance'], summary: 'Emergencies and what to do when something goes wrong.' },
];
const tactics: SubjectSpec[] = [
  { subject: 'air-combat', summary: 'Fighting other aircraft, within and beyond visual range.' },
  { subject: 'air-to-ground-operations', summary: 'Attacking ground targets: weapons delivery, close air support, SEAD.' },
  { subject: 'sensors-situational-awareness', summary: 'Radar, warning receivers and building the picture.' },
  { subject: 'abnormal-operations', title: 'Threat Avoidance', only: ['module.threat-avoidance'], summary: 'Staying out of reach of enemy air defences, and defeating them when you cannot.' },
];

// ---- Aircraft: the F-16C guide ----------------------------------------------

const F16C_HREF = 'manual/aircraft-procedures/f-16c/';

const proc = (slug: string, fallback?: string): MenuNode => {
  const p = procedures.find(x => x.slug === slug);
  const summary = p && (cardMedia[p.id]?.summary ?? p.objective);
  return p && visibleProcedures.includes(p)
    ? { id: `proc-${slug}`, title: p.title.replace(/^F-16C — /, ''), href: procedureRoute(p), summary }
    : plan(fallback ?? slug, summary);
};

const buildF16c = (): MenuNode => {
const cockpit = cockpits[0];
const cockpitNode = group('f16c-cockpit', 'Cockpit', cockpit.areas.map(area => group(`cockpit-${area.id}`, area.title, area.panels.map(panel => (panel.spec
  ? { id: `panel-${panel.id}`, title: panel.title, href: panelRoute(cockpit, panel.id) }
  : plan(panel.title))), `${F16C_HREF}cockpit/areas/${area.id}/`, `The panels on the ${area.title.toLowerCase()}.`)), cockpitRoute(cockpit), 'Every panel, by where it sits in the cockpit.');

const systems = group('f16c-systems', 'Systems', [
  cockpitNode,
  group('f16c-hts', 'HARM Targeting System (HTS)', [{ ...proc('hts'), title: 'Basic HTS' }, proc('hts-targeting'), plan('TDOA', 'Locate a radar by time difference of arrival, working with other HTS-equipped jets.')], `${F16C_HREF}systems/hts/`, 'Find and rank enemy radars on the HAD page and hand them to the HARM.'),
  { ...proc('tgp'), title: 'Targeting pod (TGP / Sniper)' },
  { ...group('f16c-radar', 'Radar (APG-68)', [{ ...proc('radar-rws'), title: 'Basic radar controls (RWS)' }, { ...proc('radar-vsr'), title: 'VSR search' }, { ...proc('radar-bug-lock'), title: 'Bug and lock (SAM, STT)' }, { ...proc('radar-tws'), title: 'TWS: track while scan' }, { ...proc('radar-two-targets'), title: 'Two targets (DT SAM, DTT)' }, plan('Dogfight modes (ACM)', 'The radar’s air combat modes, which search close in and lock the first aircraft found.'), plan('Identify contacts (NCTR, AIFF)', 'Help identify contacts with IFF interrogation and non-cooperative target recognition.'), { ...proc('radar-ground-map'), title: 'Ground map, expand and DBS' }, { ...proc('radar-gmt'), title: 'Ground moving target' }, { ...proc('radar-sea'), title: 'Sea mode' }], `${F16C_HREF}systems/radar/`, 'The fire control radar: searching for, tracking and identifying aircraft, and mapping the ground.'), article: true },
  { ...proc('rwr'), title: 'Radar warning receiver' },
  group('f16c-radios', 'Radios', [{ ...proc('radio-tuning'), title: 'Tuning and transmitting' }, { ...proc('radio-presets'), title: 'Presets and GUARD' }, { ...proc('radio-backup'), title: 'UHF backup panel' }], undefined, 'The UHF and VHF radios, their presets and the backup controls.'),
  group('f16c-flcs', 'Flight control system', [proc('autopilot-modes')], undefined, 'The fly-by-wire flight controls, their limiters and the autopilot.'),
  plan('HMCS', 'The helmet-mounted cueing system: its symbols, alignment and designating with it.', [plan('HMCS alignment', 'Align the helmet display so its symbols sit where you look.'), group('hmcs-designation', 'Radar and ground designation with HMCS', [{ ...proc('hmcs-radar-lock'), title: 'Radar lock by looking' }, { ...proc('hmcs-markpoint'), title: 'Markpoint by looking' }], undefined, 'Look at an aircraft or a point on the ground and designate it with the helmet.')]),
  plan('Datalink (TNDL)', 'The tactical datalink: sharing positions, tracks and points with other aircraft.', [plan('Datalink set-up', 'Enter the network settings so the jet joins its flight on the datalink.'), plan('Datalink tracks', 'Read the friendly and hostile tracks received over the datalink.'), plan('Datalink markpoints and SEAD targets', 'Send and receive markpoints and radar targets across the flight.')]),
  plan('IFF', 'Identification friend or foe: answering interrogations and making your own.', [plan('IFF set-up and interrogation', 'Set the IFF codes and interrogate a contact.')]),
  group('f16c-engine', 'Engine management', [{ ...proc('engine-instruments'), title: 'Engine instruments and warnings' }, { ...proc('sec-check'), title: 'Secondary engine control (SEC) check' }, { ...proc('engine-relight'), title: 'Engine relight' }], `${F16C_HREF}systems/engine-management/`, 'Read the engine, test its warnings, try the backup control and restart it with the jet fuel starter.'),
  group('f16c-fuel', 'Fuel management', [{ ...proc('fuel-check'), title: 'Fuel quantity check' }, { ...proc('fuel-balance'), title: 'Fuel balance' }, proc('air-refuelling', 'Air-to-air refuelling'), { ...proc('bingo-cruise'), title: 'Bingo fuel and cruise planning' }, proc('trapped-fuel', 'Trapped fuel')], `${F16C_HREF}systems/fuel-management/`, 'Check the fuel, keep it balanced, plan bingo and cruise, deal with trapped fuel and take more on board.'),
  plan('Aerodynamics and limits', 'How the Viper turns and keeps its energy, and its speed, angle of attack and g limits.'),
  plan('Electrical, hydraulic and EPU', 'The electrical and hydraulic systems, and the emergency power unit that backs them up.'),
], `${F16C_HREF}systems/`, 'The cockpit, sensors, weapons systems and aircraft systems.');

// Normal procedures sit directly under the aircraft, one group per phase of the sortie.
const phases: MenuNode[] = [
  group('phase-ground', 'Ground', [proc('engine-start'), proc('before-taxi'), proc('before-takeoff'), plan('Taxi and lineup', 'Taxi out with nosewheel steering and line up on the runway.'), proc('takeoff'), plan('After landing and shutdown', 'Clear the runway, make the jet safe, taxi in and shut down.')], `${F16C_HREF}ground/`, 'Engine start to takeoff.'),
  group('phase-navigation', 'Navigation', [proc('steerpoint-entry'), proc('tacan-navigation', 'TACAN navigation'), { ...group('nav-ins-alignment', 'INS alignment modes', [{ ...proc('ins-align-norm'), title: 'Normal gyrocompass (ground)' }, { ...proc('ins-align-inflight'), title: 'In flight with GPS' }, { ...proc('ins-align-nogps'), title: 'In flight without GPS' }], `${F16C_HREF}navigation/ins-alignment/`, 'The ways of aligning the inertial navigation system, and when to use each.'), article: true }, proc('hsd-route', 'HSD and route management'), { ...group('nav-markpoints', 'Markpoints', [{ ...proc('markpoint-hud'), title: 'HUD mark' }, { ...proc('markpoint-fcr'), title: 'FCR mark' }, { ...proc('markpoint-tgp'), title: 'TGP mark' }, { ...proc('markpoint-ofly'), title: 'Overfly (OFLY) mark' }, { ...proc('markpoint-manual'), title: 'Manual entry' }], `${F16C_HREF}navigation/markpoints/`, 'Store a point in flight to come back to or target later.'), article: true }, { ...group('nav-reference-points', 'Reference points (VIP, VRP, PUP, OAP)', [{ ...proc('attack-plan'), title: 'Entering an attack plan' }], `${F16C_HREF}navigation/reference-points/`, 'The points a low-level attack is planned from: what each is measured from, how the jet shows it, and how to correct them.'), article: true }, plan('Bullseye', 'Set the bullseye reference point and call positions from it.'), plan('CRUS and DEST pages', 'The DED pages for cruise planning and for steerpoint coordinates.'), { ...group('nav-updates', 'Navigation updates (INS drift)', [{ ...proc('fix-hud'), title: 'HUD position fix' }, { ...proc('fix-fcr'), title: 'FCR position fix' }, { ...proc('acal-ralt'), title: 'Overfly altitude calibration (RALT)' }], `${F16C_HREF}navigation/navigation-updates/`, 'Correct the INS when it drifts: a position fix over a known point, or an altitude calibration.'), article: true }, plan('ILS approach set-up', 'Tune the ILS and set up the EHSI and HUD for the approach.')], `${F16C_HREF}navigation/`, 'Setting up and using the navigation systems.'),
  group('phase-recovery', 'Recovery', [proc('pattern-entry', 'Overhead pattern entry'), proc('straight-in-approach', 'Straight-in approach'), proc('ils-landing', 'Night ILS landing')], `${F16C_HREF}recovery/`, 'Returning to the field and landing.'),
];

const emergency = plan('Emergency procedures', 'What to do when something goes wrong with the jet.', [{ ...proc('engine-failure'), title: 'Engine failure and flameout' }, { ...proc('engine-relight'), title: 'Engine relight' }, { ...proc('engine-fire'), title: 'Engine fire' }, plan('Electrical failure', 'Fly on after losing electrical power sources.'), plan('Hydraulic failure', 'Deal with the loss of one or both hydraulic systems.'), plan('FLCS failure', 'Respond to flight control system faults and warnings.'), plan('EPU activation', 'What starts the emergency power unit, and what to do once it runs.'), plan('Fuel system malfunction', 'Handle fuel leaks, trapped fuel and failed transfer.'), plan('Landing gear malfunction', 'Get the gear down when it does not extend normally, and land with a fault.'), plan('Ejection decision', 'When to stay with the jet and when to leave it.')]);

const weapons = group('f16c-weapons', 'Weapons and tactics', [
  { id: 'weapons-sms', title: 'Stores management and delivery modes', href: `${F16C_HREF}weapons-and-tactics/stores-management/`, summary: 'The SMS page, selecting a weapon and its delivery mode, and how the weapon articles divide by cue.' },
  group('weapons-sead', 'SEAD', [{ ...group('weapon-agm-88', 'AGM-88 HARM', [plan('POS shot', 'Fire the HARM at a radar whose position the jet already knows.'), plan('HAS shot', 'Use the HARM’s own seeker to find a radar and fire at it.'), { ...proc('harm-hts-shot'), title: 'HTS handoff shot' }], `${F16C_HREF}weapons-and-tactics/sead/agm-88/`, 'Arming, targeting and firing the HARM: from the HTS, from a known position, or with its own seeker.'), article: true }], `${F16C_HREF}weapons-and-tactics/sead/`, 'Hunting and killing radars with the HARM.'),
  group('weapons-air-to-air', 'Air-to-air weapons', [
    group('weapon-dgft', 'Dogfight and missile override modes', [{ ...proc('air-combat-setup'), title: 'Air combat setup' }], undefined, 'The dogfight and missile override master modes, and setting the jet up for an air fight.'),
    group('weapon-m61', 'M61 gun', [{ ...proc('gun-eegs-radar'), title: 'EEGS with radar' }, { ...proc('gun-eegs-visual'), title: 'EEGS without radar' }], undefined, 'The internal 20 mm cannon, aimed with the EEGS gunsight.'),
    group('weapon-aim-9', 'AIM-9 Sidewinder', [{ ...proc('aim9-radar-cued'), title: 'Radar-cued shot (SLAVE FCR)' }, { ...proc('aim9-pod-cued'), title: 'Pod-cued shot (SLAVE TGP)' }, { ...proc('aim9-helmet-cued'), title: 'Helmet-cued shot (BORE HMCS)' }, { ...proc('aim9-uncued'), title: 'Uncued shot (BORE)' }], undefined, 'The infrared-guided missile for shots within visual range, and the ways of cueing its seeker.'),
    { ...group('weapon-aim-120', 'AIM-120 AMRAAM', [{ ...proc('aim120-single-target'), title: 'Single-target shot (SAM, STT)' }, { ...proc('aim120-two-targets'), title: 'Two-target shot (DT SAM)' }, { ...proc('aim120-tws'), title: 'Several-target shot (TWS)' }, { ...proc('aim120-bore', 'Visual shot (BORE)'), title: 'Visual shot (BORE)' }], `${F16C_HREF}weapons-and-tactics/air-to-air/aim-120/`, 'The active radar missile for shots beyond visual range: how it guides, its launch modes and symbols, and firing it.'), article: true },
  ], `${F16C_HREF}weapons-and-tactics/air-to-air/`, 'Missiles and the gun for fighting other aircraft.'),
  group('weapons-air-to-ground', 'Air-to-ground weapons', [
    group('weapon-gbu-12', 'GBU-12 Paveway II', [{ ...proc('gbu-12-tgp'), title: 'TGP laser delivery' }], `${F16C_HREF}weapons-and-tactics/air-to-ground/gbu-12/`, 'The 500 lb laser-guided bomb, lased by the targeting pod.'),
    group('weapon-jdam', 'GBU-31/38 JDAM', [{ ...proc('jdam'), title: 'Pre-planned and TOO' }], `${F16C_HREF}weapons-and-tactics/air-to-ground/jdam/`, 'The GPS and inertially guided bombs, dropped on a steerpoint or a target of opportunity.'),
    { ...group('weapon-agm-65', 'AGM-65 Maverick', [{ ...proc('maverick-pre'), title: 'PRE shot' }, { ...proc('maverick-handoff'), title: 'Boresight and TGP handoff shot' }, plan('VIS shot', 'Aim through the HUD at a target you can see.'), plan('BORE shot', 'Point the Maverick’s boresight at the target, lock it and fire.'), plan('Ripple fire', 'Lock and fire two Mavericks in quick succession.'), plan('Force correlate', 'The seeker track option on the AGM-65G and H for aiming at a chosen part of a large target.'), plan('Automatic power-on', 'Have the jet power the Mavericks by itself on passing a chosen point.')], `${F16C_HREF}weapons-and-tactics/air-to-ground/agm-65/`, 'The TV- and infrared-guided missile: how it works, its delivery modes, and firing it.'), article: true },
    group('weapon-unguided-bombs', 'Unguided bombs, low and high drag', [{ ...proc('unguided-ccip'), title: 'CCIP' }, { ...proc('unguided-ccrp'), title: 'CCRP' }, { ...proc('unguided-popup'), title: 'Offset pop-up' }, { ...proc('unguided-toss'), title: 'Loft (toss)' }], `${F16C_HREF}weapons-and-tactics/air-to-ground/unguided-bombs/`, 'Mk-82 bombs, plain or retarded, released by eye in CCIP or by the computer in CCRP.'),
    group('weapon-rockets', 'Rockets', [{ ...proc('rockets-ccip'), title: 'CCIP' }], undefined, 'Unguided rockets fired at ground targets in a dive.'),
    group('weapon-cluster', 'Cluster munitions', [{ ...proc('cbu87-ccip'), title: 'CBU-87 CCIP' }, { ...proc('cbu105'), title: 'CBU-105 pre-planned' }], `${F16C_HREF}weapons-and-tactics/air-to-ground/cluster/`, 'Bombs that open into submunitions: the unguided CBU-87 aimed by eye, and the wind-corrected CBU-105 sent to a steerpoint.'),
    group('weapon-jsow', 'AGM-154 JSOW', [{ ...proc('jsow'), title: 'Pre-planned delivery' }], undefined, 'The guided glide weapon released from stand-off range.'),
    group('weapon-jettison', 'Ordnance jettison', [plan('Selective jettison', 'Choose which stations to jettison from the SMS.'), { ...proc('emergency-jettison'), title: 'Emergency stores jettison' }], undefined, 'Get rid of stores: chosen ones, or the tanks and air-to-ground load all at once in an emergency.'),
  ], `${F16C_HREF}weapons-and-tactics/air-to-ground/`, 'Guided and unguided weapons against ground targets.'),
  group('weapons-self-protection', 'Self-protection', [group('weapon-chaff-flare', 'Chaff and flares', [{ ...proc('chaff-flare'), title: 'Manual and programmed dispense' }], undefined, 'The expendables that decoy radar and infrared missiles.'), group('weapon-ecm', 'ECM pod', [{ ...proc('ecm-pod'), title: 'Mode selection' }], undefined, 'The jamming pod and its control panel.')], `${F16C_HREF}weapons-and-tactics/self-protection/`, 'Chaff, flares and the ECM pod.'),
], `${F16C_HREF}weapons-and-tactics/`, 'Employing the Viper\'s weapons: SEAD, air-to-air and air-to-ground.');

return group('f16c', 'F-16C Viper', [systems, ...phases, emergency, weapons], F16C_HREF, 'Cockpit, systems, procedures and weapons for the DCS F-16C Block 50.');
};

// ---- Aircraft registry --------------------------------------------------------
// One entry per airframe. `build` runs only when a page is on that airframe, so
// a dozen aircraft add a dozen small list rows to every page, not a dozen trees.
// The full tree is built for the current airframe alone (and once for the
// manual landing page counts); see `menuFor`.

interface AircraftMenu { id: string; title: string; href: string; record: string; summary: string; build: () => MenuNode }
const once = <T>(f: () => T): (() => T) => { let v: T | undefined; return () => (v ??= f()); };
export const aircraftMenus: AircraftMenu[] = [
  { id: 'f16c', title: 'F-16C Viper', href: F16C_HREF, record: 'encyclopedia/aircraft/f-16/', summary: 'Cockpit, systems, procedures and weapons for the DCS F-16C Block 50.', build: once(buildF16c) },
];

const areas = (aircraft: MenuNode[]): MenuNode[] => [
  group('area-general-flight', 'General Flight', generalFlight.map(subjectNode), 'manual/general-flight/', 'Skills that apply to any aircraft: flying it, navigating, talking, planning and handling emergencies.'),
  group('area-tactics', 'Tactics', tactics.map(subjectNode), 'manual/tactics/', 'Employment and threats: fighting, attacking ground targets, using sensors and staying alive.'),
  group('area-aircraft', 'Aircraft', aircraft, 'manual/aircraft-procedures/', 'One guide per aircraft type: cockpit, systems, procedures and weapons.'),
];

/** Every airframe fully built: the source of truth for tests and the landing page. */
// Assign stable landing-page URLs to planned groups, including nested groups.
// Planned leaves are still non-navigable until an article exists.
export function linkGroups(nodes: MenuNode[], parent = 'manual/'): MenuNode[] {
  return nodes.map(node => {
    const href = node.href ?? (node.children ? `${parent}${slugify(node.title)}/` : undefined);
    return { ...node, href, children: node.children ? linkGroups(node.children, href ?? parent) : undefined };
  });
}

/** True if a node contains at least one written article at any depth. */
export const hasArticle = (node: MenuNode): boolean =>
  (!node.children && !!node.href && !node.planned && !node.lazy) ||
  !!node.lazy || (node.children ?? []).some(hasArticle);

/** Written aircraft procedures anywhere under a node (see `proc` for the id prefix). */
export const procedureCount = (node: MenuNode): number =>
  node.children
    ? node.children.reduce((sum, child) => sum + procedureCount(child), 0)
    : Number(node.id.startsWith('proc-'));

export const manualMenu: MenuNode[] = linkGroups(areas(aircraftMenus.map(a => a.build())));

export const aircraftMenuFile = (id: string) => `manual-menu/${id}.json`;

/** The menu a page renders: only the airframe the page belongs to is expanded;
 *  the others are a single link, however many aircraft there are. */
export function menuFor(route: string): MenuNode[] {
  return linkGroups(areas(aircraftMenus.map(a => (route.startsWith(a.href) ? a.build() : { id: a.id, title: a.title, href: a.href, summary: a.summary, lazy: aircraftMenuFile(a.id) }))));
}

/** Whether `route` is this node's page or one beneath it (so its branch opens). */
export const containsRoute = (node: MenuNode, route: string): boolean =>
  node.href === route || (node.children ?? []).some(c => containsRoute(c, route));

export const menuHrefs = (nodes: MenuNode[] = manualMenu): string[] =>
  nodes.flatMap(n => [...(n.href ? [n.href] : []), ...menuHrefs(n.children ?? [])]);

/** The path to a page, outermost first, including the page itself. */
export function manualTrail(href: string, nodes: MenuNode[] = manualMenu, trail: MenuNode[] = []): MenuNode[] | undefined {
  for (const n of nodes) {
    if (n.href === href) return [...trail, n];
    const found = manualTrail(href, n.children ?? [], [...trail, n]);
    if (found) return found;
  }
  return undefined;
}

/** Every group that has a landing page, with the pages that exist as files left to their own route. */
export function groupPages(nodes: MenuNode[] = manualMenu): MenuNode[] {
  return nodes.flatMap(n => [...(n.href && n.children ? [n] : []), ...groupPages(n.children ?? [])]);
}
