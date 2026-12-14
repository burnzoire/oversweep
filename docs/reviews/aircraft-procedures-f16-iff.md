# F-16C identification (IFF and NCTR) procedures: evidence

Issue #464. Two procedures: `iff-interrogate` and `radar-identify` (the planned Radar entry
"Identify contacts").

## What done looks like

- The reader works the stick, cursor and switches as in the datalink and radar procedures, and the
  radar format on the left MFD changes with each action.
- `iff-interrogate`: M4; SCAN; two green "4" replies, one with no radar return; cursor on the silent
  contact; LOS; no reply.
- `radar-identify`: a bugged target with its data; LOS and INVL beyond 25 NM; the target closing;
  MG29 and the red hostile triangle.

## Source

Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), pp. 48, 67–68, 88,
105, 404–405, 417–418 and 431–435. Page citations are on each step.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 48, 67-68, 88, 105, 404-405, 417-418, 431-435
```

## Not checked in DCS

Nothing here has been flown in the simulator. No DCS build is claimed.

## Assumed or inferred

- Page 67 marks the IFF MASTER knob as not implemented, while pp. 433–434 say it powers the AIFF.
  The procedure only has the reader check it is at NORM.
- A green reply circle is drawn 9 px in radius with its offset from the return as on p. 435.
- The NCTR hostile symbol follows the p. 432 key (red, pointing along its heading). The p. 431
  figure shows it magenta and turned, so colour and orientation are assumed.
- LOS stays up while the NCTR result shows, as in the p. 431 figure; how long it stays is not given.
- INVL is shown for a target outside the range limit; how long NCTR takes to answer is not given.
- A TMS press of half a second or more does not count as a SCAN.
- The scenario's contacts, positions, speeds and altitudes are made up.

Other drawing assumptions are in the MFD panel spec's `unresolved` list.

## Not covered

The IFF DED page is not implemented in DCS (p. 105), and the panel's codes, Mode 1–3 and BACK UP
functions are not implemented (pp. 67–68). Interrogating with the radar silent (p. 435) is not walked
through.
