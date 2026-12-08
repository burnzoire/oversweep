# Aircraft Procedures — F-16C AGM-154A JSOW, pre-planned delivery (issue #487)

## Scope
A guided exercise on the shared panels (ICP, left MFD SMS, MISC panel, HUD, DED, stick): power and align two AGM-154As, read the weapon page, confirm the sensor point of interest, fly the steering line into the launch zone and release one in pre-planned (PRE) mode. The visual (VIS) mode is not part of the issue.

## New cockpit states
- `mfd-sms-jsow.ts`: AGM-154A SMS pages (power off, aligning A10, RDY, master arm, after the release).
- `hud.ts`: the JDAM cue takes its own launch zone, with a label beside the range caret while in range.
- `procedure-jdam.ts`: the `jsowPre` run-in; `procedure-hts.ts`: the `jsow` scenario.
- `hud-worlds.ts`: above 15,000 ft the haze thins with height and fields are built further ahead, without trees or houses, so the ground still shows.

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), read from the PDF: AGM-154 description p. 40; JSOW SMS format, HUD symbology and PRE employment pp. 646–648; VIS figures (for the JIZ label) pp. 649–650; sensor point of interest pp. 332–333; SMS weapon codes p. 368; HUD master mode p. 551; MISC panel p. 47.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 40; 47; 332-333; 368; 551; 646-650
```

## Illustrative, not sourced
The target site, 25,000 ft, 40 NM start, speeds shown (370 kt, Mach 0.89), the in-range bracket (5–32 NM) and release at about 30 NM, and the alignment time (the guide says "a few minutes"). The 80 NM upper scale, and the ATK AZ, ECEA and ROB values, are taken from the figures on pp. 646–648.

## Assumptions to check in the sim
- With power off the SMS page shows PWR OFF and no alignment field.
- JIZ shows beside the range caret only while in range. The text calls the bracket "labeled JIZ"; the figures show the word at the caret's height.
- ECEA and ROB are shown as on the figure and not explained: the guide names neither.
- The HUD cues are first drawn at MASTER ARM to ARM, and no WCMD-style release cue is shown, as the guide names none for JSOW.
- With one weapon released the page reads 1A154A and keeps PWR ON and RDY.

## Simplifications
- The alignment countdown is not drawn: A10 holds until RDY.
- Release is the button held for one second, with no playback, as for the JDAM.
- The weapon's glide and the target area are not shown after release.

## Verification
No DCS build was available: in-simulator verification pending.

All 10 steps were walked in the built page with Playwright by clicking the controls, including a short press on the release: no console errors. `tsc --noEmit`, `astro check`, the production build and the four generated-site checks pass. `npm test` has the same 7 failures as unchanged `main` on this Windows checkout.

## Independent review
A fresh-context agent reviewed `2b0da717` against the guide. Fixed: the target check left out the sighting point (p. 333 names JSOW), and a stale module header. Left: from 25,000 ft the JSOW view builds about 180 ground blocks, against 96 at the start of the JDAM run; rendering was not timed.

## Open: release cue
The procedure releases on a held button while in range, with no solution cue. The PRE summary (p. 647) says the weapon releases "at the computed point" but the guide shows no cue for JSOW. A community guide suggests a falling solution cue as in CCRP; not checked in the sim.
