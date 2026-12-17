# F-16C Electrical, hydraulic and EPU

## Scope
Issues #508, #454, #455 and #457. Four guided procedures on the shared states player and existing panels:
- Systems → *Electrical, hydraulic and EPU*: `electrical-hydraulic-indications` (7 steps).
- Emergency procedures: `electrical-failure` (6 steps), `hydraulic-failure` (6 steps), `epu-activation` (7 steps).

The EPU ground check is already part of Before Takeoff and is linked, not repeated.

## What done looks like
The reader works each page like the engine procedures: one action or reading per step, with the panel it names beside it and a ring on what it names.
- Normal: both HYD PRESS gauges near 3,000 psi, ELEC and EPU lights out, EPU switch at NORM under its guard.
- Warning: MASTER CAUTION and ELEC SYS, MAIN GEN, STBY GEN, HYD/OIL PRESS, HOOK, the gear handle light, EPU run, HYDRAZN and AIR.
- Moving: system B running down to zero, EPU fuel falling, RPM rising past 90%, the ALT GEAR handle, gear handle, hook switch and EPU guard and switch.
- Flashing: none of the lights used here flashes in these scenarios.

## Sources
The DCS guide gives the panels and indications but no electrical, hydraulic or EPU failure checklist.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 26; 46; 56-57; 59-61; 63-65; 67; 136; 140
source: https://www.f-16.net/downloads/F-16-AIB-Reports/88-0453.pdf
sha256: fb35d451b614a2beb95b7f0db4a7c12da38893e47062470f1e856da680f6c2c1
source: https://www.airandspaceforces.com/app/uploads/2020/11/F-16-Mishap-AIB-30-June-2020-Shaw-AFB-ACC.pdf
sha256: 1e374357cd5e8b9e7ec9a5e6a2108313c73f2339840fd63bbb05efa49f172c27
```

- 88-0453 (scanned; printed pp. 1–4 and 7): A-system failure, then all electrical power lost; the EPU was not running and switching it ON got no response; both systems read zero; ejection.
- 94-0043 (printed p. 24): systems A and B both power the primary flight controls and leading-edge flaps; B also powers the landing gear, nosewheel steering, wheel brakes and further services.

## Assumptions to check in the sim
- Every gauge reading between the sourced limits, and the rates at which they move.
- That the gear handle light stays on with the handle down and system B failed, and that ALT GEAR then gives three greens.
- That AIR is lit with the engine running and HYDRAZN goes out above 90% RPM with the switch at ON (p. 140 is a ground test).
- That ELEC SYS stays off after the reset while MAIN GEN stays lit.
- Which displays lose power with the main generator is not drawn: the guide does not list the bus loads.

## Gaps
- No Block 50 checklist. The single electrical reset, gear handle before ALT GEAR and the use of the hook are each page's own scenario and say so in its sources.

## Verification
- `astro check`, `tsc --noEmit`, the production build, `check_procedures`, `check_site`, `check_experiences`, `check_modules` and `check_encyclopedia` passed. `npm test`: 583 of 590 pass; the 7 failures are in airfields, purchase, reference data, SME gate paths and featured week, none of which this change touches.
- All four walked with real clicks in the built site at 1280 and 390 px: each completes with no page errors or sideways scroll.
- Fresh-context visual review: fixed the MAIN PWR switch drawn at OFF in flight, the unpowered speed brake indicator, the hydraulic gauges' missing 3 (normal readings are shown as 3,100 so the needle clears it), and the gear light wording. Left as is: small gauges on some steps (shared layout).
- ALT GEAR handle added to the cockpit locator; its position there is approximate.
- Aviation SME review of c5afacd (2026-12-17): blocked on two findings, an unsupported ejection instruction (B1) and the AIR light shown dark with the engine running (B2). Both fixed, with N1–N4, N6 and N8. N5 is listed above; N7 (no MASTER CAUTION on the EPU page) is left. The fixed head needs a fresh review. Nothing here is checked in DCS.
