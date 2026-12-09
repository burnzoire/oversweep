# Aircraft Procedures — F-16C emergency stores jettison

## Scope
One procedure under Weapons and tactics → Air-to-ground weapons → Ordnance jettison → Emergency stores jettison (issue 489): finding the EMER STORES JETTISON button, the one-second hold, the E-J page and JETT on the HUD, what goes and what stays, and the return to the previous master mode. Selective jettison (issue 488) is a separate article.

New shared-panel piece: the SMS Emergency Jettison page (`mfd-sms-ej.ts`). The landing gear panel and its button already existed.

## Sources
- Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026): MISC panel p. 47; EMER STORES JETTISON button and GND JETT ENABLE p. 55; master modes p. 99; Emergency Jettison mode pp. 328–330; SMS Emergency Jettison page p. 372.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 47; 55; 99; 328-330; 372
```

- No community guide is cited or followed.

## Evidence excerpts
- p. 55: "When pressed for one full second, this button will apply power to the Stores Management System (SMS) and initiate a jettison sequence of all external fuel tanks, carted suspension racks, and free fall ordnance loaded on stations 3 through 7. Air-to-air missiles will not be jettisoned, nor their missile launchers. There is no requirement for the aircraft to be armed." On the ground with weight on wheels the GND JETT ENABLE switch is required.
- p. 330: Emergency Jettison mode is entered by pressing and holding the button, "which will override all other master modes"; releasing it sets the master mode back to the previous selection.
- p. 372: "JETT" shows in the HUD master mode status; the page lists only stores that can be and have been jettisoned (external fuel tanks, air-to-ground weapons and racks); air-to-air missiles, their rails and ECM/travel pods are not displayed.

## What the sources give and what they do not
- The guide gives no time the sequence takes, no order the stores leave in, and no safe-to-jettison envelope (speed, g, attitude, overflown ground). None is taught.
- The page figure shows every count at 0, so it is taken as the page after the sequence. What it shows before, or while stores are leaving, is not documented.
- The guide says the page appears when the button is pressed; the procedure shows it once the full second is held, because that is when the sequence starts.
- The SMS page the left MFD returns to is not documented, so it returns to its earlier format (blank here).

## Illustrative, not sourced
- The 15,000 ft, 420 knot level flight, the heading and the reason for jettisoning.
- The loadout: two 370-gallon tanks, a TER with GBU-12 and a BRU with GBU-38 as the guide's figure lists them, with the stations of the TER and BRU not stated. Air-to-air missiles on the wingtips are assumed.
- The page layout is placed from the figure by eye and was not overlaid against it.
- The step order: the reader lets go of the button to confirm the second step, so the return to NAV is shown as a check afterwards rather than at the moment of release.

## Reviews
- Not yet reviewed. Nothing was checked in DCS.
