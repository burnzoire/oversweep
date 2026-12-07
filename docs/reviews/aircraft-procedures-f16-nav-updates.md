# Aircraft Procedures — F-16C navigation updates (issue #445)

## Scope
Three guided exercises in a new Navigation group, *Navigation updates (INS drift)*, with an article page:

- **Position fix: HUD** (`fix-hud`): the steerpoint diamond sits off its landmark; open the FIX page, make the HUD the SOI (DMS forward), slew the diamond onto Abu al-Duhur's runway midpoint, accept the 0.67 NM delta with ENTR, return to CNI.
- **Position fix: FCR** (`fix-fcr`): the GM crosshairs start on the drifted steerpoint; FIX page, SEQ to FCR, DMS aft, slew onto the runways, TMS forward (FTT), ENTR; the HUD diamond is then on the runway.
- **Altitude calibration: overfly (RALT)** (`acal-ralt`): 9 / A-CAL shows AUTO ACAL with nothing to blend (GPS NO TRK, DTS ACQ); SEQ to MAN (RALT, ALT update); fly over steerpoint 4, freeze the 115 ft delta with TMS forward, ENTR, RTN.

All three use the markpoint procedures' scene (jet 4 NM east of the southern runway's midpoint, 3,000 ft AGL, heading 267°), with steerpoint 4 a checkpoint on the runway midpoint, elevation 820 ft.

## New cockpit states
- `ded.ts`: CNI with steerpoint 4; FIX page (HUD and FCR options, delta 0.00 / 0.67 NM / accepted); AUTO ACAL; MAN ACAL (nothing frozen, frozen 115 ft / 0.02 NM, accepted). Laid out on the pp. 186, 192 and 198 figures.
- `mfd-hsd.ts`: `FIX_DRIFT` (HUD fix, [-0.65, -0.15] NM: left of both runways) and `FCR_DRIFT` (radar fix, [-0.45, 0.5] NM), both 0.67 NM.
- `mfd-fcr-gm.ts`: an optional INS steerpoint position per GM state (steering line and the cursor's bearing/range); `gm-fix-*` states with the crosshairs starting on the drifted steerpoint; `GM_FIX_SLEW`.
- `hud.ts`: an empty `fix-on` cue page (the HUD fix slews the diamond itself, not a cue). `hud-ground.ts` exports the HUD frame.
- `procedure-hts.ts`: the three scenarios; a slew may carry `then` pages applied once it reaches its target (the FIX page's delta appears when the diamond is on the landmark).
- Glossary: *Position fix* and *ACAL*.

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), read from the PDF: in-flight alignment without GPS p. 178; INS drift and navigation solutions p. 180; system altitude and AUTO ACAL pp. 183–187; navigation update via position fix and via altitude calibration pp. 190–191; FIX DED page pp. 192–193; position fix with HUD, FCR, TGP, OFLY pp. 194–197; MAN ACAL DED page pp. 198–199; altitude calibration with RALT, FCR, HUD, TGP pp. 200–203; HUD radar altitude p. 92; HUD steerpoint data p. 229; GM p. 437; FTT pp. 443–444. No community guide is cited or followed.

## Illustrative, not sourced
The drift (0.67 NM; 115 ft of INS altitude), the 0.02 NM position delta of the overflight, steerpoint 4's place on the runway midpoint, the radar picture (the markpoint procedures' generated map).

## Assumptions to check in the sim
- DELTA reads 0.00 NM on the FIX page before a sensor has measured anything, and 0.00 again after ENTR; the MAN ACAL deltas likewise. The guide shows neither.
- With HUD, the FIX page's DELTA updates as the diamond is slewed (drawn once it reaches the landmark); with FCR, it shows once the point is held in FTT.
- The FIX page opens on HUD and one SEQ press gives FCR (the guide lists HUD, FCR, TGP, OFLY in that order).
- SYS ACCUR stays MED after the fix (HIGH needs GPS, p. 193).
- From AUTO ACAL one SEQ press gives MAN ACAL with RALT and the ALT update type, the asterisks on the sensor option, as the p. 198 figure shows.
- While the HUD diamond is slewed, its range and steering follow the ground under it (pp. 188–189: a navigation cursor slew changes steering before any INS update).
- In the ACAL scene the diamond is drawn about 0.27° high until ENTR, from the 115 ft altitude error (p. 183).
- After ENTR on a radar fix the radar stays in FTT until TMS aft, and the cursor slews are zeroed (CZ goes out), so the corrected diamond stays on the landmark (pp. 190, 437: the diamond follows navigation cursor slews).
- In FTT before ENTR the format's coordinates are where the INS puts the held point, so they carry the 0.67 NM error; after ENTR they are the true runway midpoint.
- The terrain system stays in ACQ over this ground (p. 187 does not say when it acquires).
- The HUD altitude in the ACAL scene is barometric; the INS altitude (3,705 ft before, 3,820 ft after) is not shown on any page the procedure opens.

## Verification
Aviation SME review of ed92fdca (2026-12-08) blocked on one finding: the HUD fix's drifted diamond sat on the northern runway, not on open ground beyond it. `FIX_DRIFT` was moved left of both runways and the sentence rewritten. Its smaller findings (steering during the slew, the ACAL diamond, four article and step wordings) are also resolved.

No DCS build was available: in-simulator verification pending. Checks: `npm test` (the new `tests/nav-updates.test.mjs` passes; 7 tests fail identically on clean main under local Node 24), `astro check`, `tsc --noEmit`, `npm run build`, `check_site.mjs`, `check_encyclopedia.mjs`, `check_docs.py`. An independent fresh-context agent review of ffc41df2 found no blockers; its findings were resolved: a "guide" mention and an unmarked assumption (barometric HUD altitude) in the copy, the AUTO ACAL step's DTS reasoning (GPS is the selected source; DTS only blends with BOTH or DTS, p. 186), CZ left showing after an accepted fix, the CZ wording (now as markpoint-fcr, p. 341), the pre-fix FTT coordinates (now offset by the INS error), and the FIX and MAN ACAL columns (re-read against the pp. 192 and 198 figures). The fix-fcr summary's "at night or above cloud" was replaced with the guide's line-of-sight condition (p. 190). Every step of the three procedures (20) was walked in the built page with Playwright by clicking the panel controls (the cursor slews driven through the on-screen joystick's `cockpit:analog` event): each completes, no page errors.
