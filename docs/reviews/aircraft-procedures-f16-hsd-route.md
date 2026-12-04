# Aircraft Procedures — F-16C HSD and route management (issue #440)

## Scope
A guided exercise on the shared panels (DED, ICP rocker, right MFD HSD, EHSI): read a four-steerpoint route on the HSD with steerpoint 2 selected, change the range scale (30, then out to 120 NM), open the HSD Control page and switch NAV1 off and on, return to the base page, select steerpoint 3 with the DED increment/decrement rocker, and cross-check the EHSI range against the HSD rings.

## New cockpit states
- `mfd-hsd.ts`: scale 120; the HSD Control page 1 (`cntl`, labels from the p. 362 figure, options that are on in reverse video, AIFF off); `nav.hidden` (route 1 off); the route scenario (`NAV_PTS`, heading 270°, jet at the origin) and states `hsd-nav-60/30/120/cntl/cntl-off/120-3`.
- `ded.ts`: CNI page with steerpoint 2 selected.
- `procedure-hts.ts`: the `hsd-route` scenario (page changes per step, EHSI readings for steerpoints 2 and 3).

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), read from the PDF: navigation routes pp. 226–227; navigation by steerpoints p. 228–229; Selecting a Steerpoint p. 234; STPT DED page pp. 207–208; HSD navigation information p. 230; EHSI pp. 230–231; HSD MFD format and range scales pp. 358–359; HSD Control page 1 p. 362. No community guide is cited or followed.

## Illustrative, not sourced
The route, its distances and bearings (heading 270°, steerpoint 2 at 22 NM, 3 at 40 NM on 285°, 4 at 70 NM, 1 behind), the EHSI deviation (pegged at 2.5 dots for the 15° offset) and the steering line's offset on the aircraft reference symbol (1 px per 2°, as the markpoint procedures).

## Assumptions to check in the sim
- With NAV1 switched off, route 1's line and hollow circles are not drawn but the selected steerpoint stays as a solid circle. p. 362 says only that NAV1 toggles the display of route 1; p. 359 item 13 says non-route steerpoints are shown only when selected.
- The Control page opens with NAV1 on (reverse video), as the p. 362 figure shows all route options on.
- Range scale steps 30 to 60 to 120 by one press each of OSB 20, and the up and down arrows are OSB 20 and OSB 19 (the markpoint procedure's range step uses OSB 19 for down).
- After NAV1 is switched back on the picture returns to the same one.
- The CNTL page's OSB numbers (NAV1 = OSB 20 down to RINGS = OSB 17, CNTL = OSB 5) follow the guide's own references (OSB 5 CNTL; RINGS at OSB 17) and the figure's layout.
- DEP/CEN and the FCR coupling (DCPL) are not exercised: the guide does not say which CEN scale a switch from DEP 120 lands on.

## Verification
No DCS build was available: in-simulator verification pending. Checks: `npm test`, `tsc --noEmit`, `npm run build`, `check_site.mjs`, `check_docs.py` pass. Every step was walked in the built page with Playwright: each move completes its step, the confirm buttons carry the step's own text, no console errors.
