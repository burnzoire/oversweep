import type { CockpitLocator } from '../locator';

/**
 * DCS F-16C locator drawings, traced from the Eagle Dynamics guide's cockpit
 * views (instrument panel p. 20, left auxiliary p. 25, right auxiliary p. 27,
 * left console p. 29, right console p. 34). ELEC, TEST, right eyebrow and caution
 * outlines come with the reviewed drawings; the others follow the drawn panel
 * edges. The throttle is a landmark, so the sidewall controls (throttle travel
 * and canopy handle) are located by it.
 */
const dir = '/images/cockpit/f16c/locator';

export const f16cLocator: CockpitLocator = {
  airframe: 'f-16c',
  seated: { image: `${dir}/seated-view.webp`, width: 1650, height: 928, alt: 'Line drawing of the DCS F-16C cockpit viewed from the seat' },
  regions: [
    { id: 'left-console', title: 'Left console', image: `${dir}/left-console.png`, width: 806, height: 294, overview: [[274, 697], [550, 667], [517, 918], [184, 918]] },
    { id: 'left-aux-console', title: 'Left auxiliary console', image: `${dir}/left-aux-console.png`, width: 385, height: 368, overview: [] },
    { id: 'instrument-panel', title: 'Instrument panel', image: `${dir}/instrument-panel.png`, width: 372, height: 378, overview: [[1063, 35], [1188, 149], [1192, 247], [1128, 239], [1054, 117]] },
    { id: 'right-aux-console', title: 'Right auxiliary console', image: `${dir}/right-aux-console.png`, width: 386, height: 364, overview: [[1070, 428], [1184, 419], [1209, 547], [1073, 559]] },
    { id: 'right-console', title: 'Right console', image: `${dir}/right-console.png`, width: 780, height: 294, overview: [] },
  ],
  panels: {
    'elec': { region: 'left-console', outline: [[342.62, 72.76], [422.3, 67.81], [429.23, 127.2], [350.54, 138.59]] },
    'test': { region: 'left-console', outline: [[49.11, 46.03], [110.48, 43.06], [103.06, 130.67], [38.22, 132.15]] },
    'fuel': { region: 'left-console', outline: [[340, 37], [227, 43], [226, 85], [341, 78]] },
    'eng-jet-start': { region: 'left-console', outline: [[546, 60], [539, 55], [422, 68], [429, 126], [553, 111]] },
    'sidewall-controls': { region: 'left-console', where: 'Left sidewall, beside the throttle', outline: [[608, 41], [607, 46], [617, 69], [632, 83], [651, 95], [667, 109], [677, 128], [683, 152], [692, 161], [705, 164], [716, 158], [718, 146], [727, 148], [729, 156], [741, 159], [748, 156], [753, 144], [765, 146], [781, 137], [787, 128], [787, 116], [768, 110], [758, 101], [732, 93], [705, 81], [675, 61], [668, 52], [675, 38], [675, 33], [671, 26], [664, 24], [648, 25], [641, 21], [636, 21], [616, 31]] },
    'landing-gear': { region: 'left-aux-console', outline: [[95, 125], [85, 151], [267, 215], [337, 60], [337, 55], [215, 30], [156, 72]] },
    'right-eyebrow': { region: 'instrument-panel', where: 'Instrument panel, right eyebrow', outline: [[308.73, 146.57], [315.04, 140.96], [346.6, 178.83], [340.99, 185.84]] },
    'left-eyebrow': { region: 'instrument-panel', where: 'Instrument panel, left eyebrow', outline: [[78, 135], [61, 132], [16, 188], [15, 192], [25, 196], [38, 178], [45, 176], [53, 167], [58, 158], [62, 155], [66, 155], [73, 148]] },
    'engine-instruments': { region: 'instrument-panel', outline: [[301, 173], [319, 173], [343, 271], [308, 271], [303, 249]] },
    'caution': { region: 'right-aux-console', outline: [[97.38, 137.94], [173.61, 107.97], [178.46, 108.85], [208.86, 174.07], [207.54, 178.47], [128.23, 217.69]] },
    'hyd-pressure': { region: 'right-aux-console', outline: [[214, 98], [199, 104], [181, 101], [175, 96], [175, 86], [180, 81], [189, 81], [214, 93]] },
    'air-cond': { region: 'right-console', outline: [[340, 83], [330, 194], [378, 196], [391, 85]] },
  },
};
