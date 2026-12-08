# Aircraft Procedures — F-16C autopilot modes (issue #461)

## Scope
One guided exercise, *Autopilot modes* (`autopilot-modes`), under Systems → Flight control system. A level navigation leg on the Syria map: ALT HOLD with HDG SEL, a new heading, STRG SEL and a steerpoint change, roll and pitch ATT HOLD flown through with the paddle switch, switching the autopilot off, and the TRIM/AP DISC trip.

## Cockpit use
- Shared panels only: MISC, HUD, EHSI, ICP, DED, side stick (paddle card), MANUAL TRIM. No new component states were needed.
- `procedure-hts.ts`: the scenario; a step may now turn a knob to a reading (`knob`, EHSI heading set) and a move may trip another control (`trips`, PITCH to A/P OFF).
- `autopilot-motion.ts`: the flight the HUD and EHSI show.

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), read from the PDF: autopilot pp. 129–132 (modes, switch combinations, engagement limits of +3.0/−1.0 G, 20°/s roll and ±30° bank, disengagement conditions, AUTO sequencing); paddle switch p. 85; TRIM/AP DISC p. 72; HUD steering cue and diamond (X when outside the field of view) p. 229; increment/decrement steerpoint cycling p. 103; EHSI pp. 230–231; stick roll inputs with ALT HOLD and roll ATT HOLD p. 233.

## Illustrative, not sourced
Roll rate (10°/s) and pitch rate, how a turn eases out, true airspeed, the speed lost in the climb, terrain height, the two steerpoints' places, the course set (090°) and the heading and altitude values reached. The steerpoint diamond is placed without rotating it for bank, so in turns it sits some degrees from where the HUD would show it.

## Assumptions to check in the sim
- ATT HOLD keeps the bank and pitch the jet has when the mode is selected or the paddle released; no capture limits are modelled.
- Moving PITCH from ALT HOLD to ATT HOLD passes through A/P OFF and re-engages with the current attitude and bank.
- The HDG knob can be turned with HDG SEL engaged; the playback starts once the heading is set, where the jet would start turning as the marker moves.
- No HUD indication of the autopilot is drawn or claimed; the switch positions are the only indication shown.

## Verification
No DCS build was used: in-simulator verification is pending. The HUD limits the steering cue and diamond are pinned at (±6° across, 13° down) are drawn by eye.

An independent fresh-context agent review of ba1feef4 checked the claims against pp. 72, 85, 103, 129–132, 229 and 231 and found no blockers. Resolved: the steering cue and diamond left the HUD in turns (now pinned, with the X, p. 229), the p. 72 and p. 231 citations, and a stray prompt after a paddle playback. Left as is: Previous onto a release step can show the paddle still held, and one click releases it.

Every step (23) was walked in the built page with Playwright by clicking the panel controls, including an early release of the paddle: each completes, no page errors. Checks: `npm test` (7 failures, none in this change's tests), `astro check`, `tsc --noEmit`, `npm run build`, `check_site.mjs`, `check_experiences.mjs`, `check_modules.mjs`, `check_encyclopedia.mjs`.

Aviation SME review of b640bd37 (2026-12-08): READY, no blockers. Its smaller findings are resolved after that head (paddle summary wording, slant range, the p. 233 stick input, the level-off wording, the bank limitation above).
