# F-16C datalink (TNDL) procedures: evidence

Issues #528, #529 and #530. Three procedures: `datalink-setup`, `datalink-tracks`, `datalink-share`.

## Source

Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), pp. 205-206 and 451–483. Page
citations are on each step.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 205-206, 451-483
```

## Not checked in DCS

Nothing here has been flown in the simulator. No DCS build is claimed.

## Assumed or inferred

The guide does not show or state these:

- The sync status moves INPROG, COARSE, FINE within a few seconds (p. 459 defines the states, not
  their timing).
- A single XMT keypress takes NONE to HI and needs no ENTR (p. 464 gives only "cycle").
- The order of fields the DCS switch steps through on the TNDL and TNDL STN pages is read from
  the figures (pp. 460–461).
- Nothing appears on the sender's own displays when a point is transmitted.
- The HTS radar designation steps (pp. 482–483) use their own HAD pages (`had-dl-*`) on the HTS
  procedure's symbols.
- A shot line is drawn as the lock line flashing (p. 474); its flash rate is assumed.
- Lock and shot lines are drawn dashed, as the guide's figures show, though its text says solid.
- The scenario's callsigns, track numbers, channels, positions and altitudes are made up.

Panel assumptions are listed in each panel spec's `unresolved` list.

## Not covered

Fighter, mission and special channel changes, the flight lead setting and donor editing are not
implemented in DCS (pp. 460, 463, 466). Mission-editor settings (pp. 466–467) and TDOA sub-teams
(see the HTS procedures) are not part of these procedures. Manual time synchronisation is
described in a note, not walked through.
