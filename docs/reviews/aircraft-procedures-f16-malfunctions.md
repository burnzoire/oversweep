# F-16C FLCS, fuel system and landing gear malfunctions

## Scope
Issues #456, #458 and #459. Three emergency procedures on the shared states player and existing panels:
- `flcs-failure` (6 steps), `fuel-system-malfunction` (7 steps), `landing-gear-malfunction` (7 steps), all under Emergency procedures.

No panel was drawn or changed.

## What done looks like
The reader works each page like the engine and electrical procedures: one action or reading per step, the panel it names beside it and a ring on what it names.
- FLCS: MASTER CAUTION, FLCS warning, FLCS FAULT caution and the pilot fault list; F-ACK, the FLCS RESET switch and the DIGITAL BACKUP switch, then DBU ON.
- Fuel: MASTER CAUTION and AFT FUEL LOW, the AL and FR needles apart, the FUEL QTY SEL knob at RSVR and back, the ENG FEED knob at FWD and back, AFT FUEL LOW going out.
- Gear: the gear handle light, two green and one dark WHEELS light, TO/LDG CONFIG and the horn silencer, the handle up and down once more, the ALT GEAR handle and three green.
- Moving: the fuel needles closing, the gear lights, the handle, knobs and switches. Flashing: none drawn; the HUD's flashing WARN under digital backup is in the step text only.

## Sources
The DCS guide gives the panels, lights and the function of each control. It gives no failure checklist for any of the three.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 26; 46; 54; 56-60; 67; 71; 92; 118; 153
```

## Assumptions to check in the sim
- A single nose gear failing to lock is not a DCS failure the guide describes; its WHEELS and handle light behaviour is drawn from the light descriptions on p. 56.
- That one more handle cycle is worth trying before ALT GEAR (the page's own scenario).
- That the FLCS reset leaves the warning lit while the fault persists, and what the pilot fault list shows in flight: the only list example is a failed BIT, used as the example.
- The AL and FR readings, and the rate the needles close.
- The HUD flashing WARN under digital backup is not drawn.

## Gaps
- No Block 50 checklist for any of the three. Each page's sources say what is its own scenario.
- The fuel page covers a feed imbalance with AFT FUEL LOW. Fuel leaks and failed transfer are not modelled by the guide and are not covered; trapped fuel and the normal balance have their own pages.

## Verification
- `astro check`, `tsc --noEmit`, the production build, `check_procedures` and `check_site` passed. `check_experiences` reports the ILS approach wrapper page missing, as on unmodified main. `npm test`: 583 of 590 pass; the same 7 fail with this change stashed.
- All three walked with `scripts/walk_procedures.mjs` (real clicks, built site): every step completes with no page errors.
- Nothing here is checked in DCS.
- Fresh-context visual review: fixed the fuel totalizer disagreeing with the needles (now their sum) and the TO/LDG CONFIG descent condition. Left open: the HUD's flashing WARN under digital backup is not drawn (HUD panel work); the in-transit gear state is not drawn; the ALT GEAR handle's pulled position is not visibly different; the FUEL QTY SEL and ENG FEED knobs showed one step behind in the walker's screenshots, as in the existing fuel pages (a synthetic-click effect, not checked with a real click here); the fault list still shows the BIT FAIL example after F-ACK.
