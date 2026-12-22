# F-16C TDOA ranging — review notes

Manual → F-16C → Systems → HTS → TDOA ranging (`hts-tdoa`, 20 steps). Issue #492.

## What done looks like

The reader marks the TDOA sub-team on the TNDL STN page, sets OSB 18, answers lead's request (HUD arrow, TD-S, lock and assignment lines), then designates a radar and ranges it as master (TD-M, lock lines, +6, PGM1). It reads like the datalink procedures.

## Source

Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026): p. 539 (designation, TMS left long), p. 542 (master, PGM1, TMS aft), p. 543 (slave, HUD cues, OSB 18), pp. 545–546 (sub-team and control steps).

## Drawn as assumptions

- The red "range unknown" line runs from the master's circle to the edge; it is described but not pictured.
- TD-S shows as soon as the message is processed, before the turn.
- On the supporting jet, the yellow 6 under CNTL shows only when no expanded data does.
- The + and the PGM1 corner stay after TMS aft long; on the supporting jet the + stays after support ends.
- `<--TDOA` is drawn as the mirror of `TDOA-->`.
- The DCS switch steps straight from one member's T field to the next.
- Before the turn the flight turns with you, so members keep their places on the format.
- Error ellipse values short of PGM1 and the supporting jet's data values are made up.

## Simplifications

- The two halves are separate passes: you support lead as number 2, then lead the ranging with members 2 and 3.
- The turn toward the radar is flown for the reader.

Not checked in DCS. No aviation SME review yet.
