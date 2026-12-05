# Aircraft Procedures — F-16C GBU-38 JDAM, pre-planned and target of opportunity (issue #477)

## Scope
A guided exercise on the shared panels (ICP, left MFD SMS, MISC panel, HUD, DED, stick, throttle): power and align two GBU-38s, read the control page, drop one pre-planned (PRE) on a steerpoint, then select VIS, slew the HUD target designator box onto a second target, designate it with TMS forward and drop the other. The menu entry's "TOO" is flown as the guide's visual (VIS) mode.

## New cockpit states
- `mfd-sms-jdam.ts`: GBU-38 SMS pages (power off, aligning A10, RDY, control page, PRE and VIS, after each release).
- `hud.ts`: JDAM cues (azimuth steering line, launch zone scale with bracket and caret, bearing and distance, target designator box, boxed X when the target is off the glass).
- `procedure-jdam.ts` also draws the second target: a ZU-23 firing 3 s bursts of tracer toward the jet, watched in a playback before VIS.
- `strike-ground.ts` and `hud-worlds.ts`: country beyond the laid-out area, built in blocks as the jet nears it.
- `procedure-jdam.ts`: the two flown run-ins and the slewed box; `procedure-hts.ts`: the `jdam` scenario, and a `cue` option on HUD slews so something other than the mark cue can be slewed.

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), read from the PDF: Joint Direct Attack Munitions pp. 639–645 (SMS format, control page, HUD symbology, PRE and VIS employment); sensor point of interest pp. 332–333; SMS weapon codes pp. 367–368; HUD master mode p. 551; MISC panel p. 47; HOTAS pp. 83–87.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 47-48; 83-87; 332-333; 367-368; 551; 639-645
```

## Illustrative, not sourced
Terrain and targets, 8,000 ft and 450 kt run-ins, the launch zone's 15 NM scale and 2–4.5 NM bracket, release ranges, the alignment time (the guide says "a few minutes"), and the profile values (taken from the pp. 639–640 figures, which differ from each other on fuzing). The ZU-23, its position and its 3 s bursts are scenario fiction. Each tracer is flown from the gun with square-law drag and gravity (3,180 ft/s at the muzzle, 45° elevation, aimed 10° to one side, burning 6.5 s); these figures are illustrative, not sourced.

## Assumptions to check in the sim
- The SMS page with power off shows PWR OFF and no alignment field; VIS shows the PRE page with the mode word changed.
- The FD option's place on the control page: the p. 640 figure shows AIR, which has none.
- The VIS target designator box first appears at the flight path marker. Until TMS forward there is no steering line or launch zone scale, as in the upper p. 645 figure.
- How the HUD shows the steerpoint's box in PRE, and the lines at the lower right (the bearing and distance line is placed from the p. 641 figure).
- Release follows a held button while in range, with no CCRP-style solution cue: the guide shows and names none for JDAM.
- The profile settings are read, not edited: the guide lists the options but not how each is entered.
- With no bombs left the SMS reads 0GB38 and keeps PWR ON and RDY.
- The JDAM HUD cues are first drawn at MASTER ARM to ARM, not at the A-G selection.
- The boxed X at the foot of the steering line is read from the p. 641 figure as standing in for the box when the target is off the glass; the guide does not label it.
- With the VIS box on the horizon, the point under it is held 120,000 ft ahead, so the range reads about 20 NM until the box comes down.

## Simplifications
- The alignment countdown is not drawn: A10 holds until RDY.
- Release is the button held for one second, with no playback (owner request, 2026-12-05); the step then moves on. The guide says to hold until the bomb has gone (pp. 643, 645) and warns of a hung store.

## Verification
No DCS build was available: in-simulator verification pending. Every step (20) was walked in the built page with Playwright, with control and cursor events sent by script: each step completes, no console errors; screenshots checked at 1400 px wide, and the first step at 390 px for overflow. `tsc --noEmit`, the production build and the four generated-site checks pass. `npm test` has the same 7 failures on this branch as on unchanged `main` on this Windows checkout.

## Aviation SME review
A review of `5e143fc9` blocked on the steering line and launch zone scale being drawn in VIS before designation; fixed. Also taken up: release brought in to about 4 NM (the earlier 6 NM did not fit the profile's impact speed), vertical velocity named as such, the unsourced behaviours said to be the trainer's on the page, GB31 wording, PRE cues before VIS is selected, and the sources block. The fixed head has not been re-reviewed, nor have the owner's later changes (the question removed, the one-second release hold, the ZU-23 target).

## Independent review
A fresh-context agent reviewed commit `2af5296b` against the guide. Fixed: VIS steering and range ignored the slewed box (high); the let-go prompt contradicted the hung-store warning; the VIS box started slightly off the marker; the shed clipped a village house; and the CZ, GND DLY, countdown, boxed X, DED, launch zone and citation wording. A re-review of the fixes found the slant range and time to go not following the slewed box, and two hint boxes off their symbols; fixed. Left: a scenery tree stands inside the shed's footprint, and pressing Previous from a "Turn away" step replays the release with the button still held, from the player logic shared with the other held-release procedures.
