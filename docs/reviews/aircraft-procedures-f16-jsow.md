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
- The spacing entry page is drawn from the p. 622 description of the bomb spacing entry, titled IMPACT SPACING.
- JIZ shows beside the range caret only while in range.
- ECEA and ROB are shown as on the figure and not explained: the guide names neither.
- The solution cue is the CCRP one, widened here so it can be seen over the heading scale.
- The first single release comes from station 3, leaving the right wing heavy.
- One press of trim levels the jet; the text says the real thing takes several.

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
