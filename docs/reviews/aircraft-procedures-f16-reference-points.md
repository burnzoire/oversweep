# F-16C reference points — review notes

Manual → F-16C → Navigation: the article “Reference points (VIP, VRP, PUP, OAP)” (`navigation/reference-points/`) with its procedure “Entering an attack plan” (`attack-plan`), issue #442. The data entry steps moved here from the offset pop-up (`unguided-popup`), which now starts with the plan loaded and only flies the attack. Source: Eagle Dynamics DCS F-16C Early Access Guide (EN, 16 August 2026); physical PDF pages equal printed pages.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 83-87; 99; 205; 211; 213-214; 303; 316; 338-341; 344-355; 358-359; 373; 617-620; 628-630
```

| Pages | Used for |
| --- | --- |
| 205 | Steerpoint symbols (initial point square, target triangle, selected solid); two offset aimpoints on steerpoints 1–25 |
| 211, 213–214 | When offset aimpoint symbols show; DEST pages and offset aimpoint entry |
| 303 | The steerpoint type chosen in planning |
| 338–341 | Sighting point rotary, offset aimpoint triangle, initial and reference point diamond, cursor slewing |
| 344–350 | VRP and VIP modes, mode entry criteria, HUD symbols, TGT-TO-VRP and TGT-TO-PUP pages, overflight and slew corrections |
| 351–355 | VIP sighting, VIP-TO-TGT (range in nautical miles) and VIP-TO-PUP pages, initial point overflight |
| 83–87, 99, 617–620, 628–630 | HOTAS, master modes, the SMS bomb page and CCRP in the entry procedure |
| 358–359, 373 | HSD depressed-format ranges; TMS right as the HUD sighting point step |

## Drawn as assumptions (not in the guide)

- The scenario, its figures (the offset pop-up's) and the navigation error that offsets the symbols from their landmarks.
- The study view (the article and the entry procedure’s HUD check) is held at 1,200 feet, higher than and left of the run-in, so the four HUD symbols stand apart.
- Steerpoint 4 is taken as planned with type TGT (triangle), and the VIP plan's steerpoint 3 with type IP (square).
- The study view places the offset aimpoint triangle at the DEST page figures; the offset pop-up's flown views use its pull-down point, about 12,600 feet out. The modelled hilltop has no height, and the HUD world's ridge lies nearer the target than the sketch draws it.
- Jet positions differ slightly between the HUD study view, the sketch and the HSD.
- The guide shows no reference point, pull-up or offset aimpoint symbols on the HSD, and none is drawn there.
- The VIP view is an alternative plan with the road junction as steerpoint 3; it has no offset aimpoint.
- The briefing card sketch is a teaching drawing, not a cockpit display.

## Not covered

- The order of the sighting point rotary is not given, so nothing cycles it.
- Cursor slewing is described only. Whether the HSD target moves after the overfly is not shown.
- Typing the VIP pages is not taught.
- HSD route management is issue #440.
- In-simulator verification and the build number are pending, including the HUD’s bottom right data line in VIP mode.

## Review

Self-review and browser check (desktop and 375 px, 2026-12-03): all 13 steps, wrong and right quiz answers, stepping back, and no overlapping or clipped sketch labels.

Independent Aviation SME agent review of `cc895924` (2026-12-04): blocked, two findings.

| Finding | Resolution |
| --- | --- |
| B1 VRP questions showed steerpoint 3 in the HUD | The VRP view sets steerpoint 4, with its range and time; tested |
| B2 HSD shape taught as showing the VIP/VRP role | Explained as the planned type (p. 303); steerpoint 4 drawn as a triangle |

Also taken up: no down arrow at 15 NM, the HUD as sensor of interest for the overfly, the offset aimpoint triangle at its figures, the VIP pull-up point figures and wording. Re-review of `1c77d0fc` (2026-12-04): ready, no blockers, four non-blocking findings. The changes below were made afterwards and checked locally; they have not had an SME review.

| Finding | Resolution |
| --- | --- |
| N1 The modelled road junction was off the planned reference point | Two roads now cross at it |
| N2 The overfly view kept the earlier time-to-go | Set to 31 s |
| N3 The offset aimpoint triangle and modelled hill differ | Unchanged; see assumptions |
| N4 DEST access page | p. 214 added to the step; the HSD shape statement stays an inference from pp. 205 and 303 |

Copilot PR comments, taken up the same way: the overfly view is its own frame directly over the reference point, with the offset aimpoint at its DEST figures (this also covers that part of N3); the sketch's description names the letters; after an answer the next question takes focus, and the delay holds with reduced motion.

## Restructure (2026-12-04)

The owner found the 13-step walkthrough achieved nothing as a procedure. It was replaced by the article (reading, with four switchable HUD, HSD and DED views and the plan sketch) and the entry procedure; the quiz was dropped. The offset pop-up and toss HUDs now read VRPCRP once CCRP is selected, as the p. 346 figure shows with VRP sighting mode. The reviews above predate this restructure.

Independent Aviation SME agent review of the restructure, `a3afe348` (2026-12-04): blocked, one finding. The changes below were made afterwards and have not had an SME review.

| Finding | Resolution |
| --- | --- |
| B1 The article said offset aimpoints are not part of VRP or VIP mode | They belong to a steerpoint; with either mode on it they are drawn and move with an overfly (pp. 211, 345–346, 352, 355) |
| N1 VIP view's bottom right distance is to the initial point; the p. 352 figure labels it range to target | Unchanged: pp. 93 and 229 give the selected steerpoint; pending in-sim verification |
| N2 VIP-TO-PUP range is also in nautical miles | Added (p. 354) |
| N3 Overfly covered only VRP; SOI and sighting point on mode entry not said | VIP overfly paragraph; both stated in the article and the entry procedure (pp. 345, 351, 355) |
| N4 The lead and Target row did not fit a steerpoint and VIP mode | Reworded |
| N5, N6 Missing citations and evidence pages | Added |
| N7 The modelled hilltop has no height | Unchanged; see assumptions |
| N8 The pop-up and toss HUDs draw no reference point diamond | Drawn while it is on the glass during the run-in (p. 346); the toss’s reference point is taken as 5,000 ft short of its pull-up point |

The owner then asked for the overfly to be a clear step and for the HUD as sensor of interest to be said wherever it is needed (2026-12-04). The pop-up’s run-in now crosses the road junction; flying at it and designating overhead are separate steps, the second checking the HUD asterisk (p. 84) and DMS forward (p. 349). The target box slew, the CCRP target note and the article say the same. Walked in the browser from the brief to the pull-off. Not SME reviewed.
