# Aircraft Procedures — F-16C 2.75 in rockets: CCIP

## Scope
One procedure under Weapons and tactics → Air-to-ground weapons → Rockets → CCIP (issue 484): A-G and the SMS rocket page, pair release, master arm, the pipper and slant range, tracking onto the target, the in-range cue, firing, breaking off and making safe.

New shared-panel pieces: the SMS rocket pages (`mfd-sms-rocket.ts`) and the rocket HUD cue (`rocketCue` in `hud.ts`).

## Sources
- Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026): launchers and warheads p. 40, rocket attack pp. 614–616.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 40; 47; 91; 99; 368; 614-616
```

- No community guide is cited or followed.

## What the sources give and what they do not
- DCS behaviour, not from the Eagle Dynamics guide: the rocket rate of fire (single or ripple) is a Mission Editor setting. Confirmed outside the cited sources at the owner's direction.
- How many rockets one press fires is not established. The scenario sets the rate of fire to single, and reading "single" as one rocket from each selected launcher (38 to 36 with PAIR) is an assumption. Not checked in DCS. Ripple is not taught.
- The Eagle Dynamics guide says the SMS page opens on the right MFD; the procedure uses the left, as the other F-16C weapon procedures do.
- No minimum attack range, dive angle or pull-off profile is given, and the procedure gives none as guidance.
- Laser ranging is mentioned only; no targeting pod is carried.

## Illustrative, not sourced
- The target, terrain, 20° dive, 450 knots, firing range (about 7,000 ft slant) and pull-away are made up.
- The rocket flies as a bomb thrown 2,000 ft/s faster than the jet, with no drag. The pipper position comes from that, not from DCS ballistics. A pair is drawn as one projectile, using the shared ground's bomb and burst.
- On the SMS page, RDY beside the rocket count and at the bottom are both blank with master arm off; the guide's figures show only the armed page.
- The pipper and in-range line shapes are drawn from the guide's figures by eye. The slant range reads F (radar ranging), as in the p. 615 figure, and is measured to the pipper's ground point.

## Reviews
- Aviation SME review of head 3c399d4b (2026-12-09): READY, no blockers. Changed afterwards: the rounds per press are marked as assumed on the page (N1), the default MFD is stated (N2), the slant range is measured to the pipper (N4), the pipper is lined up on the fuel truck (N5) and the release caution no longer goes beyond the source (N6).
- Left as is: SMS RDY blank with master arm off stays an assumption (N3).
- These changes have not been SME reviewed.
