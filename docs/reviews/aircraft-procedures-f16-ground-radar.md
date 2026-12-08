# Aircraft Procedures — F-16C air-to-ground radar (issues #498, #499, #500)

## Scope
Three guided exercises in Systems → Radar (APG-68), and an air-to-ground section on the Radar article:

- **Ground map, expand and DBS** (`radar-ground-map`): DMS aft, 20 NM AUTO to 10 NM MAN, read the map, Snowplow and out again, Freeze and unfreeze, OSB 3 to EXP, DBS1, DBS2, slew onto a parked Su-24, TMS forward (FTT), the targeting pod wide then narrow, TMS aft, back to NORM, Cursor Zero.
- **Ground moving target** (`radar-gmt`): mode menu, GMT, the control page (MTR HI and back to LO, target history 2), EXP, slew onto the lead of five vehicles, TMS forward (GMTT), TMS aft.
- **Sea mode** (`radar-sea`): mode menu, SEA, slew onto a ship, EXP, TMS forward (FTT), TMS aft.

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), read from the PDF: sensor of interest p. 331; system point of interest p. 332; Cursor Zero p. 341; Snowplow pp. 342–343; FCR control page p. 402; pod fields of view p. 492, north cue p. 495, range p. 499; FCR mode menu pp. 400–401; air-to-ground modes p. 436; GM pp. 437–438; EXP, DBS1, DBS2 pp. 439–441; Freeze p. 442; FTT pp. 443–444; GMT pp. 445–446; GMTT p. 447; SEA p. 448; hands-on controls p. 450.

## Illustrative, not sourced
The radar pictures (drawn in the page), the parked Su-24s, highway, convoy, ships, coastline and harbour, and every position, range and bearing. Aircraft (24.6 m), ships (180, 120 and 60 m), runways, taxiways, roads and the highway are drawn to true size; the village and harbour buildings are invented clutter, drawn as blocks. Resolution cells are matched by eye to the guide's expanded view screenshots (pp. 439–441), not measured in DCS, and do not reproduce the guide's stated 4:1, 8:1 and 64:1 ratios. The DBS2 patch is 0.625 NM, a quarter of the DBS1 patch, the small end of the guide's 25–50%.

## Pod picture
Drawn from the same airfield map and parked aircraft as the radar, from the radar scenario's jet position (7 NM out on 087 from the target, 8,000 ft), so the pod looks 267°, 30° right of the nose, 10.6° below the horizon. The north cue is turned to match. The Su-24 model, building heights, thermal tones and the two field-of-view angles (4.35° and 1°, the ratio of the corner marks) are by eye.

## Assumptions to check in the sim
- A second press of OSB 5 leaves the control page; the page is drawn without the radar picture behind it.
- The control page defaults shown (MTR LO, target history 1).
- The mode menu's layout in the NAV master mode (the p. 400 figure is the air-to-air page with the menu up).
- Dropping a track with TMS aft keeps the field of view that was selected.
- Cycling DBS2 to NORM keeps the crosshairs where they were slewed, with CZ showing.
- With the crosshairs dead on the steerpoint the cursor bearing shows the nose heading.

## Verification
No DCS build was available: in-simulator verification pending. Every step of the three procedures (36) was walked in the dev server with Playwright using real mouse clicks and joystick drags: each completes, no console errors. Checks: see the pull request.
