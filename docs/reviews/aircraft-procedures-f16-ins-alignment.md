# Aircraft Procedures — F-16C INS alignment (issues #503, #439)

## Scope
- **Article** *Navigation and INS* (Systems): the alignments and when to use each, status values, attitude mode, INS/GPS blending, NAV STATUS and NAV COMMANDS, drift and DCS GPS limits.
- **Normal gyrocompass** (`ins-align-norm`): parked at Incirlik after a tow; ALIGN NORM, type latitude and longitude, confirm altitude, RDY at 62, flashing at 10, NAV.
- **In flight with GPS** (`ins-align-inflight`): after a degraded stored heading alignment and takeoff; IN FLT ALIGN, STBY → ALIGN → NAV, INS page, NAV.
- **In flight without GPS** (`ins-align-nogps`): the navigation update scene over Abu al-Duhur; IN FLT ALIGN, magnetic heading, MAN, status 75, FCR position fix, NAV.

Stored heading is not repeated: *After Engine Start & Before Taxi* teaches it, and the article links there.

## New cockpit states
- `ded.ts`: INS page states (typing LAT/LNG, SALT focus, statuses) and INS INFLT ALGN pages, laid out on the pp. 172, 174, 175, 177 and 178 figures.
- `hud.ts`: the alignment cue gains STBY, MAN and NAV.
- `ehsi.ts`, `render.ts`: the ATT flag is yellow (p. 179); a new `steering` state removes the pointer, deviation bar and range in attitude mode.
- `procedure-hts.ts`: three scenarios; `blink` pages for a flashing indication (off under reduced motion).

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), read from the PDF: navigation and INS pp. 167–173; normal, stored heading and in-flight alignments pp. 174–178; attitude mode p. 179; navigation solutions, NAV STATUS and NAV COMMANDS pp. 180–182; FIX page and FCR fix pp. 192–195; EHSI warning flag p. 232.

## Illustrative, not sourced
True heading drawn equal to magnetic heading (no variation applied); elapsed times and in-between statuses; the positions, ground speeds and the moved parking spot; the no-GPS fix's 0.67 NM delta (reused from the navigation updates). Playbacks are compressed.

## Assumptions to check in the sim
- Passing STOR HDG on the way to NORM, and CAL on the way to or from IN FLT ALIGN, has no effect.
- The in-flight time into alignment stands still, as the pp. 177–178 figures show.
- With GPS the INFLT ALGN page shows only COMPASS HDG, at 0°, with no FIX NECESSARY.
- The INS page stays up after the knob goes to NAV.
- The HUD steerpoint symbols are still drawn during an in-flight alignment. The EHSI drops its bearing pointer, deviation bar and range with the yellow ATT flag (p. 179).
- During the no-GPS fix the FIX page reads as in the navigation updates (SYS ACCUR MED).
- MAN stays in the HUD after the fix until status 10.

## Verification
A fresh-context agent review of d5e30386 found no blocker in the scenario logic; its ten findings (steerpoint number on the no-GPS pages, EHSI contradicting the HUD and the text, flag colour, GPS switch against the FIX page, citations and wording, a result that auto-advanced) are resolved. The SME review has not been run.

No DCS build was available: not checked in the sim. All 31 steps of the three procedures were walked in the built site with Playwright by mouse-clicking the panel controls (the cursor slew driven through the `cockpit:analog` event); each completes with no page errors.
