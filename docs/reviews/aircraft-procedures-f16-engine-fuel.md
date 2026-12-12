# F-16C Engine and fuel management (article)

## Scope
Systems → *Engine and fuel management* is a group of procedures (the generic landing page, no article). An earlier revision was a reference article; the owner asked for procedures, so the article was removed (it is in the branch history) and its sourced facts moved into the steps.
- **Fuel quantity check** (`fuel-check`, new, 8 steps): FUEL QTY SEL through TEST, NORM, RSVR, INT WING, EXT WING, EXT CTR and back to NORM, against the guide's full-tank readings (p. 139) and the TEST result with the FWD and AFT FUEL LOW lights (pp. 54, 60). The totalizer at NORM (13,890 lb) is the sum of the guide's figures and is illustrative.
- **Fuel balance** (`fuel-balance`, new, 5 steps): needles apart, ENG FEED to FWD, needles close, back to NORM, then the pre-landing check. The choice of FWD for a fuller forward end follows from p. 67 (FWD runs the forward pump and moves fuel forward to aft, shifting the centre of gravity rearward). The guide gives no size or time for an imbalance, so the readings and how fast the needles close are illustrative; the red mark at a needle base (p. 58 text) is drawn as an assumed red patch on AL covered by a white arc on FR (the broad white sector by the hub in the p. 58 image).
- **Air-to-air refuelling** (`air-refuelling`): moved here from the Enroute group, unchanged. The Enroute group and the planned *Fuel system* entry are removed.
- **Engine relight** is a page under Emergency procedures (see below): what the guide states, not a checklist.
- **Bingo fuel and cruise planning** (`bingo-cruise`, new, 9 steps): LIST, 2 for the BNGO page, typing a 3,500 lb bingo, RTN, then 5 for CRUS RNG, SEQ to HOME and EDR, the HUD FUEL advisory and warning at bingo, and WARN RESET. The DED figures are the guide's examples (pp. 110, 112, 114, 118). CRUS TOS is not covered.
- **Trapped fuel** (`trapped-fuel`, new, 6 steps): TRP FUEL on the HUD; the knob must be at NORM; ease the throttle; AIR REFUEL CLOSE and ENG FEED NORM; TANK INERTING; EXT FUEL TRANS to WING FIRST (the guide's order, p. 92). Which remedy clears the message is not stated; the drawing clears it at the last.
- **Not in the guide:** a flameout or relight checklist.

New cockpit states: DED pages `bngo`, `bngo-t1`–`t4`, `bngo-done`, `crus-rng`, `crus-home`, `crus-edr` (`ded.ts`); HUD indicators `fuel-status` (FUEL, FUEL 018, TRP FUEL in the bullseye field's place) and `fuel-warn` (`hud.ts`, `render.ts`, `types.ts`).
- **Engine relight** page: ENGINE light, EPU, throttle IDLE, JFS START 2 below 20,000 ft, JFS not auto-off in flight, 30 s RUN light; and a list of what the guide lacks.

The engine-and-fuel steps run on the shared states player (`procedure-states.ts`), which now plays back numeric values as gauge and counter readings.

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), read from the PDF: external tanks p. 41; engine instruments and fuel flow p. 50; FUEL QTY SEL panel pp. 54, 58 and the fuel quantity indicator p. 58; right eyebrow and caution lights pp. 46, 60; EPU fuel p. 61 and EPU panel p. 64; ENG & JET START panel p. 63; FUEL panel p. 67; throttle p. 86; HUD fuel and bingo status p. 92; CRUS RNG, HOME and EDR pp. 110–115; BNGO p. 118; aircraft start pp. 134–140; descent checks p. 149; fence check p. 291; checklists pp. 715–719; pre-combat checks p. 737; formulas p. 773.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 41; 46; 50; 54; 58; 60-61; 63-64; 67; 86; 92; 110-115; 118; 134-140; 149; 291; 715-719; 737; 773
```

## Assumptions to check in the sim
- The red imbalance mark: the guide says red shows at a needle's base when the needles diverge too far, but its image shows no red and gives no size, which needle carries it or the threshold. The owner describes the real gauge (and supplied a photo): FR carries a white arc from halfway down its length, about 7.5 minor marks anticlockwise of it and on top of AL; AL carries a red piece a little nearer the hub, a few mm to its left; red shows when AL is above FR or well below it. The broad white sector by the hub in the p. 58 image (AL 4.4 marks below FR) is read as that arc, and its outline is traced from the image: out to 16.5 mm, its anticlockwise edge from 49.8° at 7.7 mm to 46.5° at 16.4 mm (about 7.8 marks), its clockwise edge on FR's right edge. The pointers are now plain shafts; earlier drawings had read the same sector as a paddle on both. AL's red patch is assumed: from under the hub to 15.5 mm, over AL to its right edge and from 2.9 mm (at the hub) to 4.2 mm (outer end) left of its axis, the inner reach set so it stays hidden at the image's 4.4-mark split. The photo shows the red about 1 mm further anticlockwise near the hub; that is not drawn, as it would show red in the guide image. Checked in the built site: red is hidden with AL from level to about 4.6 marks (460 lb) below FR, shows from about 5 marks below and as soon as AL rises above FR; the fuel-balance procedure shows red at its 2,200/3,000 start and none at 2,600/2,600. The real threshold is not stated.
- The BNGO page layout is traced from the p. 118 figure; a value being typed is drawn highlighted and right-aligned.
- Which CRUS page the 5 key shows first with no mode enabled (RNG is drawn); the guide does not say.
- The FUEL, FUEL 018 and TRP FUEL messages sit in the bullseye field's place (p. 92) and the centre warning flashes at the DED's rate, which is assumed, and is held steady under reduced motion; their exact HUD positions come from the p. 118 photograph.
- The FUEL 018 trigger: p. 92 words it as fuel required below 800 lb, but its example shows fuel remaining over home.

## Where the guide differs from itself, or is unclear
- p. 50 gives oil pressure as 15 PSI at idle on the ground and 60 PSI in the air at military power and above; p. 136 gives 15 PSI or greater after start; p. 715 gives 15–65 PSI before takeoff and p. 716 25–65 PSI at 90% RPM. The article gives each at its own point.
- p. 67 says ENG FEED AFT runs the aft pump, moves fuel aft to forward and shifts the centre of gravity forward. The article repeats it as the guide has it and does not say which setting cures a given imbalance, because p. 58 and p. 67 do not.
- The guide names the FUEL MASTER positions only as MASTER (normal); the OFF position is taken from the panel data.

## Not in the guide, so not in the article
Engine failure or flameout actions, relight airspeeds, fuel-leak or feed-failure procedures, bingo values to use, the CRUS TOS page, fuel flow at cruise power.

## Verification
- `npm run check` passed on the final revision (592 tests; `astro check`; `tsc`; production build; site, experience, module and encyclopedia output checks). All four new procedures were walked in the built site with Playwright (panel events sent for every step's move, the typed bingo entered key by key): each completes with no page errors.
- Revision 2940922: `npm run check` passed (592 tests, the new hint lint `scripts/check_procedures.mjs` on 71 procedure pages, `astro check`, `tsc`, build and output checks). `node scripts/walk_procedures.mjs` walked every procedure: the four fuel procedures and the relight page's neighbours complete with no page errors; across the site it stopped at 31 steps that need a cursor slew, head look or knob turn (not driven by the walker) and reported 3 hits, all judged walker limits or wording false positives from their screenshots (before-takeoff probe-heat and unguided-ccrp ccrp-look describe a later change; before-taxi snap-idle needs the throttle dragged through its range). No bug issues were filed.
- Fuel quantity indicator: revised by the `panel-builder` agent (Opus). The white sector by the hub in the p. 58 image is FR's imbalance arc, so the pointers are drawn as plain shafts (no paddle) with the arc traced on that sector; AL carries an assumed red patch. Onion skins: over the guide image (the arc outline sits on the sector) and over the owner's photo of the real gauge, registered on its six visible numerals (rms 0.65 px). Red is hidden from AL level with FR to about 4.6 marks below, and shows when AL is above FR or about 5 or more marks below; in the fuel balance procedure it shows at the start and is gone once the needles are level. The red patch's size and the threshold are assumed.
- The bingo FUEL warning step's hint ring now lands on the centre warning (an index was off by one), and the HUD FUEL warning flashes (held steady under reduced motion). The fuel balance needles animate closing and Continue waits for them.
- Every claim was checked against the extracted guide text after drafting; the sentences that went beyond a page were rewritten.
- The SME review below was of the earlier article revision. The four procedures are new and have had no independent review.
- Aviation SME review of that article (fresh `aviation-sme-reviewer` agent, owner-approved, 2026-12-12) of 1d71c40: READY, no blockers, read against the guide PDF (hash matches). Its findings are changed after that head: the FUEL 018 wording now says the guide's 800 lb limit and its example do not agree (N1); fence-out and pre-combat rows now include TANK INERTING and no longer say they end with NORM (N2); the lights lead-in, unsourced panel and tank placement wording, and the JFS and FUEL MASTER context on the relight page (N3, N4, N7). The reviewed rows need a re-check at the new head. No PR existed, so no `sme-passed` label was added.
- No DCS build was available: nothing here is checked in the sim.
