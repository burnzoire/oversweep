# Aircraft Procedures — F-16C air combat setup (issues #468, #469)

## Scope
One guided exercise (`air-combat-setup`): the air-to-air items of the fence check, the A-A master mode, missile override with the AIM-9 cooled on entry, the disabled A-A button, dogfight, and the return to the previous mode. Menu: Manual → Aircraft → F-16C Viper → Weapons and tactics → Air-to-air weapons → Dogfight and missile override modes → Air combat setup. The one lesson covers both menu issues. Stores jettison is described in the summary, not exercised.

## Also changed
The AIM-9 helmet-cued shot's HUD now shows the decluttered dogfight sight on entering dogfight.

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026): pp. 65, 558–566, 579–581. No community guide is cited or followed.

## Illustrative, not sourced
- The MSL volume setting of 4.
- The A-A HUD, shown as the AIM-120 reticle with 4 MRM.

## Assumptions to check in the sim
- The HUD master-mode text in A-A with the AIM-120 selected.
- Pressing A-A with the DOG FIGHT switch out of centre changes nothing at all.
- Centring the switch returns the radar to its CRM picture as it was.

## Checks
- `tests/procedure-moves.test.mjs`, procedures, cockpit and menu tests; `tsc --noEmit`.
- Every step walked in the running page; panels checked by eye.
- Not checked in the sim.
- Aviation SME agent review of 28ac0b27: one minor finding (the fence check items are only the air-to-air ones), addressed. The review of b60b1cb3 found no blockers.
