# Aircraft Procedures — F-16C unguided bombs: CCIP, CCRP, offset pop-up and loft (toss)

## Scope
Four procedures under Weapons and tactics → Air-to-ground weapons → Unguided bombs, low and high drag, in the F-16C manual (issues 480–483):

- CCIP: A-G, the SMS bomb page, master arm, the bomb fall line, pipper, time delay cue and pull-up anticipation cue, flying the pipper onto a truck, release, and the post-designate technique.
- CCRP: the CCRP sub-mode against a steerpoint, the steering line, solution cue and time to release, press and hold, and the automatic release.
- Offset pop-up: a low-level run-in with VRP sighting mode, overflying the reference point (TMS forward short), the pull-up point, pop-up, pull-down at the offset aimpoint, target designator box, and the release in CCRP with Mk-82 AIR.
- Loft (toss): a low-level run-in, the pull-up, and a CCRP release in the climb.

New shared-panel pieces: the SMS bomb page for Mk-82 (`MK82`) and Mk-82 AIR (`M82AIR`) in CCIP and CCRP, and the HUD cue pages for CCIP (`ccip-*`) and the pop-up symbols (`pop-*`).

## Sources
- Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026). No community guide is cited or followed.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 47; 83-87; 91; 99; 288-289; 342-350; 498; 617-630
```

## What the guide gives and what it does not
- CCIP, post-designate CCIP and CCRP (pp. 623–630) and the SMS page (pp. 618–622) are described step by step; the procedures follow them.
- The guide has no step-by-step procedure for a pop-up or a toss. The pop-up follows the tactics text (p. 288), the VRP sighting mode, the PUP and the overfly designation (pp. 344–350) and CCRP (pp. 628–630). The toss follows the tactics text (pp. 288–289) and the statement that CCRP may be flown from a dive, wings level or nose high (p. 628).
- Neither the guide nor these procedures give a climb angle, a pull-up altitude or a G value. The pull-up, apex and pull-down steps are shown by the HUD at each stage and are not flown.
- "Offset pop-up" is read as the pop-up with the VRP and an offset aimpoint marking the pull-down point (pp. 343–346). The VIP variant is not taught.

## Illustrative, not sourced
- The scenarios (a truck, an ammunition store, a fuel depot behind a ridge, a radar site), speeds, altitudes, ranges and times are made up.
- The SMS weapon words `MK82` and `M82AIR`, RS 50 and RP 1 are assumed: the guide's SMS images were not traced. The page layout is the GBU-12 page's.
- HUD shapes are assumed (the guide's figures were not traced): the bomb fall line from the flight path marker, the pipper as a ring with a dot, the time delay cue as a short bar on the line near the bottom of the glass, the pull-up anticipation cue as a dash under the marker, the target as a dark block, the pull-up point circle, the offset aimpoint triangle and the target designator box. The pop-up pages place them by assumption.
- The CCRP steering line is drawn up and down the HUD, square to the wings, at any bank (the guide's banked HUD figure, p. 628), and offset from the marker by the angle between the jet's heading and the bearing to the target (read from p. 629 and the azimuth steering line's description for the targeting pod format, p. 498). Not given by the guide, and assumed: the scale (degree for degree, held at 9° either side), and what the line does near 90° of bank or inverted. Here bank and pitch do not move it and it is not mirrored when inverted, so when the jet is banked or inverted the line need not pass through the target designator box.
- The CCIP playback moves the pipper up the line and the target down the glass (the guide's "track straight up the line", p. 624); the rates are illustrative.
- The pull-up point circle moving down the HUD as the jet closes follows from the geometry; over the point it is drawn on the bottom edge with a cross, as the guide draws a circle outside the field of view (p. 346). The cross stays only up to the moment of overflight: behind the jet the circle is not drawn.
- The pop-up starts with the plan already loaded; typing it in is the separate “Entering an attack plan” procedure (`aircraft-procedures-f16-reference-points.md`). With CCRP selected and VRP enabled, the pop-up and toss HUDs read VRPCRP and draw the reference point diamond while it is on the glass (p. 346). The pop-up’s straight run-in crosses the visual reference point; the overfly is two steps (fly at the junction, then check the HUD is the SOI and press TMS forward overhead, pp. 84, 349). The toss’s reference point is taken as 5,000 ft short of its pull-up point; no landmark is drawn for it.
- The country behind the HUD (`strike-ground.ts`) is made up: a seeded layout of fields, tree lines, roads, villages, a ridge and the target's yard, modelled in 3D (`outside-views-3d.md`) and seen in flat perspective from the jet's position, heading, pitch and bank. The vehicles are drawn about 2.5 times their true size. The jet flies a point-mass path (`strike-flight.ts`): the pilot's inputs are a climb angle to fly to and a bank, and the jet pulls to reach the climb angle within a load-factor limit (4.5 g) and a g-onset rate, so the flight path trails the nose; the angle of attack follows the load factor and speed; lift along the bank turns the jet; speed changes with gravity, a fixed drag balanced by thrust at the starting speed, and the drag of the pull. The figures are round numbers for a bombed-up F-16, not DCS data. A bomb falls in a vacuum with its range cut by a drag factor (0.9 slick, 0.75 retarded); the pipper, steering line, target box, pull-up point circle and the bomb's burst all come from those positions. The pull-up, pop-up and pull-away profiles (climb angles, banks, apex height, dive angle, release height) are illustrative, not guide values. The pop-up run-in is at 200 ft above the ground, about 2° left of the target bearing; at the apex the jet rolls right to almost inverted (176°), pulls the nose down with positive g, which also turns it onto the target, and rolls upright in the dive. Both rolls are flown at low g, so they turn the jet only a little; the steering line finishes closing as the jet rolls upright. The run-in offset and roll angle are illustrative. The toss run-in is also at 200 ft: it starts about 0.5° left of the target bearing and a gentle right bank (about 4°) puts the marker on the steering line before the pull-up point, so the line stays on the marker to the release and the bomb lands on the target. The offset and bank are illustrative. The pop-up and loft figures on the briefing card (OA1 14,000 ft at 268° and 1,500 ft; VRP 25,500 ft at 270°; PUP 20,500 ft at 270°) are made up to match that geometry; the DED page layouts follow the guide's TGT-TO-VRP and DEST OA1 figures (pp. 214, 347), with the focus asterisks, the digits shown as they are typed, the TGT-TO-PUP page and the first DEST page (the guide's figure is for steerpoint 21) drawn like them. The pop-up and toss circle timing is not in the guide: the circle slides down the HUD and leaves the bottom of the glass over the pull-up point, which follows from the geometry.

## Reviews
- Fresh-context aviation SME review pending; not yet requested.
- SME review of head d874683 (2026-12-01): BLOCKED on one finding, the pull-up point circle outside the field of view (guide p. 346: drawn on the edge of the HUD symbology with a mark, not hidden). Fixed, with the non-blocking findings on the target locator line and designator box in the pop-up, the pop-up and toss sub-mode text, the SMS defaults wording, the MFD side and the toss prerequisites. A fresh review of the new head is pending the owner's go-ahead.
- Copilot review of PR 590 (four comments) addressed: the release playbacks run only while the release button is held; the states of confirm-only steps (dive, pull-up, pop-up stages, turn away) are applied as the step opens; the second CCIP release starts from one bomb and ends with none; the toss run-in playback keeps the pull-up point circle and its own 090° heading.
- The terrain, flight path, release geometry and pull-away added after the review above; the earlier review predates them.
- The pop-up roll-in and the steering line's offset (see above) changed after those reviews; not yet SME reviewed.
- The toss run-in steer onto the line (see above) and its step text changed after those reviews; not yet SME reviewed.
