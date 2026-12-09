# Aircraft Procedures — F-16C AGM-154A JSOW, pre-planned delivery (issue #487)

## Scope
A guided exercise on the shared panels (ICP, MFDs, MISC panel, HUD, DED, stick, throttle) with four AGM-154As in pre-planned (PRE) mode and two targets:
1. A missile site at a steerpoint: pairs release, impact spacing typed as 500 ft, release button held short of range so the solution cue falls and releases the pair.
2. A depot found with the targeting pod: back to single, release from inside the launch zone with a short hold, the wing drop, trim, and the hit on the pod.

The visual (VIS) mode is not part of the issue.

## New cockpit states
- `mfd-sms-jsow.ts`: AGM-154A SMS pages, the three release triangles, and the impact spacing entry page.
- `mfd-tgp.ts`: the depot from 25,000 ft (`js-*` pages).
- `hud.ts`: the JDAM cue takes its own launch zone and, for a held release, a falling solution cue.
- `procedure-jsow.ts`: both run-ins, the wing drop and the impact; `procedure-hts.ts`: the `jsow` scenario, and `typeOn` so typed keys can write to an MFD.
- `hud-worlds.ts`: above 15,000 ft the haze thins with height and fields are built further ahead, without trees or houses, so the ground still shows.

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), read from the PDF: AGM-154 description p. 40; impact spacing entry p. 622; JSOW SMS format, HUD symbology and PRE employment pp. 646–648; VIS figures (for the JIZ label) pp. 649–650; sensor of interest and sensor point of interest pp. 331–333; targeting pod pp. 489–499; HOTAS pp. 83–87; SMS weapon codes p. 368; HUD master mode p. 551; MISC panel p. 47.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 40; 47; 83-87; 331-333; 368; 489-499; 551; 622; 646-650
```

## From the owner's DCS experience
The guide does not cover these. Nathan described them on 2026-12-09 and can back them up:
- In range, a short hold of the release button releases.
- Out of range, holding shows the solution cue, and the weapon releases as it comes down the fall line, as in any CCRP release.
- Releasing a heavy store singly leaves the jet out of trim, one wing down.

## Illustrative, not sourced
Both targets, 25,000 ft, the ranges and times, speeds shown (370 kt, Mach 0.89), the in-range bracket (5–32 NM), the 10 s fall of the solution cue (as drawn for CCRP), the glide times, the 500 ft spacing, the amount and rate of roll, and the explosion. The 80 NM upper scale, and the ATK AZ, ECEA and ROB values, are taken from the figures on pp. 646–648.

## Assumptions to check in the sim
- With power off the SMS page shows PWR OFF and no alignment field.
- The lateral pairs triangles, and both stations highlighted for a pair.
- The spacing entry page follows the p. 622 figure, taken to be the same for JSOW.
- The release button cycles single, in trail, side by side: p. 647 lists the options without an order.
- The HUD time changes from time to release to time to impact once the weapons are gone.
- The two bomblet patterns overlap at 500 ft spacing: no pattern size is given.
- After the trim the jet rolls into a 30° turn away and stays in it to the hit, so it does not overfly the depot; the bank, the rate and the times are illustrative, and the pod's range and bearing follow the drawn path.
- JIZ shows beside the range caret only while in range.
- ECEA and ROB are shown as on the figure and not explained: the guide names neither.
- The solution cue is the CCRP one, widened here so it can be seen over the heading scale.
- The first single release comes from station 3, leaving the right wing heavy.
- One press of trim takes out the stick pressure; the text says the real thing takes several.

## Simplifications
- The alignment countdown is not drawn: A10 holds until RDY.
- The weapons' glide is not drawn. The impact playback jumps to the last ten seconds, and the pod shows one blast rather than bomblets.
- The first pair's impact is not shown.

## Verification
No DCS build was available: in-simulator verification pending.

All 22 steps were walked in the built page with Playwright by clicking the controls (the pod slew by cursor input events), including letting go during the held release and a too-short press on the second: no console errors. `tsc --noEmit`, `astro check`, the production build and the four generated-site checks pass. `npm test` has the same 7 failures as unchanged `main` on this Windows checkout.

## Independent review
A fresh-context agent reviewed the earlier single-release version (`2b0da717`). Fixed: the target check left out the sighting point (p. 333 names JSOW), and a stale module header.

A second fresh-context agent reviewed the two-target version (`a7dc7112`). Fixed: the HUD kept steerpoint 4 for the depot; area track is TMS right, not forward (pp. 84, 489–490); the second release moved on before its result showed; JIZ was named before it is drawn; the too-short press message did not mention a hung store; pod ranges disagreed with the HUD; p. 331 was not listed. Left: from 25,000 ft the view builds about 180 ground blocks, against 96 at the start of the JDAM run; rendering was not timed.

## Aviation SME review
2026-12-09, `3d1d8508b792f21b5d94ae44cb156eae00ef3bc1`: READY, no blockers. Pages read: 40, 47, 83-84, 331-333, 368, 489-490, 497-499, 551, 622, 646-650 (pinned PDF). Independent cases: button down 33.4 NM slant and release 31.9 NM against the 32 NM bracket; depot 27.0 NM at start; Mach 0.89 at 900 ft/s. Fixed after the review, with local checks only: hold wording on the second release, the spacing claim, the sighting point check, the trim caution, the p. 87 citation, the pod's time to impact, the let-go prompt, the straight-flight impact note and the assumptions above.
