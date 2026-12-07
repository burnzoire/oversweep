import type { PanelSpec } from '../types';
import { tracer } from '../trace.ts';

/**
 * F-16C pilot fault list display (PFLD, right auxiliary console), DCS: a
 * character display listing the faults the FLCS detects. It has no controls
 * of its own; F-ACK clears it.
 *
 * Reference: the guide's p. 59 "Pilot Fault List Display (PFLD)" image (439 x
 * 174 JPEG, extracted with PyMuPDF, image 03), square-on. Character grid,
 * fitted to the lit characters: pitch 16.2 px from a first cell centred at
 * x 64; the two lit lines are 51 px apart, taken as lines 1 and 3 of five
 * 25.5 px apart from y 37; characters 17 px high and about 7 px wide.
 */
const PX = 5.83;
const { pt, mm } = tracer(PX);
const C = [219.5, 87] as const;
const src = 'DCS F-16C guide p. 59';

export const pfld: PanelSpec = {
  id: 'pfld',
  title: 'Pilot fault list display',
  canvas: [mm(439), mm(174)],
  source: {
    variant: 'DCS F-16C Viper (Block 50)',
    manual: 'Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 Aug 2026)',
    page: 59,
    image: 'p. 59 "Pilot Fault List Display (PFLD)" image, 439 x 174 px',
    rectify: 'not rectified: the camera is square-on to the display',
    pxPerMm: PX,
    scale: 'No fastener shows. Taken so the characters match the DED\'s (2.78 mm a cell): 16.2 px a cell gives 5.83 px/mm, a display about 75 mm wide.',
    shown: { display: 'flcs-bit-fail' },
    unresolved: [
      'Only two lit lines show; the display is taken as five lines of 22 characters, the lit ones the first and third.',
      'The brackets round FLCS BIT FAIL are lit boxes with dark arrows in the image, drawn as inverse characters; the guide says warnings carry a bracket.',
      'Cold and dark the display is blank.',
    ],
  },
  plate: [],
  engraving: [],
  placements: [
    {
      component: 'text-display', indicator: 'display', at: pt(...C), display: {
        bezel: [mm(435), mm(170)], screen: [mm(416), mm(157)],
        cols: 22, rows: 5, pitch: [mm(16.2), mm(25.5)], origin: [mm(64 - C[0]), mm(37 - C[1])], cap: mm(17), width: mm(8),
        pages: [
          { id: 'off', lines: [] },
          { id: 'flcs-bit-fail', lines: ['FLCS', '', '{>}FLCS  BIT   FAIL{<}', '', ''] },
        ],
      },
    },
  ],
  controls: [],
  indicators: [
    {
      id: 'display', name: 'Fault list', type: 'display',
      pages: [{ id: 'off', label: 'Blank' }, { id: 'flcs-bit-fail', label: 'FLCS BIT FAIL (example)' }],
      restPage: 'off',
      description: 'Lists the faults the FLCS detects. Warnings are FLCS faults and carry a bracket; cautions come from other FLCS elements, the engine and the avionics. Each item lights its caution light and MASTER CAUTION; F-ACK acknowledges it.',
      source: src,
    },
  ],
};
