# Aircraft Procedures — F-16C INS alignment (issues #503, #439)

## Scope
- **Article** *INS alignment modes* (Navigation, the procedures' landing page): the alignments and when to use each, status values, attitude mode, drift and DCS GPS limits. NAV STATUS and NAV COMMANDS are in the *Navigation updates* article. It was first published as Systems → *Navigation and INS*; that address redirects here.
- **Normal gyrocompass** (`ins-align-norm`): parked at Incirlik after a tow; ALIGN NORM, type latitude and longitude, confirm altitude, RDY at 62, flashing at 10, NAV.
- **In flight with GPS** (`ins-align-inflight`): after a degraded stored heading alignment and takeoff; IN FLT ALIGN, STBY → ALIGN → NAV, INS page, NAV.
- **In flight without GPS** (`ins-align-nogps`): the navigation update scene over Abu al-Duhur; IN FLT ALIGN, magnetic heading, MAN, status 75, FCR position fix, NAV.

Stored heading is not repeated: *After Engine Start & Before Taxi* teaches it, and the article links there.

## New cockpit states
- `ded.ts`: INS page states (typing LAT/LNG, SALT focus, statuses) and INS INFLT ALGN pages, laid out on the pp. 172, 174, 175, 177 and 178 figures.
- `hud.ts`: the alignment cue gains STBY, MAN and NAV.
- `ehsi.ts`, `render.ts`: the ATT flag is yellow (p. 179); a new `steering` state removes the pointer, deviation bar and range in attitude mode.
- `hud.ts`, `render.ts`: a new `nav-data` state takes the steerpoint symbols and readouts off the HUD.
- `procedure-hts.ts`: three scenarios; `blink` pages for a flashing indication (off under reduced motion).

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), read from the PDF: navigation and INS pp. 167–173; normal, stored heading and in-flight alignments pp. 174–178; attitude mode p. 179; navigation solutions, NAV STATUS and NAV COMMANDS pp. 180–182; FIX page and FCR fix pp. 192–195; EHSI warning flag p. 233; INS knob p. 79.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 79; 83-84; 167-182; 192-195; 233; 437; 443-444
```

## Where the guide differs from itself
p. 79 says IN FLT ALIGN holds the INS in attitude mode until a coarse alignment is complete; p. 179 lists the whole in-flight alignment. The pages follow p. 179: the ATT flag stays until the knob goes to NAV.

pp. 170–171 give the position entry formats as DDMMMMM and DDDMMMMM; p. 174 gives DDMMM and DDDMMM, which matches the DD°MM.M′ display. The procedure follows p. 174.

## Illustrative, not sourced
True heading drawn equal to magnetic heading (no variation applied); elapsed times and in-between statuses; the positions, ground speeds and the moved parking spot; the no-GPS fix's 0.67 NM delta (reused from the navigation updates). Playbacks are compressed.

## Assumptions to check in the sim
- Passing STOR HDG on the way to NORM has no effect. (CAL has no function, p. 79.)
- The in-flight time into alignment stands still, as the pp. 177–178 figures show.
- With GPS the INFLT ALGN page shows only COMPASS HDG, at 0°, with no FIX NECESSARY.
- The INS page stays up after the knob goes to NAV.
- During an in-flight alignment the HUD drops the steerpoint diamond, steering cue and readouts (p. 179 gives no navigation data but does not describe the HUD). Without GPS they are drawn again once the fix is accepted. In the normal ground alignment they, and the EHSI’s steering, are not drawn until the knob goes to NAV. The EHSI drops its bearing pointer, deviation bar and range with the yellow ATT flag (p. 179).
- During the no-GPS fix the FIX page reads as in the navigation updates (SYS ACCUR MED).
- MAN stays in the HUD after the fix until status 10.
- The flight path marker moves normally in an in-flight alignment (p. 179 describes it frozen only for ATT before an early takeoff).

## Verification
A fresh-context agent review of d5e30386 found no blocker in the scenario logic; its ten findings (steerpoint number on the no-GPS pages, EHSI contradicting the HUD and the text, flag colour, GPS switch against the FIX page, citations and wording, a result that auto-advanced) are resolved.

Aviation SME review of a7e53b26 (2026-12-11): BLOCKED on two findings, the HUD keeping steerpoint symbols in an in-flight alignment and the steady-flight requirement being understated. Both and the smaller findings are changed after that head.

Aviation SME review of 0fc9a413 (2026-12-11): READY, no blockers. Its small findings are changed after that head. Left to see in the sim: the HUD steerpoint symbols returning at the no-GPS fix while MAN is still up.

No DCS build was available: not checked in the sim. All 31 steps of the three procedures were walked in the built site with Playwright by mouse-clicking the panel controls (the cursor slew driven through the `cockpit:analog` event); each completes with no page errors.
