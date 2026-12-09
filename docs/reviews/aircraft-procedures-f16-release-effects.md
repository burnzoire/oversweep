# F-16C weapon procedures: what a release does to the jet

## Scope
- CBU-87 and CBU-105: after the single release, the right wing drops; level it with the stick, then trim left to take out the pressure.
- GBU-38 JDAM: the first drop is committed to short of range, with the solution cue falling while the button is held.
- JDAM and Mk-82 CCIP: both bombs gone, so MASTER CAUTION, then STORES CONFIG to CAT I.
- GBU-12: area track corrected from TMS forward to TMS right.

## Sources
Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026): STORES CONFIG switch p. 57; caution light panel pp. 59-60; HOTAS p. 83; TGP track modes pp. 489-490; JDAM employment pp. 639-645; CBU-87 and CBU-97 weights pp. 617-618.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 57; 59-60; 83-87; 489-490; 617-618; 639-645
```

## From the owner's DCS experience
Nathan, 2026-12-09:
- Out of range, holding the release button shows the solution cue and the weapon releases as it comes down the line.
- A single release unbalances the jet noticeably from about 1,000 lb; Mavericks do not need a retrim.
- Releasing all the bombs brings the master caution for the STORES CONFIG switch.

## Judgement calls
- The guide gives the CBU-87 as 950 lb and the CBU-97 as 1,000 lb class: both are treated as heavy enough.
- Lighter single releases (500 lb bombs, Maverick, HARM) get no trim step.
- The JDAM and CCIP jets are taken to carry no external tanks, so CAT I is right once the bombs are gone.

## Illustrative
The 13 degree roll and its rate, one press of trim taking out the stick pressure, and the 10 s cue fall.

## Verification
No DCS build was available: in-simulator verification pending. The JDAM, Mk-82 CCIP, CBU-87 and CBU-105 procedures were walked in full, and the GBU-12 up to the pod track, in the built page with Playwright (slews by cursor input events): no console errors.

## Independent review
A fresh-context agent reviewed `6e549735`. Fixed: the CAT I step showed the gear handle down; a replayed cued release had no solution cue (JSOW too); the STORES CONFIG and hung-store pages were miscited; the boxed X was no longer explained on the first JDAM run; source lists. Note: p. 634 gives TMS forward for area track, which conflicts with p. 490 (short TMS right); the page follows p. 490.

## Aviation SME review
2026-12-09, `1e50e6ea936a2bf1fafd0c77a9eb81e976532a2f`: READY, no blockers. Pages read: 40, 57, 59-60, 83-87, 331-333, 489-491, 551, 617-618, 622, 633-635, 639-650 (pinned PDF). Independent cases: JDAM button down 5.70 NM, outside the 4.5 NM bracket, and release at 4.50 NM. Fixed after the review, with local checks only: the Mk-82 CCIP summary now has the CAT I step, the trim caution says the release is from one wing, and the JSOW findings.
