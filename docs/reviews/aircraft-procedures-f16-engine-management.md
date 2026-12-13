# F-16C Engine management and engine emergencies

## Scope
Issues #507, #451, #452 and #453. Five guided procedures on the shared states player:
- Systems → *Engine management*: **Engine instruments and warnings** (`engine-instruments`, 9 steps), **SEC check** (`sec-check`, 7 steps) and **Engine relight** (`engine-relight`, 10 steps).
- Emergency procedures: **Engine failure and flameout** (`engine-failure`, 7 steps), **Engine relight** (the same page) and **Engine fire** (`engine-fire`, 7 steps).

The relight procedure replaces the Engine relight text page; its old address redirects. EPU (#457), fuel malfunction (#458), ejection (#460) and electrical and hydraulic failures (#508) are not covered.

## Sources
The DCS guide gives the panels, limits and indications. It has no flameout, airstart or engine fire checklist, so the order of actions in the three emergency procedures comes from published US Air Force accident reports, which record what pilots did and what boards found. They are not checklists.

- Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), read from the PDF: warning lights p. 46; engine instruments p. 50; EMER STORES JETTISON p. 56; caution lights pp. 59–60; HYD PRESS and EPU fuel p. 61; ENG & JET START p. 63; EPU and ELEC p. 64; TEST panel pp. 72–73; throttle p. 86; engine start and after start pp. 136–137; SEC check p. 138; before takeoff pp. 144, 715; takeoff checks p. 716.
- [F-16C 89-2089, 16 December 1991](https://www.nrc.gov/docs/ML0305/ML030580802.pdf), p. 3: zoom, stores jettison, throttle off, airspeed as required, JFS START 2, throttle idle; RPM stagnated at about 38%; fire and ejection followed.
- [F-16CG 89-2131, 8 January 1998](https://www.nrc.gov/docs/ML0302/ML030280090.pdf), p. 3: FTIT through 1,100 °C with RPM rolling back, tanks jettisoned, throttle off then on, a second attempt, the engine seized, a climb to about 5,800 ft AGL at 220 kt.
- [F-16C 87-0306, 5 April 2017](https://www.airandspaceforces.com/PDF/AircraftAccidentReports/Documents/2017/040517_F16_Andrews.pdf), pp. 4–5 (Block 30, F110-GE-100C): runaway then loss of thrust, tanks jettisoned and a turn toward base, then the fire seen by the wingman, FTIT 1,290, throttle cutoff put the fire out, EPU hydraulics, ejection at 1,950 ft MSL after steering from a populated area.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 46; 50; 56; 59-61; 63-64; 72-73; 86; 136-138; 144; 715-716
source: https://www.nrc.gov/docs/ML0305/ML030580802.pdf
sha256: 3338d743a8568c73d43345cafa67f2562fa5c9115cebb9cc4c339224f63f0842
source: https://www.nrc.gov/docs/ML0302/ML030280090.pdf
sha256: 9c709ae3f1f67abd0342fa0dc08b6d5e9d66303cc921fbbe6bd727b5232fb68a
source: https://www.airandspaceforces.com/PDF/AircraftAccidentReports/Documents/2017/040517_F16_Andrews.pdf
sha256: 54fbd0c2d408b197909b0eb6e6ebf48d8a6d6e3c2e2801d287bcc41f15f993af
```

## Assumptions to check in the sim
- Every reading between the sourced limits is illustrative, including the 67% settled RPM in SEC, the windmilling 25% after a flameout and the rates at which gauges move.
- The generator, EPU run and HYDRAZN lights after a flameout are inferred: p. 64 says what they show and that the EPU runs at NORM on loss of the generators, p. 136 ties the generators to engine speed. The guide does not list the flameout indications together.
- The fire scenario lights ENG FIRE because DCS has that warning (p. 46). The 2017 pilot had no such cockpit sign, and the page sources say so.

## Gaps
- The 1991 jet had an F100-PW-220 and the 2017 jet an F110-GE-100C; the pages are for the F110-GE-129. A real F110 airstart throttle setting is unverified: IDLE follows the DCS guide, p. 86.
- The second relight attempt after a hung start is this page's scenario: the 1991 pilot ejected at that point and the 1998 retry followed an over-temperature.
- No Block 50 checklist: the emergency sequences come from other blocks, engines or engine controls, as each page's sources say.
- No relight airspeed or altitude window, and no throttle position or timing for the fire shutdown.
- #451 asks for a link to the applicable recovery scenario: the site has no flameout landing procedure yet.
- The failure and fire decision steps have no drawn flight instruments; altitude and airspeed are in the text.

## Verification
- `astro check` (0 errors), `tsc --noEmit`, the production build (884 pages), `check_procedures`, `check_site`, `check_experiences`, `check_modules` and `check_encyclopedia` passed. `npm test`: 573 of 580 pass; the 7 failures are the same with this change removed (on this Windows machine).
- A fresh-context code review found the jettison hold unimplemented on the states player, the fire page missing its link to Engine failure, SEC check nozzle and RPM readings that contradicted the text, a partly lit lamp test and wording its sources did not support. All are fixed and were re-checked by the same reviewer; a tap on the jettison button now shows the early-release message. This is not an aviation SME review.
- Aviation SME review (fresh `aviation-sme-reviewer` agent, owner-approved, 2026-12-13) of f693bde: BLOCKED on one finding (B1), the fire page reordering the 2017 accident and adding a climb. The page now follows the report's order. Also fixed: relight over-temperature cue and the second attempt's basis (N1, N2), the EPU after relight and the EPU ON wording (N3, N4), toe brakes in the SEC check (N5), evidence mapping and engine types (N6, N7), the fire cutoff wording (N8), the 85% snap now enforced (N9) and the instruments page description. The fixed head needs a fresh review.
- Second SME review (fresh agent, owner-approved, 2026-12-13) of 2e3e2c3: READY, no blockers; merged as 40622cb. It could not read the two NRC reports (the site refused its download), so claims resting on them were not re-verified. Fixed in a follow-up: the relight summary marks the retry as the page's own scenario, IDLE is attributed to the DCS guide, the zoom step cites the 2017 report only for the turn and drops its built-up ground note, the unsupported further RPM fall on the fire page is gone, and the EPU fuel playback says it is sped up. SEC on the relight page is still not covered.
- All five procedures were walked with real clicks in the built site at 1280×900 and 390×844: each completes with no page errors or horizontal overflow.
- Nothing here is checked in DCS.
