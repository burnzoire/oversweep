# Aircraft Procedures — F-16C air-to-air refuelling (issue #447)

## Scope
One 21-step procedure under Enroute: the rendezvous radio call and starting fuel, the pre-refuelling checklist (arm switches, CMDS, FCR standby, ECM, TACAN, radar altimeter, AIR REFUEL door, HOT MIC), pre-contact and contact, the AR status lights through contact, transfer, disconnect and recycle, separation, and the post-refuelling checklist with the offload confirmed on the fuel quantity indicator. The flying itself is left to the sim and to the Air-to-Air Refuelling Procedures module.

New shared-panel states: the FCR standby override page (p. 407 figure), the T-ILS DED page in A/A TR and REC on band Y, a CNI page with an air-to-air TACAN range, and a cockpit locator outline for the AUDIO panels.

## Sources
- Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026). Read from a local copy with the hash below. No community guide is cited or followed.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 45; 54; 58; 66-67; 83-84; 160-165; 236-237; 240; 407
```

## Evidence excerpts
- p. 45: RDY "Indicates the aerial refueling door is open and ready"; AR/NWS in the air "indicates that the refueling boom is latched"; DISC: "After a 3-second delay, the system will automatically recycle to ready."
- p. 67: AIR REFUEL OPEN "Opens aerial refueling door, reduces internal tank pressurization and depressurizes external tanks"; below 400 knots "the FLCS gains are set to takeoff/landing configuration".
- p. 66: HOT MIC CIPHER switch "(N/I)"; HOT MIC "Activates direct communication to the ground crew or the boom operator".
- p. 84: "AR Disconnect. When in flight and the AIR REFUEL switch is in the OPEN position, pressing the button manually disconnects the refueling boom".
- p. 161: pre-refueling checklist, steps 1–8; "This should be done 3-5 minutes prior to refueling if equipped with external fuel tanks".
- p. 163: "The left row of lights indicates vertical alignment, and the right row of lights indicates longitudinal alignment. Green lights indicate a slight correction and red lights indicate the aircraft is at the limits".
- p. 164: "the \"AR NWS\" AR Status light illuminates"; the figures show RDY alone at pre-contact (p. 162) and AR NWS alone in contact (p. 164).
- p. 165: breakaway, and post-refueling checklist steps 1–9.
- p. 236: the TACAN mode "may be cycled between REC, T/R, and A/A T/R by momentarily positioning the DCS" switch to SEQ.
- p. 407: OSB 4 OVRD sets the FCR to STBY "throughout any changes to the MMC master mode until OVRD is disabled".

## Illustrative, not sourced
- The scenario, tanker callsign, TACAN channel and band, fuel figures (3,200 to 6,200 lb), their split between fuselage and wing tanks, and the transfer rate (compressed to about 14 seconds).
- SEQ from A/A T/R is taken to give REC, from the order p. 236 lists the modes in.
- The DED title spacing for A/A TR, and the 4.2 NM range on the CNI page (its format follows the p. 236 figure).
- That RDY goes out while AR/NWS is lit is read from the two figures; the text does not say.
- The guide gives no exterior-lighting step for day, so none is made.

## Not covered
- The CMDS control panel is not yet drawn (cockpit catalogue, #290): the step asks the reader to set it in the sim.
- The HUD's DED data display (p. 162 technique) is mentioned, not drawn.
- The tanker, boom and director lights are described, not drawn.
- External tanks; night lighting; probe-and-drogue tankers.

## Verification needed
In a running DCS build: the AR light sequence and the DISC recycle, whether RDY stays lit in contact, the T-ILS page in A/A TR, and the standby override page.

## Reviews
- Fresh-context agent review of the code and claims: no blockers. Fixed: the CNI TACAN field showed a channel in air-to-air mode, the rendezvous gates were merged, the fuel could finish before the transfer step, and the last step closed before its result could be read.
- Fresh-context aviation SME review pending; not yet requested.
