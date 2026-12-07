import type { AircraftCockpit } from '../types';
import { elec } from './elec.ts';
import { audio } from './audio.ts';
import { engJetStart } from './eng-jet-start.ts';
import { fuel } from './fuel.ts';
import { landingGear } from './landing-gear.ts';
import { cmds } from './cmds.ts';
import { airCond } from './air-cond.ts';
import { caution } from './caution.ts';
import { rightEyebrow } from './right-eyebrow.ts';
import { leftEyebrow } from './left-eyebrow.ts';
import { extLighting } from './ext-lighting.ts';
import { ecm } from './ecm.ts';
import { uhf } from './uhf.ts';
import { snsrPwr } from './snsr-pwr.ts';
import { interiorLighting } from './interior-lighting.ts';
import { avionicsPower } from './avionics-power.ts';
import { engineInstruments } from './engine-instruments.ts';
import { fuelQty } from './fuel-qty.ts';
import { fuelQtySel } from './fuel-qty-sel.ts';
import { fltControl } from './flt-control.ts';
import { manualTrim } from './manual-trim.ts';
import { manualPitchOverride } from './manual-pitch-override.ts';
import { fuelFlow } from './fuel-flow.ts';
import { epu } from './epu.ts';
import { defog } from './defog.ts';
import { sidewallControls } from './sidewall-controls.ts';
import { test } from './test.ts';
import { hydPressure } from './hyd-pressure.ts';
import { epuFuel } from './epu-fuel.ts';
import { aoaIndexer } from './aoa-indexer.ts';
import { arNwsIndicator } from './ar-nws-indicator.ts';
import { iff } from './iff.ts';
import { sai } from './sai.ts';
import { icp } from './icp.ts';
import { ded } from './ded.ts';
import { altimeter } from './altimeter.ts';
import { ehsi } from './ehsi.ts';
import { hud } from './hud.ts';
import { misc } from './misc.ts';
import { airspeedMach } from './airspeed-mach.ts';
import { aoaIndicator } from './aoa-indicator.ts';
import { vvi } from './vvi.ts';
import { cabinPressure } from './cabin-pressure.ts';
import { clock } from './clock.ts';
import { adi } from './adi.ts';
import { compass } from './compass.ts';
import { pfld } from './pfld.ts';
import { canopyHandcrank } from './canopy-handcrank.ts';
import { hudControl } from './hud-control.ts';
import { leftMfd, rightMfd } from './mfd.ts';
import { hmcs } from './hmcs.ts';
import { hmcsView } from './hmcs-view.ts';
import { oxygen } from './oxygen.ts';
import { stick } from './stick.ts';
import { throttleGrip } from './throttle-grip.ts';
import { seatArmingLever } from './seat-arming-lever.ts';
import { antiIce } from './anti-ice.ts';
import { avtr } from './avtr.ts';
import { ky58 } from './ky-58.ts';
import { canopyJettison } from './canopy-jettison.ts';
import { antiGTest } from './anti-g-test.ts';
import { altGear } from './alt-gear.ts';
import { ejectionSeat } from './ejection-seat.ts';
import { miscSwitches } from './misc-switches.ts';
import { threatWarningAux } from './threat-warning-aux.ts';
import { threatWarningAzimuth } from './threat-warning-azimuth.ts';
import { threatWarningPrime } from './threat-warning-prime.ts';

/**
 * DCS F-16C cockpit catalogue: areas and panels in the order the official guide
 * describes them (Cockpit Overview, pp. 43–82). Ids are stable: procedures and
 * links refer to `<panel id>` and `<panel id>.<control id>`. A panel without a
 * `spec` is listed but not yet built.
 */
export const f16cCockpit: AircraftCockpit = {
  id: 'dcs-f16c',
  airframe: 'f-16c',
  title: 'F-16C Viper',
  variant: 'DCS F-16C Viper (Block 50)',
  manual: {
    title: 'Eagle Dynamics — DCS F-16C Viper Early Access Guide',
    url: 'https://www.digitalcombatsimulator.com/en/downloads/documentation/dcs-viper_early_access_manual_en/',
    edition: 'EN, 16 August 2026',
  },
  areas: [
    {
      id: 'instrument-panel', title: 'Instrument panel', panels: [
        { id: 'aoa-indexer', title: 'AoA indexer', page: 44, spec: aoaIndexer },
        { id: 'ar-nws-indicator', title: 'AR status / NWS indicator', page: 45, spec: arNwsIndicator },
        { id: 'hud', title: 'Head-up display (HUD)', page: 90, spec: hud },
        { id: 'hmcs-view', title: 'Helmet view (HMCS)', page: 576, spec: hmcsView },
        { id: 'icp', title: 'Integrated control panel (ICP)', page: 99, spec: icp },
        { id: 'ded', title: 'Data entry display (DED)', page: 101, spec: ded },
        { id: 'left-eyebrow', title: 'Left eyebrow lights', page: 45, spec: leftEyebrow },
        { id: 'right-eyebrow', title: 'Right eyebrow lights', page: 46, spec: rightEyebrow },
        { id: 'misc', title: 'MISC panel', page: 47, spec: misc },
        // The RF switch (p. 48) is on the MISC panel: `misc.rf`.
        { id: 'sai', title: 'Standby attitude indicator', page: 49, spec: sai },
        { id: 'engine-instruments', title: 'Engine instruments', page: 50, spec: engineInstruments },
        { id: 'fuel-flow', title: 'Fuel flow indicator', page: 50, spec: fuelFlow },
        { id: 'airspeed-mach', title: 'Airspeed / Mach indicator', page: 51, spec: airspeedMach },
        { id: 'altimeter', title: 'Altimeter', page: 51, spec: altimeter },
        { id: 'aoa-indicator', title: 'AoA indicator', page: 52, spec: aoaIndicator },
        { id: 'vvi', title: 'Vertical velocity indicator', page: 52, spec: vvi },
        { id: 'adi', title: 'Attitude director indicator', page: 53, spec: adi },
        { id: 'ehsi', title: 'Electronic HSI (EHSI)', page: 230, spec: ehsi },
        { id: 'fuel-qty-sel', title: 'FUEL QTY SEL panel', page: 54, spec: fuelQtySel },
        { id: 'left-mfd', title: 'Left MFD', page: 122, spec: leftMfd },
        { id: 'right-mfd', title: 'Right MFD', page: 122, spec: rightMfd },
        { id: 'threat-warning-azimuth', title: 'Threat warning azimuth indicator', page: 694, spec: threatWarningAzimuth },
        { id: 'threat-warning-prime', title: 'Threat Warning Prime control panel', page: 695, spec: threatWarningPrime },
      ],
    },
    {
      id: 'left-aux-console', title: 'Left auxiliary console', panels: [
        { id: 'landing-gear', title: 'Landing gear panel', page: 55, spec: landingGear },
        { id: 'threat-warning-aux', title: 'THREAT WARNING AUX panel', page: 696, spec: threatWarningAux },
        { id: 'cmds', title: 'CMDS control panel', page: 697, spec: cmds },
        { id: 'hmcs', title: 'HMCS control panel', page: 57, spec: hmcs },
        { id: 'alt-gear', title: 'ALT GEAR handle', page: 57, spec: altGear },
      ],
    },
    {
      id: 'right-aux-console', title: 'Right auxiliary console', panels: [
        { id: 'compass', title: 'Magnetic compass', page: 58, spec: compass },
        { id: 'fuel-qty', title: 'Fuel quantity indicator', page: 58, spec: fuelQty },
        { id: 'pfld', title: 'Pilot fault list display', page: 59, spec: pfld },
        { id: 'caution', title: 'Caution light panel', page: 59, spec: caution },
        { id: 'hyd-pressure', title: 'Hydraulic pressure indicators', page: 61, spec: hydPressure },
        { id: 'epu-fuel', title: 'EPU fuel quantity indicator', page: 61, spec: epuFuel },
        { id: 'cabin-pressure', title: 'Cabin pressure indicator', page: 61, spec: cabinPressure },
        { id: 'clock', title: 'Clock', page: 61, spec: clock },
      ],
    },
    {
      id: 'left-console', title: 'Left console', panels: [
        { id: 'manual-pitch-override', title: 'Manual pitch override switch', page: 62, spec: manualPitchOverride },
        { id: 'eng-jet-start', title: 'ENG & JET START panel', page: 63, spec: engJetStart },
        { id: 'epu', title: 'EPU panel', page: 64, spec: epu },
        { id: 'elec', title: 'ELEC panel', page: 64, spec: elec },
        { id: 'audio', title: 'AUDIO 1 & 2 panels', page: 65, spec: audio },
        { id: 'avtr', title: 'AVTR panel', page: 66, spec: avtr },
        { id: 'fuel', title: 'FUEL panel', page: 67, spec: fuel },
        { id: 'iff', title: 'IFF panel', page: 67, spec: iff },
        { id: 'ext-lighting', title: 'EXT LIGHTING panel', page: 69, spec: extLighting },
        { id: 'ecm', title: 'ECM panel', page: 706, spec: ecm },
        { id: 'uhf', title: 'UHF backup panel', page: 259, spec: uhf },
        { id: 'flt-control', title: 'FLT CONTROL panel', page: 71, spec: fltControl },
        { id: 'manual-trim', title: 'MANUAL TRIM panel', page: 72, spec: manualTrim },
        { id: 'test', title: 'TEST panel', page: 72, spec: test },
        { id: 'canopy-jettison', title: 'Canopy jettison T-handle', page: 74, spec: canopyJettison },
        { id: 'defog', title: 'DEFOG lever', page: 74, spec: defog },
        { id: 'anti-g-test', title: 'ANTI-G TEST button', page: 62, spec: antiGTest },
      ],
    },
    {
      id: 'left-sidewall', title: 'Left sidewall', panels: [
        { id: 'throttle', title: 'Throttle', page: 86, spec: throttleGrip },
        // Controls on the vertical sidewall above the throttle: canopy switch
        // and handle (p. 73) and CHAFF/FLARE dispense button (p. 708). The
        // handcrank is further aft, so it has its own page. DEFOG and the
        // canopy jettison T-handle are on the (horizontal) left console.
        { id: 'sidewall-controls', title: 'Sidewall controls', page: 73, spec: sidewallControls },
        { id: 'canopy-handcrank', title: 'Manual canopy handcrank', page: 62, spec: canopyHandcrank },
      ],
    },
    {
      id: 'right-console', title: 'Right console', panels: [
        { id: 'stick', title: 'Side stick controller', page: 83, spec: stick },
        { id: 'snsr-pwr', title: 'SNSR PWR panel', page: 75, spec: snsrPwr },
        { id: 'interior-lighting', title: 'Interior LIGHTING panel', page: 76, spec: interiorLighting },
        { id: 'air-cond', title: 'AIR COND panel', page: 76, spec: airCond },
        { id: 'ky-58', title: 'KY-58 secure voice panel', page: 77, spec: ky58 },
        { id: 'oxygen', title: 'OXYGEN regulator panel', page: 77, spec: oxygen },
        { id: 'anti-ice', title: 'ANTI ICE & ANT SEL switches', page: 78, spec: antiIce },
        { id: 'avionics-power', title: 'AVIONICS POWER panel', page: 78, spec: avionicsPower },
        { id: 'misc-switches', title: 'Voice message, zeroize, seat adjust, nuclear consent and plain/cipher switches', page: 80, spec: miscSwitches },
        { id: 'hud-control', title: 'HUD control panel', page: 94, spec: hudControl },
      ],
    },
    {
      id: 'ejection-seat', title: 'Ejection seat', panels: [
        { id: 'seat-arming-lever', title: 'Ejection seat arming lever', page: 81, spec: seatArmingLever },
        { id: 'ejection-seat', title: 'Ejection handle and manual chute lever', page: 81, spec: ejectionSeat },
      ],
    },
  ],
};

export const cockpits = [f16cCockpit];
export const builtPanels = (c: AircraftCockpit) =>
  c.areas.flatMap(a => a.panels.filter(p => p.spec).map(p => ({ area: a, panel: p, spec: p.spec! })));
export const cockpitRoute = (c: AircraftCockpit) => `manual/aircraft-procedures/${c.airframe}/cockpit/`;
export const panelRoute = (c: AircraftCockpit, panelId: string) => `${cockpitRoute(c)}${panelId}/`;
