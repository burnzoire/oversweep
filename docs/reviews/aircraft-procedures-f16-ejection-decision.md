# F-16C ejection decision

## Scope
Issue #460. One procedure, `ejection-decision` (6 steps), under Aircraft → F-16C Viper → Emergency procedures, on the shared states player and existing panels. It replaces the `plan('Ejection decision', …)` placeholder in the Manual menu. No panel was drawn or changed.

## What done looks like
- The reader works the one test the guide gives for the ejection handle (continued flight or a safe landing no longer possible, or in doubt), seeing both outcomes: a failure to fly through, and an ejection.
- Step 3 shows the arming lever up with SEAT NOT ARMED lit; rotating the lever aft and down puts the caution out. Step 5 pulls the CANOPY JETTISON T-handle.
- Moving: the arming lever, the T-handle, the SEAT NOT ARMED lamp. Flashing: none.

## Sources
```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 59; 74; 81-82; 144; 156
```

| Step | Claim | Page |
| --- | --- | --- |
| 1, 2 | The ejection handle is for an emergency where continued flight or a safe landing is no longer possible or is in doubt. Step 1 is the converse (still possible: not that case) | 81 |
| 3 | The lever arms the ejection handle; up = disarmed with SEAT NOT ARMED lit; aft and down = armed, caution out | 59, 81 |
| 3 | The seat is armed as late as possible before takeoff and safed after landing, to prevent an inadvertent ejection on the ground, where other ways out are usually preferable | 144 (step 12), 156 (step 4) |
| 4 | Pulling the handle jettisons the canopy, then a seat rocket motor expels seat and pilot, who descends under a parachute; in the simulator the handle is not implemented and LCtrl+E starts the sequence | 81 |
| 5 | The CANOPY JETTISON T-handle is the alternate means of separating the canopy, for when the ejection handle was pulled and the canopy did not separate | 74 |
| 6 | The EMERGENCY MANUAL CHUTE lever starts seat separation and parachute deployment by hand if the sequence does not start automatically or malfunctions; not implemented | 82 |

## Assumptions and limits
- The scenario, and the lever starting in the up position so the caution can be seen to go out, are this page's own and are labelled illustrative.
- The guide gives no altitude, speed or time limits, no list of failures that call for ejection, and no scripted scenario. The issue's "recoverable versus loss-of-aircraft" contrast is therefore built only from the p. 81 criterion; no failure-specific criteria are claimed.
- Step 1's "work the failure with its own procedure" is the converse of the p. 81 criterion, with links to the existing engine failure and engine fire pages; the guide does not say it.
- Step 3's "if it is up, rotate it aft and down" is how p. 81 says the seat is armed; the guide does not say whether to do it in an emergency or how long it takes.
- The T-handle step is conditional ("only if…") but the panel always lets the reader pull it.

## Gaps
- The ejection handle and the EMERGENCY MANUAL CHUTE lever are not drawn on any panel (the handle is not implemented in the simulator, and the guide shows the chute lever only on p. 82). Their steps have no ring. Drawing them is panel-builder work and is left for a follow-up if wanted.
- The issue asks for a DCS-verified starting state and build number. Nothing here is checked in DCS, and `simVersion` says so.

## Verification
- `npx tsc --noEmit`, `npm run build` (Node 24), `node scripts/check_procedures.mjs` (passed, no findings for this page) and `node scripts/walk_procedures.mjs <dir> ejection-decision` (6 steps, real clicks on the built site, Playwright installed outside the repo, no page errors) all passed.
- Full-page desktop (1280) and mobile (390) screenshots were looked at; step 3 shows SEAT NOT ARMED lit and the lever up.
- Nothing here is checked in DCS.

## Independent SME review
Not run: awaiting the owner's go-ahead. No `sme-passed` label.
