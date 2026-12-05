# Aircraft Procedures — F-16C M61 gun, EEGS (issues #474, #475)

## Scope
Two guided exercises. Menu: Manual → Aircraft → F-16C Viper → Weapons and tactics → Air-to-air weapons → M61 gun.
- **EEGS with radar** (`gun-eegs-radar`): dogfight, the dogfight stores page, master arm, FCR as SOI, 30×20 lock, EEGS levels 3 to 5, a burst on the Level 5 pipper.
- **EEGS without radar** (`gun-eegs-visual`): wingspan on the MAN DED page, dogfight, the funnel and reference gunsight lines, a burst as the wingtips touch.

## New cockpit parts
- EEGS HUD cues (`hud.ts`, moments in `gun-scene.ts`): funnel, reference gunsight lines, attitude awareness arc, target designator arc and aspect caret, T-symbol, Level 5 pipper, rounds-at-range ring, NO RAD, range and closure.
- A HUD declutter setting for the dogfight and gun modes.
- FCR air combat mode pages (`mfd-fcr-gun.ts`), SMS dogfight pages with AIM-9LM, the MAN DED page.

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026): pp. 119, 423–425, 558–568. No community guide is cited or followed.

## Illustrative, not sourced
- Ranges, closures, aspects, the funnel's elongation and bend, the bank of the attitude arc and the bandit's position (`gun-scene.ts`).
- The bandit is a 3D picture of the site's twin-tail fighter (modelled by eye on the Su-27), sized so its wingtips look 37 ft apart at each range. Its attitude is illustrative.
- The 37 ft wingspan is the MiG-29's general figure, not from the guide.
- The ACM radar pages' fields beyond the mode, sub-mode and range, and the track's data.

## Assumptions to check in the sim
- What the HUD drops in dogfight beyond the attitude bars and roll indicator (here also the marker, steerpoint, heading scale and lower-right fields, as the p. 561 pictures show). The tapes are kept as in NAV.
- The MAN page's starting wingspan (33 ft, as the p. 119 picture) and that the entry needs no cursor move.
- A TMS right lock on a bandit already in the HUD goes straight to single-target track.
- The funnel's shape between its 600 ft and 3,000 ft ends, fitted to the p. 562 figure.
- Ammunition after a one-second burst (410).
- With master arm set only after entering dogfight, the AIM-9LM stays WARM and shows no RDY (pp. 580–581).

## Checks
- `tests/procedure-moves.test.mjs`, procedures, cockpit and menu tests; `tsc --noEmit`.
- Every step of both walked in the running page; HUD and MFD pages checked by eye.
- Not checked in the sim.
- Aviation SME agent review of 28ac0b27: blocked on three findings (AIM-9X off-boresight tone, pod-cue priority wording, missile RDY while warm) plus minor ones. Addressed afterwards; not re-reviewed.
