# F-16C taxi and lineup, after landing and shutdown

## Scope
Issues #436 and #438. Two procedures on the shared states player and existing panels, under Ground:
- `taxi-lineup` (8 steps), `after-landing-shutdown` (20 steps: After Landing, parking, Engine Shutdown).

No panel was drawn or changed.

## What done looks like
- Taxi: the Missile Step button lights AR NWS; the throttle goes just off IDLE and back; turns are braked for; the Before Takeoff checks are a linked guide; lined up, RPM rises to 90% on the engine instruments.
- After landing and shutdown: each After Landing switch moves to its safe position (ECM, speedbrakes with the SPEED BRAKE indicator, seat lever with SEAT NOT ARMED lighting, IFF STBY, MASTER ARM and LASER ARM); then the Engine Shutdown switches, RPM falling after the throttle goes OFF, then MAIN PWR, oxygen and the canopy.
- Moving: the AR NWS light, the SPEED BRAKE indicator, the SEAT NOT ARMED lamp, the RPM needle. Flashing: none.

## Sources
```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 45; 47; 53-54; 56-57; 62; 67; 75; 77-78; 81; 83; 86-87; 141; 143; 155-157; 716
```

## Assumptions to check in the sim
- Taxi speeds and how far the throttle is advanced to start the roll: the guide gives neither.
- The gauge values while the engine runs down, and how long it takes.
- The initial state of the After Landing scenario (ECM on, IFF NORM, lights at TAXI) is this page's own.
- Which position DCS gives the LANDING TAXI LIGHTS "as required" for a parked jet.

## Gaps
- The HUD SYM knob (Engine Shutdown step 2) is not drawn on any panel, so its step is a confirm without a ring.
- The guide marks the DL switch not implemented; it is in the checklist and moved here.
- No Before Takeoff content is repeated on the Taxi page: it links to the existing one.

## Verification
- `tsc --noEmit`, the production build (Node 24) and `check_procedures` passed.
- `walk_procedures.mjs` (real clicks, built site, Playwright installed outside the repo): both pages walk to the end with no page errors. A first walk failed on a throttle step that held its move behind a ramp; it is now two steps (throttle OFF, then watch the run-down), so `after-landing-shutdown` has 20 steps.
- Nothing here is checked in DCS.
