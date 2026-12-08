# Aircraft Procedures — F-16C self-protection: RWR, chaff and flares, ECM pod (issues #502, #490, #491)

## Scope
Three guided procedures on the shared cockpit panels:

- Radar Warning Receiver (Systems → Radar warning receiver): power, bearing and symbol reading, Search, altitude table and Priority, then track, missile guidance and the warning ending.
- Chaff and Flares (Self-protection → Chaff and flares): CMDS power, bingo and program pages, the CMS and the CHAFF/FLARE button, SEMI and AUTO.
- ECM Pod (Self-protection → ECM pod): warm-up, module buttons, XMIT 1, 2 and 3 with the CMDS mode each needs, consent, and the RF switch.

New panel states: threat symbol pictures on the azimuth indicator, chaff and flare counts on the CMDS, the CMDS BINGO and CHAFF DED pages, locator outlines for the three threat warning panels, and a colour for the MISC panel's ECM light, which could not show lit before.

## Sources
- Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026). Read from a local copy with the hash below. No community guide is cited or followed.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 47-48; 85; 693-708; 749-752
```

## Evidence excerpts
- p. 47: the ECM Enable Light "Illuminates when the ECM pod is actively emitting jamming signals".
- p. 693: antenna coverage "360° in azimuth but only ±45° in elevation"; the RWR "does not indicate when a radar has detected the aircraft".
- p. 694: search symbols round the outside, tracking "just outside the solid white circle" with a box, missile guidance inside it with a flashing circle.
- p. 696: SEARCH off flashes the S while hidden radars are detected; Low Altitude shows L in the centre.
- p. 699: SEMI CMS aft "will dispense a single Automatic Program and will enable the ECM pod to emit deception jamming"; AUTO consent is the default on selecting it.
- p. 702: the program 6 example set up to release flares only.
- p. 706: STBY warm-up "approximately 3 minutes"; XMIT 1 and 2 need CMDS SEMI or AUTO, 3 needs MAN.

## Illustrative, not sourced
- The threats (SA-6, MiG-29, SA-10 search radar), their bearings and when each changes mode.
- Chaff and flare counts after each release (60/60 down to 26/46); program 1's flare half, and programs 5 and 6, are invented loads. The program 1 chaff values and the bingo values 20 and 10 follow the pp. 700–701 figures.
- That DISPENSE RDY lights on a track, and that the consent press in the ECM procedure runs a program leaving 52 and 58.
- The ECM light is drawn amber; its colour is not given.
- The CMDS DED pages' column positions and the steerpoint number on the BINGO page.
- The diamond on the SA-6 rather than the MiG-29 while both search in the High Altitude table (p. 696 does not say where the SA-6 ranks).
- GO lit at STBY: p. 697 calls GO ready to dispense, p. 698 says STBY does not dispense. The air refuelling procedure shows the same.
- The SA-10 search radar (BB) as one that SEARCH hides.

## Not covered
- Editing CMDS programs or bingo values, and the CMDS FLARE page.
- The HANDOFF, TGT SEP, UNKNOWN and SYS TEST buttons as moves; HANDOFF is only described.
- JETT and BYP, described in the chaff and flare summary only. Stores jettison has its own issues (#488, #489).
- The missile guidance circle does not flash on the drawn indicator.
- How well any countermeasure or jamming mode works against a particular threat, and defensive manoeuvres.

## Verification needed
In a running DCS build: the CMDS status lights through SEMI and AUTO, whether the ECM light follows consent as described, the threat symbol positions, and whether the radar stays in standby at XMIT 2 and 3 while the pod is not transmitting.

## Reviews
- Fresh-context agent review of the code and claims: switch positions, modes and counts matched the guide. Fixed: DISPENSE RDY staying lit after Previous, the module button hint ringing only two buttons, the last ECM step omitting that AUTO also dispenses, the SEARCH S not flashing from when the radars appear, BB drawn at eleven o'clock, a menu title promising countermeasures, and an unused page.
- Aviation SME review at 5e801b5: READY, no blockers. Its wording findings were applied afterwards and not re-reviewed (Nathan's standing rule for minor fixes). Radar standby timing at XMIT 2 and 3 and GO at STBY stay unverified.
