# Aircraft Procedures — F-16C cluster munitions: CBU-87 CCIP and CBU-105 pre-planned (issues #485, #486)

## Scope
Two guided exercises on the shared panels, under Weapons and tactics → Air-to-ground weapons → Cluster munitions:

- CBU-87 CCIP: A-G, the SMS page with height of function, spin rate and fuze option, master arm, the CCIP symbols, the pipper onto a truck column, release and the pull away.
- CBU-105: power and alignment, the SMS format, control page (burst altitude, spin, winds), ripple setting, master arm, SPI, steering line and launch zone, a one-second release hold.

Issue #486 is titled "CBU-105 CCRP". The guide gives the wind-corrected dispensers PRE and VIS modes and no CCRP sub-mode, so the procedure is flown, and named, as pre-planned (PRE). VIS is mentioned and linked to the JDAM procedure, not flown.

## Shared pieces
- `mfd-sms-wcmd.ts`: CBU-105 SMS pages. `mfd-sms-bomb.ts`: CBU-87 (`CB87B`) pages with the dispenser settings.
- `hud.ts`: the WCMD release cue on the JDAM cues. The CBU-105 flies the JDAM's pre-planned run-in; the CBU-87 flies the unguided CCIP dive.

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), read from the PDF: CBU-97 p. 38; sensor point of interest pp. 332–333; SMS weapon codes p. 368; cluster bombs pp. 617–618; bomb SMS page and fuze options pp. 618–622; CCIP pp. 623–628; WCMD pp. 651–656; MISC panel p. 47; HOTAS pp. 83–87.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 38; 47; 83-87; 91; 99; 332-333; 368; 617-628; 651-656
```

## Illustrative, not sourced
Terrain, targets, speeds, altitudes and ranges; the CBU-87's 1,500 ft height of function and 1,500 RPM; the CBU-105's 3,000 ft burst altitude; the launch zone scale and bracket; the alignment time.

## Assumptions to check in the sim
- The CBU-87's HOF and RPM wording and place on the SMS page (p. 617 says only that they are displayed).
- The CBU-105 SMS: the PWR OFF state, the word SGL for single release, and the quantity of two (the figure shows four).
- The control page is closed with the same button.
- The WCMD release cue is drawn still, above the marker, from the p. 652 figure; the guide does not say how it behaves.
- The WCMD HUD otherwise uses the JDAM cues.

Page copy states these in its own voice; what the source leaves unsaid is recorded above.

## Simplifications
- The CBU-87's canister opening and bomblets are not drawn: they are behind and below the jet during the pull away.
- The CBU-105's fall and attack are not drawn.
- Pairs release and VIS are not flown.
- The truck column and yard are the unguided bombs' scenery; its trucks stand for the vehicle column, and the pipper ends at its far end, not its middle.

## Verification
No DCS build was available: in-simulator verification pending.

On Windows with Node 24: `tsc --noEmit` and `astro check` with no errors; build, `check_site`, `check_experiences`, `check_modules`, `check_encyclopedia` and `check_docs` pass; `npm test` 488 of 495, the 7 failures being the ones this checkout also shows on unchanged main. In a browser, both cluster procedures, JDAM and the four unguided procedures were walked to the end with their flown hint rings present while the symbol is drawn; the GBU-12 run-in was walked only to its tracking step.

## Independent review
A fresh-context agent reviewed the change against the guide and the code. Fixed from it: the time delay cue's box was emitted with the cue gone and ringed the pipper (the dive step is now a playback, with its own pipper box); the CBU-105 SPI step omitted the p. 333 sighting point check; the CCIP intros gave 1.6 NM for 1.1; rings were cleared by the cursor switch; the mark test could not fail for the pop-up names; three citations and one unsourced caution.

## Aviation SME review
Not yet requested.

## Hint boxes
Hint rings on flown HUD cues (these two, JDAM, the unguided bombs and the GBU-12 run-in) now take their boxes from the drawn cue (`marks` in `hud.ts`) and are re-measured every frame, so they follow the symbol through a playback or a slew. HARM, AIM-120 and the other procedures keep fixed boxes.
