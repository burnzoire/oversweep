# F-16C taxi and lineup, after landing and shutdown

## Scope
Issues #436 and #438. Two procedures on the shared states player and existing panels, under Ground:
- `taxi-lineup` (9 steps), `after-landing-shutdown` (20 steps: After Landing, parking, Engine Shutdown).

No panel was drawn or changed.

## What done looks like
- Taxi: the Missile Step button lights AR NWS; the throttle goes just off IDLE and back; turns are braked for; the Before Takeoff checks are a linked guide; lined up, RPM rises to 90% on the engine instruments.
- After landing and shutdown: each After Landing switch moves to its safe position (ECM, speedbrakes with the SPEED BRAKE indicator, seat lever with SEAT NOT ARMED lighting, IFF STBY, MASTER ARM and LASER ARM); then the Engine Shutdown switches, RPM falling after the throttle goes OFF, then MAIN PWR, oxygen and the canopy.
- Moving: the AR NWS light, the SPEED BRAKE indicator, the SEAT NOT ARMED lamp, the RPM needle. Flashing: none.

## Sources
```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 45; 47; 50; 57; 63-65; 67-68; 73-79; 81-87; 141-143; 155-157; 706; 715-717
```

## Assumptions to check in the sim
- Taxi speeds and how far the throttle is advanced to start the roll: the guide gives neither.
- The gauge values while the engine runs down, and how long it takes.
- The initial state of the After Landing scenario (ECM on, IFF NORM, lights at TAXI) is this page's own.
- Which position DCS gives the LANDING TAXI LIGHTS "as required" for a parked jet.

- The guide's Before Takeoff step 14 (p. 715) gives oil 15–65 psi and its Takeoff checklist (p. 716) 25–65 psi; the 90% check here uses 25–65, the figure for that check. Ground idle oil is 15 psi at minimum (p. 50).
- How the throttle is moved to OFF is not in the guide (p. 86 only labels the cutoff release and says OFF stops ignition and fuel); the step says only "to OFF".
- The lights step: the guide says "as required"; it does not list the switch positions, and the Engine Shutdown checklist has no lights step.
- "During the taxi" for the brakes, heading and instruments check is the page's own timing; the guide gives none.

## Gaps
- The HUD SYM knob (Engine Shutdown step 2) is not drawn on any panel, so its step is a confirm without a ring.
- The guide marks the DL switch not implemented; it is in the checklist and moved here.
- No Before Takeoff content is repeated on the Taxi page: it links to the existing one.

## Verification
- `tsc --noEmit`, the production build (Node 24) and `check_procedures` passed.
- `walk_procedures.mjs` (real clicks, built site, Playwright installed outside the repo): both pages walk to the end with no page errors. A first walk failed on a throttle step that held its move behind a ramp; it is now two steps (throttle OFF, then watch the run-down), so `after-landing-shutdown` has 20 steps.
- Nothing here is checked in DCS.

## Independent SME review
Fresh-context review of head 51dc89b2: READY, no blockers. Its non-blocking findings (page citations, the missing Taxi checklist items, the incomplete 90% check, overstated wording, the run-down nozzle) are fixed in the next commit, which therefore needs a fresh review before the `sme-passed` label.

Follow-up (PR after #668): the reviewer's non-blocking findings are applied: the parking-brake check in the 90% step, source attributions, reader-facing wording, the IFF STBY wording and the removed unsupported claims.
