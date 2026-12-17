import type { CockpitLocator } from '../locator';

/**
 * DCS F-16C locator drawings, traced from the Eagle Dynamics guide's cockpit
 * views (instrument panel p. 20, left auxiliary p. 25, right auxiliary p. 27,
 * left console p. 29, right console p. 34). Labels are removed (too small to
 * read at locator size). The left console is redrawn as vector cells snapped to
 * shared edges; the outlines here are those cells. Right eyebrow and caution
 * outlines come with the reviewed drawings; the others follow the drawn panel
 * edges. The throttle is a landmark, so the sidewall controls (throttle travel
 * and canopy handle) are located by it. The ALT GEAR handle's recess is on the
 * sidewall, which the left auxiliary drawing leaves blank: its outline is the
 * recess from the p. 55 overview, mapped by the THREAT WARNING AUX panel's
 * corners and kept inside the drawing (a few px right of the mapping).
 */
const dir = '/images/cockpit/f16c/locator';

export const f16cLocator: CockpitLocator = {
  airframe: 'f-16c',
  eitherOf: [{ ids: ['left-mfd', 'right-mfd'], title: 'Left/right MFD' }],
  regions: [
    { id: 'left-console', title: 'Left console', image: `${dir}/left-console.svg`, width: 806, height: 294 },
    { id: 'left-aux-console', title: 'Left auxiliary console', image: `${dir}/left-aux-console.png`, width: 385, height: 368 },
    { id: 'instrument-panel', title: 'Instrument panel', image: `${dir}/instrument-panel.png`, width: 372, height: 378 },
    { id: 'right-aux-console', title: 'Right auxiliary console', image: `${dir}/right-aux-console.png`, width: 386, height: 364 },
    { id: 'right-console', title: 'Right console', image: `${dir}/right-console.png`, width: 780, height: 294 },
  ],
  panels: {
    'elec': { region: 'left-console', outline: [[422, 67.5], [341.8, 75.2], [349.4, 137.5], [428.1, 126.5]] },
    'test': { region: 'left-console', outline: [[109.5, 43], [49, 46], [38, 131.5], [102.5, 133.8]] },
    'fuel': { region: 'left-console', outline: [[340.5, 36.5], [225.5, 41], [225.5, 85.5], [341.8, 75.2]] },
    'eng-jet-start': { region: 'left-console', outline: [[546.5, 60.5], [540, 55], [422, 67.5], [428.2, 127.9], [553, 112.5]] },
    'sidewall-controls': { region: 'left-console', where: 'Left sidewall, beside the throttle', outline: [[608, 41], [607, 46], [617, 69], [632, 83], [651, 95], [667, 109], [677, 128], [683, 152], [692, 161], [705, 164], [716, 158], [718, 146], [727, 148], [729, 156], [741, 159], [748, 156], [753, 144], [765, 146], [781, 137], [787, 128], [787, 116], [768, 110], [758, 101], [732, 93], [705, 81], [675, 61], [668, 52], [675, 38], [675, 33], [671, 26], [664, 24], [648, 25], [641, 21], [636, 21], [616, 31]] },
    'landing-gear': { region: 'left-aux-console', outline: [[95, 125], [85, 151], [267, 215], [337, 60], [337, 55], [215, 30], [156, 72]] },
    'right-eyebrow': { region: 'instrument-panel', where: 'Instrument panel, right eyebrow', outline: [[308.73, 146.57], [315.04, 140.96], [346.6, 178.83], [340.99, 185.84]] },
    'left-eyebrow': { region: 'instrument-panel', where: 'Instrument panel, left eyebrow', outline: [[78, 135], [61, 132], [16, 188], [15, 192], [25, 196], [38, 178], [45, 176], [53, 167], [58, 158], [62, 155], [66, 155], [73, 148]] },
    'engine-instruments': { region: 'instrument-panel', outline: [[301, 173], [319, 173], [343, 271], [308, 271], [303, 249]] },
    'caution': { region: 'right-aux-console', outline: [[97.38, 137.94], [173.61, 107.97], [178.46, 108.85], [208.86, 174.07], [207.54, 178.47], [128.23, 217.69]] },
    'hyd-pressure': { region: 'right-aux-console', outline: [[214, 98], [199, 104], [181, 101], [175, 96], [175, 86], [180, 81], [189, 81], [214, 93]] },
    'throttle': { region: 'left-console', where: 'Left sidewall, throttle grip', outline: [[608, 41], [607, 46], [617, 69], [632, 83], [651, 95], [667, 109], [677, 128], [683, 152], [692, 161], [705, 164], [716, 158], [718, 146], [727, 148], [729, 156], [741, 159], [748, 156], [753, 144], [765, 146], [781, 137], [787, 128], [787, 116], [768, 110], [758, 101], [732, 93], [705, 81], [675, 61], [668, 52], [675, 38], [675, 33], [671, 26], [664, 24], [648, 25], [641, 21], [636, 21], [616, 31]] },
    'hud': { region: 'instrument-panel', outline: [[118, 20], [132, 122], [169, 116], [203, 116], [240, 122], [253, 26], [252, 19], [213, 7], [172, 5], [144, 10]] },
    'icp': { region: 'instrument-panel', outline: [[133, 125], [138, 200], [234, 200], [238, 125]] },
    'ded': { region: 'instrument-panel', outline: [[243, 128], [242, 149], [298, 149], [299, 128]] },
    'left-mfd': { region: 'instrument-panel', outline: [[76, 174], [78, 236], [137, 236], [135, 174]] },
    'right-mfd': { region: 'instrument-panel', outline: [[237, 174], [235, 236], [294, 236], [296, 174]] },
    'misc': { region: 'instrument-panel', outline: [[61, 175], [50, 175], [38, 181], [31, 271], [61, 271], [64, 264]] },
    'sai': { region: 'instrument-panel', outline: [[265.4, 160.2], [264.1, 165.1], [260.5, 168.7], [255.6, 170], [250.7, 168.7], [247.1, 165.1], [245.8, 160.2], [247.1, 155.3], [250.7, 151.7], [255.6, 150.4], [260.5, 151.7], [264.1, 155.3]] },
    'fuel-flow': { region: 'instrument-panel', outline: [[275, 155], [309, 155], [309, 171], [275, 171]] },
    'aoa-indexer': { region: 'instrument-panel', outline: [[111, 98], [123, 98], [123, 124], [111, 124]] },
    'ar-nws-indicator': { region: 'instrument-panel', outline: [[249, 98], [261, 98], [261, 124], [249, 124]] },
    'altimeter': { region: 'instrument-panel', outline: [[225.5, 229], [224.1, 236.1], [220.1, 242.1], [214.1, 246.1], [207, 247.5], [199.9, 246.1], [193.9, 242.1], [189.9, 236.1], [188.5, 229], [189.9, 221.9], [193.9, 215.9], [199.9, 211.9], [207, 210.5], [214.1, 211.9], [220.1, 215.9], [224.1, 221.9]] },
    'ehsi': { region: 'instrument-panel', outline: [[205, 316], [203.6, 323.1], [199.6, 329.1], [193.6, 333.1], [186.5, 334.5], [179.4, 333.1], [173.4, 329.1], [169.4, 323.1], [168, 316], [169.4, 308.9], [173.4, 302.9], [179.4, 298.9], [186.5, 297.5], [193.6, 298.9], [199.6, 302.9], [203.6, 308.9]] },
    'fuel-qty-sel': { region: 'instrument-panel', outline: [[208, 294], [209, 327], [208, 338], [204, 340], [204, 358], [224, 358], [232, 340], [230, 294]] },
    'flt-control': { region: 'left-console', outline: [[225.5, 41], [109.5, 43], [102.5, 133.8], [224.6, 130.5]] },
    'manual-trim': { region: 'left-console', outline: [[225.4, 130.5], [102.5, 133.8], [98.5, 216.5], [114, 220], [227.5, 219.9]] },
    'manual-pitch-override': { region: 'left-console', outline: [[581, 51], [540, 55], [546.5, 60.5], [553, 112.5], [594.2, 107.9]] },
    'epu': { region: 'left-console', outline: [[439, 42], [420, 42], [412, 31], [340.5, 36.5], [341.8, 75.2], [441.2, 65.6]] },
    'iff': { region: 'left-console', outline: [[341.8, 75.2], [225.1, 85.5], [225.6, 162.4], [351.3, 152.3]] },
    'uhf': { region: 'left-console', outline: [[648, 102], [553, 112.5], [575, 239], [688, 229]] },
    'ecm': { region: 'left-console', outline: [[453.4, 124.8], [398.2, 130.7], [410.5, 254.5], [472, 248]] },
    'audio': { region: 'left-console', outline: [[553, 112.5], [453.4, 124.8], [472, 248], [575, 239]] },
    'ext-lighting': { region: 'left-console', outline: [[348, 152.6], [226.2, 162.5], [228, 233.5], [355, 227.9]] },
    'hmcs': { region: 'left-aux-console', outline: [[91, 250], [81, 285], [205, 349], [222, 318], [221, 314]] },
    'threat-warning-prime': { region: 'instrument-panel', outline: [[80, 140], [101, 140], [102, 173], [76, 173]] },
    'threat-warning-azimuth': { region: 'instrument-panel', outline: [[101, 140], [131, 139], [135, 173], [102, 173]] },
    'threat-warning-aux': { region: 'left-aux-console', outline: [[70, 179], [111, 199], [92, 249], [80, 285], [38, 260]] },
    'alt-gear': { region: 'left-aux-console', where: 'Left auxiliary console, left of the THREAT WARNING AUX panel', outline: [[17, 193], [40, 212], [36, 254], [19, 253], [2, 235], [4, 200]] },
    'cmds': { region: 'left-aux-console', outline: [[125, 165], [267, 215], [222, 316], [91, 250], [110, 197]] },
    'snsr-pwr': { region: 'right-console', outline: [[192, 77], [179, 77], [173, 96], [159, 97], [151, 178], [156, 187], [176, 186]] },
    'hud-control': { region: 'right-console', outline: [[194, 78], [177, 187], [233, 189], [250, 78]] },
    'oxygen': { region: 'right-console', outline: [[414, 123], [403, 211], [523, 212], [522, 123]] },
    'avionics-power': { region: 'right-console', outline: [[524, 124], [524, 212], [648, 210], [636, 127]] },
    'fuel-qty': { region: 'right-aux-console', outline: [[133, 22], [122, 26], [116, 32], [113, 39], [113, 50], [116, 57], [122, 63], [137, 67], [148, 63], [153, 58], [157, 49], [157, 40], [155, 34], [148, 26]] },
    'epu-fuel': { region: 'right-aux-console', outline: [[282, 161], [280.4, 169], [275.8, 175.8], [269, 180.4], [261, 182], [253, 180.4], [246.2, 175.8], [241.6, 169], [240, 161], [241.6, 153], [246.2, 146.2], [253, 141.6], [261, 140], [269, 141.6], [275.8, 146.2], [280.4, 153]] },
    'stick': { region: 'right-aux-console', outline: [[213, 95], [186, 111], [182, 117], [182, 128], [199, 159], [216, 164], [219, 170], [217, 175], [211, 177], [203, 186], [203, 195], [212, 204], [225, 208], [225, 228], [202, 238], [202, 247], [220, 268], [231, 275], [248, 279], [271, 279], [287, 273], [296, 264], [297, 250], [290, 240], [269, 228], [268, 200], [251, 104], [244, 95], [237, 92]], where: 'Side stick, right of the seat' },
    'air-cond': { region: 'right-console', outline: [[340, 83], [330, 194], [378, 196], [391, 85]] },
  },
};
