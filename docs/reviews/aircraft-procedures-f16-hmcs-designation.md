# Aircraft Procedures — F-16C radar and ground designation with HMCS

## Scope
Two procedures under Systems → HMCS → Radar and ground designation with HMCS (issue 505): a radar lock with ACM BORE cued to the helmet, and a markpoint through the helmet's mark cue. HMCS alignment (issue 462) is a separate article.

New pieces: a look-around view from the pilot's eye (`helmet-view.ts`, `helmet-3d.ts`), the helmet symbology model (`helmet.ts`), an F-16C airframe and cockpit model (`three/f16c.ts`) and three FCR pages.

## Sources
- Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026): HMCS control panel p. 57; SOI selection p. 84; DED MARK page and storing a markpoint pp. 205, 219–222; HMCS cursor p. 340; radar antenna limits p. 381; antenna elevation and azimuth carets p. 397; A-A target box and locator line p. 406; ACM sub-modes and BORE pp. 423–424, 428; HMCS symbology, blanking and settings pp. 549–553.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 57; 84; 205; 219-222; 340; 381; 397; 406; 423-424; 428; 549-553
```

## Evidence excerpts
- p. 423: in ACM, TMS forward selects BORE; the antenna is "fixed to the aircraft boresight position (0° azimuth, -3° elevation) or the HMCS Aiming Cross".
- p. 428: "A second press of TMS Forward while the HMCS symbology is displayed will cue the FCR antenna" to the aiming cross, with the bore ellipse. The radar locks the first target detected in the search volume.
- p. 222: "Pressing TMS Forward-Long will slave the Mark Cue to the HMCS Aiming Cross."
- p. 552: slant range under 1 NM is three digits to the nearest hundred feet; `F` is radar ranging, `B` is from the selected steerpoint.
- pp. 552–553: the helmet display blanks when the line of sight is in the HUD or cockpit blanking area; each can be turned off on the HMCS DISPLAY page, and the figure on p. 553 shows both on.

## What the sources give and what they do not
- The guide gives no edges for the two blanking areas. They are taken by eye from the model's HUD, glareshield and canopy rails.
- The size of the symbols on the visor and of the bore ellipse are taken by eye from the figures.
- Whether both blanking areas are on in a fresh mission is read from the p. 553 figure, not stated in words.

## Illustrative, not sourced
- Both scenarios: the speeds, altitudes, headings, the bandit's position and range, and the 2.5 NM offset to the runway.
- The airfield is the site's generic airfield scene placed at the stated bearing, not Abu al-Duhur's surveyed layout.
- The head positions the procedure starts from.

## The F-16C model
- Wing, tail and overall size: NASA TP-3355 (1993) figure 2, https://ntrs.nasa.gov/citations/19930022544.
- Fuselage, strake, canopy and nozzle outlines: Wikimedia Commons, "General Dynamics F-16 Fighting Falcon 3-view line drawing.svg" (listed as a US government work).
- Instrument panel and console layout: Lockheed Martin's "F-16C Block 50/52 Cockpit Arrangement (Typical)" diagram, held locally and not copied into the repository.
- Checked by orthographic render laid over the Wikimedia top and side views. Cross-sections, aerofoil thickness, the seat and the heights of the panel and consoles are drawn by eye; the front view was looked at, not overlaid.
- The cockpit is drawn near black on purpose, so the helmet symbols and the outside carry the picture.

## Reviews
- Fresh-context agent code review of aaea7036 (2026-12-11). Fixed afterwards: phone panels pinned over each other; look steps without WebGL; a look step not completing with the head already on target; the missing out-of-view steerpoint diamond (p. 551); arrow keys taking Alt+Left; head position not announced; the view and state parting after Previous.
- Left as is: the visor does not show steerpoint 3's own readout and diamond before M-SEL. The view turns back to the runway as the cue is pinned, even if the head was moved since the look step.
- Aviation SME review of head 8d38ae5e (2026-12-11): READY, no blockers. Changed afterwards, without a further review: the steerpoint readout now has three digits each side; the radar's antenna carets follow the antenna and the track has its data line; steerpoint 3 on the markpoint HUD matches the scenario's heading; the datalink statement is limited to the radar format.
- The bandit's speed, aspect and closure on the track data line are illustrative. The ellipse going at lock, the ground cue staying after storing and the out-of-view diamond waiting at the view's edge are assumed.
- Nothing was checked in DCS.
