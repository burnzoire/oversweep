# Aircraft Procedures — F-16C GBU-38 JDAM, pre-planned and target of opportunity (issue #477)

## Scope
A guided exercise on the shared panels (ICP, left MFD SMS, MISC panel, HUD, DED, stick, throttle): power and align two GBU-38s, read the control page, drop one pre-planned (PRE) on a steerpoint, then select VIS, slew the HUD target designator box onto a second target, designate it with TMS forward and drop the other. The menu entry's "TOO" is flown as the guide's visual (VIS) mode.

## New cockpit states
- `mfd-sms-jdam.ts`: GBU-38 SMS pages (power off, aligning A10, RDY, control page, PRE and VIS, after each release).
- `hud.ts`: JDAM cues (azimuth steering line, launch zone scale with bracket and caret, bearing and distance, target designator box, boxed X when the target is off the glass).
- `strike-ground.ts`: a long shed beside the dirt road, the second target.
- `procedure-jdam.ts`: the two flown run-ins and the slewed box; `procedure-hts.ts`: the `jdam` scenario, and a `cue` option on HUD slews so something other than the mark cue can be slewed.

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), read from the PDF: Joint Direct Attack Munitions pp. 639–645 (SMS format, control page, HUD symbology, PRE and VIS employment); sensor point of interest pp. 332–333; SMS weapon codes pp. 367–368; HUD master mode p. 551; MISC panel p. 47.

## Illustrative, not sourced
Terrain and targets, 8,000 ft and 450 kt run-ins, the launch zone's 15 NM scale and 2–7 NM bracket, release ranges, the alignment time (the guide says "a few minutes"), the release download's length, and the profile values (taken from the pp. 639–640 figures, which differ from each other on fuzing). The shed is drawn larger than life, as a pale block through the glass.

## Assumptions to check in the sim
- The SMS page with power off shows PWR OFF and no alignment field; VIS shows the PRE page with the mode word changed.
- The FD option's place on the control page: the p. 640 figure shows AIR, which has none.
- The VIS target designator box first appears at the flight path marker.
- How the HUD shows the steerpoint's box in PRE, and the lines at the lower right (the bearing and distance line is placed from the p. 641 figure).
- Release follows a held button while in range, with no CCRP-style solution cue: the guide shows and names none for JDAM.
- The profile settings are read, not edited: the guide lists the options but not how each is entered.

## Verification
No DCS build was available: in-simulator verification pending. Every step (20) was walked in the built page with Playwright, with control and cursor events sent by script: each step completes, no console errors; screenshots checked at 1400 px wide, and the first step at 390 px for overflow. `tsc --noEmit` and the production build pass. `npm test` has the same 7 failures on this branch as on unchanged `main` on this Windows checkout.
