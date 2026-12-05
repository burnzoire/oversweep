# Aircraft Procedures — F-16C AIM-9 shots (issues #472, #473)

## Scope
Four guided exercises on the shared cockpit panels. Menu: Manual → Aircraft → F-16C Viper → Weapons and tactics → Air-to-air weapons → AIM-9 Sidewinder.
- **Radar-cued** (`aim9-radar-cued`, SLAVE FCR, AIM-9M): missile override, type and cooling, master arm, radar track, the missile scale, uncage, fire.
- **Pod-cued** (`aim9-pod-cued`, SLAVE TGP, AIM-9M): the same set-up, the pod's air-to-air multi-target and point track, laser ranging, uncage, fire.
- **Helmet-cued** (`aim9-helmet-cued`, BORE HMCS, AIM-9X): HMCS on, dogfight, BORE, aiming cross on a bandit 60° right, uncage, fire.
- **Uncued** (`aim9-uncued`, AIM-9P3): boresight seeker, optional radar track for the launch zone, tail-aspect shot.

## New cockpit parts
- SRM HUD cues (`hud.ts`): reticle with aspect caret, caged, uncaged and AIM-9X diamonds, solid and dotted TD boxes, locator line with one or two arrow heads, missile scale; master-mode words 2 SRM and 1 SRM; laser status T.
- FCR with the AIM-9 missile scale (`mfd-fcr-srm.ts`); a 10 NM range scale.
- SMS AIM-9 pages, including the dogfight page (`mfd-sms-aa.ts`).
- Targeting pod air-to-air multi-target and training-laser pages (`mfd-tgp.ts`).
- Helmet visor view (`hmcs-view.ts`), a new panel.

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026): pp. 558–559, 569–589; targeting pod air-to-air pp. 518–521; HMCS panel p. 57. No community guide is cited or followed.

## Illustrative, not sourced
- All ranges, closures, launch zones and times (`aim9-scene.ts`); the guide gives no AIM-9 performance figures.
- The visor view's sky, bandit, angular scale and which fields it carries.
- The pod picture and where its multi-target circle sits.
- The 3.0 NM firing range in the pod-cued shot.

## Assumptions to check in the sim
- Setting master arm with the AIM-9X already selected cools it by itself (p. 581 can also be read as applying only when the type is selected; p. 586 says to select COOL if necessary).
- The SRM reticle's size (2° radius) and centre (3.2° below the boresight cross), measured off the p. 572 figure.
- Selecting AIM-9 with OSB 7 in missile override steps straight from AIM-120B to the AIM-9 variant aboard.
- A long TMS forward in multi-target track slews to the circled aircraft with no prior list step.
- The pod is already in A-A mode when the exercise starts.
- A radar target of interest takes the seeker ahead of the pod unless the pod is in A-A mode, point track and SOI (p. 571); the p. 584 engagement does not mention the exception.
- SLAVE/BORE is on OSB 19 (pp. 580, 582, 586, 603); pp. 571 and 592 say OSB 18.
- The training laser shows T in the HUD.
- The seeker diamond in dogfight SLAVE with nothing tracked sits at the boresight in the visor.
- The AIM-9X caged diamond is doubled and the uncaged one single and large.

## Checks
- `tests/procedure-moves.test.mjs` (every move exists on its panel), plus the procedures, cockpit and menu tests.
- Every step of all four walked in the running page; panel pages checked by eye.
- Not checked in the sim.
- Aviation SME agent review of 28ac0b27: blocked on three findings (AIM-9X off-boresight tone, pod-cue priority wording, missile RDY while warm) plus minor ones. Addressed afterwards.
- Aviation SME agent review of b60b1cb3: ready, no blockers. Its minor findings (5 NM range scale step, helmet HUD seeker after BORE, pod-cued intro wording) were fixed afterwards and not re-reviewed.
