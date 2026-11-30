import type { CockpitLocator } from '../locator';

/**
 * DCS F-16C locator drawings, traced from the Eagle Dynamics guide's cockpit
 * views (instrument panel p. 20, left auxiliary p. 25, right auxiliary p. 27,
 * left console p. 29, right console p. 34). Labels are removed (too small to
 * read at locator size). The left console is redrawn as vector cells snapped to
 * shared edges; the outlines here are those cells. Right eyebrow and caution
 * outlines come with the reviewed drawings; the others follow the drawn panel
 * edges. The throttle is a landmark, so the sidewall controls (throttle travel
 * and canopy handle) are located by it.
 */
const dir = '/images/cockpit/f16c/locator';

export const f16cLocator: CockpitLocator = {
  airframe: 'f-16c',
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
    'air-cond': { region: 'right-console', outline: [[340, 83], [330, 194], [378, 196], [391, 85]] },
  },
};
