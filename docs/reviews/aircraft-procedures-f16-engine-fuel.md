# F-16C Engine and fuel management (article)

## Scope
- **Article** *Engine and fuel management* (Systems): throttle and start in brief; PRI and SEC engine control; engine instruments and normal values; engine and fuel warning lights; EPU on engine failure; the fuel tanks, FUEL panel, FUEL QTY SEL panel and fuel quantity indicator; balance; HUD fuel messages and trapped fuel; the BNGO and CRUS RNG, HOME and EDR DED pages; fuel checks through a sortie; what the guide says about restarting in flight; the DCS notes.
- **Merged in:** the *Air-to-air refuelling* procedure (`air-refuelling`), which was the only entry under the Enroute group. It now sits under this article and the Enroute group is removed. The planned *Fuel system* entry is folded into the article.
- **Engine relight** is a page under Emergency procedures (the planned entries under Systems and Emergency are now one, written). It gives only what the guide states (ENGINE light, EPU, throttle IDLE, JFS START 2 below 20,000 ft, JFS not auto-off in flight, 30 s RUN light) and lists what the guide lacks. It is not a checklist. The article links to it. The procedure's route, steps and model are unchanged.
- **Not built:** a guided fuel-check or engine-instrument procedure (no BNGO or CRUS DED pages exist in the cockpit data yet), the CRUS TOS page, and any flameout or relight checklist (the guide has none; the Engine relight page says so).

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), read from the PDF: external tanks p. 41; engine instruments and fuel flow p. 50; FUEL QTY SEL panel pp. 54, 58 and the fuel quantity indicator p. 58; right eyebrow and caution lights pp. 46, 60; EPU fuel p. 61 and EPU panel p. 64; ENG & JET START panel p. 63; FUEL panel p. 67; throttle p. 86; HUD fuel and bingo status p. 92; CRUS RNG, HOME and EDR pp. 110–115; BNGO p. 118; aircraft start pp. 134–140; descent checks p. 149; fence check p. 291; checklists pp. 715–719; pre-combat checks p. 737; formulas p. 773.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 41; 46; 50; 54; 58; 60-61; 63-64; 67; 86; 92; 110-115; 118; 134-140; 149; 291; 715-719; 737; 773
```

## Where the guide differs from itself, or is unclear
- p. 50 gives oil pressure as 15 PSI at idle on the ground and 60 PSI in the air at military power and above; p. 136 gives 15 PSI or greater after start; p. 715 gives 15–65 PSI before takeoff and p. 716 25–65 PSI at 90% RPM. The article gives each at its own point.
- p. 67 says ENG FEED AFT runs the aft pump, moves fuel aft to forward and shifts the centre of gravity forward. The article repeats it as the guide has it and does not say which setting cures a given imbalance, because p. 58 and p. 67 do not.
- The guide names the FUEL MASTER positions only as MASTER (normal); the OFF position is taken from the panel data.

## Not in the guide, so not in the article
Engine failure or flameout actions, relight airspeeds, fuel-leak or feed-failure procedures, bingo values to use, the CRUS TOS page, fuel flow at cruise power.

## Verification
- `npm run check` passed on the final revision (592 tests; `astro check`; `tsc`; production build; site, experience, module and encyclopedia output checks). The article was loaded in the built site at 1280 and 390 px wide with no horizontal overflow and no console errors, and the air refuelling procedure's breadcrumb runs through the new article.
- Every claim was checked against the extracted guide text after drafting; the sentences that went beyond a page were rewritten.
- Aviation SME review (fresh `aviation-sme-reviewer` agent, owner-approved, 2026-12-12) of 1d71c40: READY, no blockers, read against the guide PDF (hash matches). Its findings are changed after that head: the FUEL 018 wording now says the guide's 800 lb limit and its example do not agree (N1); fence-out and pre-combat rows now include TANK INERTING and no longer say they end with NORM (N2); the lights lead-in, unsourced panel and tank placement wording, and the JFS and FUEL MASTER context on the relight page (N3, N4, N7). The reviewed rows need a re-check at the new head. No PR existed, so no `sme-passed` label was added.
- No DCS build was available: nothing here is checked in the sim.
