# F-16C recovery procedures — review notes

Manual → F-16C → Recovery: overhead pattern entry (10 steps, `pattern-entry`), straight-in approach (19, `straight-in-approach`) and night ILS landing (25, `ils-landing`), all to Batumi runway 13. Issues #450, #448, #449, with the ILS tuning of #446. Source: Eagle Dynamics DCS F-16C Early Access Guide (EN, 16 August 2026); physical PDF pages equal printed pages.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 26; 44-45; 55-57; 65-66; 83; 87; 91; 148-155; 230-232; 241-249
```

| Pages | Used for |
| --- | --- |
| 26 | Gear extension below 300 knots |
| 83 | Side stick TRIM and NWS switches |
| 148–149 | Two-point landing; before-landing checks |
| 150–152 | Overhead: initial 1,500 ft and 300 KCAS, reciprocal heading, break at about 70°, 80% RPM, 3 G with speed brakes, downwind 200–220 KCAS and gear, base turn (marker −2.5 to −5°, 30–45° bank, about 11° AoA), final turn, roll-out about 1 NM and 300 ft, AoA bracket figures |
| 153–155 | Final, go-around, flare, touchdown limits, aerodynamic braking, nose down at about 100 knots, braking, speed brakes, nosewheel steering, crosswind, after landing |
| 230–232 | EHSI: modes, course, bearing, range, deviation dot scales in TCN and PLS |
| 241–249 | ILS: receiver knob, tuning, localizer then glideslope from below, glideslope altitude and descent rate tables, decision height, PLS mode, HUD ILS symbols, missed approach |
| 44, 45, 55–57, 65–66, 83, 87, 91 | AoA indexer, AR/NWS light, landing gear panel, AUDIO 2 panel, NWS button, SPD BRK switch, HUD velocity |

Batumi data (runway 13 heading 124, TACAN 16X BTM, ILS 110.30 runway 13) is the Encyclopedia’s Caucasus airfield record.

## Drawn as assumptions (not in the guide)

- Straight-in: start about 12 NM out at 1,500 ft and 250 KCAS, 30° intercept, TACAN as the course aid (the station is on the field, not the threshold), speed brakes open on final.
- ILS: start about 14 NM out at 2,000 ft and 220 KCAS, 30° intercept, 3° glideslope, ILS course entered as 124. The jet is inside the localizer’s reception from the start, so CMD STRG highlights once 110.30 is entered and the HUD symbols come up with the PLS mode. The flare begins about 650 feet past the threshold, about 20 feet up, not at the overrun.
- CARA ALOW reads 200 on all three (the ILS decision height; arbitrary on the day procedures).
- Overhead: right break on a 2,850 ft radius (about 70° and 2.8 G flown at entry, where the guide says approximately 3 G; easing to about 52° and 1.6 G), a shallow S on downwind to widen to 6,960 ft, 150.5 knots (11.1° angle of attack wings level, 12.8° at 30° of bank) and a final turn at about 30°. The guide gives no width.
- The 180° turn is too short to lose 1,200 feet with the marker no more than 5° low, so the nose is lowered 3,550 feet (about 14 seconds) before the abeam point, descending at 4.95°, and the jet rolls out about 330 feet up.
- Downwind holds 205 knots for its first 900 feet while the gear comes down, then slows at 7 knots a second. The straight-in flare eases to a 0.3° descent, the others to 0.6°.
- The guide does not say what brings up the 2.5° line and AoA bracket; they are drawn from gear extension.
- The turn off is the map’s taxiway line rounded into one curve, slowed to 10 knots and played at about one and a half times real speed.
- The landing light’s pool on the night runway (its shape, reach and the height it appears at) is generic.
- The descent eases in over about 10 seconds, starting about 5 seconds before the glide path. Setting it with the throttle is the guide’s ILS technique (pp. 245, 248), applied to the straight-in too; trimming to 11° (p. 151) is given for the overhead and applied to both approaches.
- Flare: the 300–500 feet of p. 153 is matched by the flight path projected from wheel height; seen from the pilot’s eye on the HUD, the marker travels further down the runway.
- On the night ILS the bars and steering circle are removed from the flare on, for a clear view of the runway; the guide removes only the bars, by Un-cage (p. 249).
- 145 KCAS on speed, decelerations, taxi speeds, the turn off and the flare shape.
- HUD ILS symbols are drawn from the p. 248 figure; how far the bars and steering circle move per degree is not given. The circle commands level flight under the glideslope until the glideslope bar is within 0.15° of the marker, and left and right only without the glideslope. Left and right it stands off by the bank still to be put on, calling for it 1.5 seconds before the drawn turn. The glideslope bar does not turn with bank. Flashing of AL below the setting is not drawn.
- The coast off runway 13 is a straight line. The mountains inland, the highways, the town, the village, fields and houses and all night lights are generic, not mapped (`coast-country.ts`), and the day view is drawn in very clear air with a paler runway, a pale outline a few pixels wide at any range and darker grass round it, so that it can be seen from the start of the final approach.
- The gear-down HUD symbols (2.5° line, AoA bracket) are measured off the p. 152 figure; how the bracket looks on the ground is not shown in the guide.
- Throttle movements other than the speed brake switch are explained confirms. In the overhead the reader works the speed brake switch, LG handle, landing light and trim; the before-landing check is a confirm. Stick and throttle are still flown for them.
- AoA indexer panel: scale assumed from the AR status / NWS indicator; the dimming lever has two drawn positions.

## Not covered

- The overhead pattern entry was reworked (#448) so the reader acts in the pattern instead of watching it; the reworked lesson passed an aviation SME review at `72a8d5a5` (2026-12-22); a second independent review passed it at `3d8f3232` (2026-12-22). That review’s small citation and wording points were applied afterwards.
- The speed brakes are drawn open from the break to the touchdown. Page 151 opens them at the break and does not say to close them; leaving them open to landing is an assumption.
- The red gear handle light is on for the two seconds before the WHEELS lights; the length is illustrative.
- Radio calls: the scenarios start already cleared; the summaries link the Radio Procedures and airfield pattern articles.
- Go-around, missed approach and crosswind are notes only. Marker beacons and the ADI’s ILS bars are not shown.
- The After Landing and Shutdown guide (#438) does not exist yet, so the finishes do not link it.
- In-simulator verification and the build number are pending, including the ILS course, the steering symbology and the EHSI’s PLS behaviour.

## Review

Independent Aviation SME agent review of `5dab7302` (2026-12-03): blocked, five findings.

| Finding | Resolution |
| --- | --- |
| B1 straight-in glide path cue reversed | The threshold now sinks to the 2.5° line |
| B2 final turn flew the marker 5.5° low | Nose lowered before the turn; steady 4.95° |
| B3 pattern never reached 11° angle of attack | Slowed to 150.5 knots; 11.1–13° from downwind to the flare |
| B4 break peaked near 65° and 2.4 G | Tighter break: about 70° and 2.8 G; maximum G is now the flown value |
| B5 ILS steering circle commanded descent while level | Level until the glideslope bar meets the marker; lateral only without glideslope |
| N1–N3 ILS flare wording, localizer reception, unshown DED | Own flare text; reception from the PLS selection; DED sentence removed |
| N4–N7 before-landing checks, gear limit page, speed brake wording, hint ring | Corrected |
| N8–N9 HUD defaults, punctuation | ALOW and maximum G set; corrected |

Second independent review, of `91121b14` (2026-12-03): blocked, one finding. The five earlier fixes held in its calculations.

| Finding | Resolution |
| --- | --- |
| B1 straight-in EHSI bar on the wrong side before the course is set | Pegged right on course 100; moves left when 124 is set |
| N1–N2 downwind speed, confirm label | 205 knots held while the gear comes down; relabelled |
| N3–N4 CMD STRG timing, lateral steering sense | Lit once 110.30 is entered; the circle follows the bank still wanted |
| N5–N6 straight-in flare, AoA indexer tied to the gear | Marker now carries about 300–500 feet down; indexer always lit |
| N7 and editorial | HUD symbol wording; before-landing checks in the pattern summary; ALOW stated in the day scenarios |

Left as it was: the T-ILS page as it opens draws no asterisks, since the guide does not establish where they start.

Third independent review, of `c87f3cb` (2026-12-03): ready, no blockers, six low findings. Applied afterwards, with the owner’s changes (gentler glide path join, throttle and trim wording), and not re-reviewed: turn-off wording (N3), the ILS steerpoint (N5), this source record (N6), the start range and the decision-height caveat; the flare and ILS symbol removal are recorded above as drawing choices (N1, N4). The T-ILS asterisk start (N2) needs an in-simulator check.
