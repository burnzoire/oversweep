# Aircraft Procedures — F-16C air-to-air refuelling (issue #447), CMDS control panel (issue #353)

## Scope
One 22-step procedure under Systems → Fuel management (it was first under Enroute, then under Engine and fuel management; both groups are gone): the rendezvous radio call and starting fuel, the pre-refuelling checklist (arm switches, CMDS, FCR standby, ECM, TACAN, radar altimeter, AIR REFUEL door, HOT MIC), pre-contact and contact, the AR status lights through contact, transfer, disconnect and recycle, separation, and the post-refuelling checklist with the offload confirmed on the fuel quantity indicator and the CMDS mode set back. The flying itself is left to the sim and to the Air-to-Air Refuelling Procedures module; the flying steps show the tanker.

New cockpit panel: the CMDS control panel (left auxiliary console), traced from the p. 697 image with every control modelled and its status and quantity windows lit in the sim's green.

New view: a KC-135R drawn in 3D (three.js, loaded only on this page) from plain untextured solids with shadows, seen from the receiver's cockpit at the rendezvous, pre-contact, approach, contact, disconnect and backed-away positions. While the fuel is transferring (on the shared player: play, pause, replay and drag through) the jet drifts a little about the contact position and the boom pitches, swings and telescopes to follow it, with the director lights and the key showing the correction; the drift is illustrative, not a model of the jet or the tanker. After the disconnect the jet holds under the tanker while the boom retracts and rises, and backs away to pre-contact in the next step. With reduced motion the jet holds still. It carries the flying boom with its ruddevators and telescope bands, the director lights (vertical arrows D to U on the left, longitudinal dashes F to A on the right), the yellow lateral centre line stripe, low-visibility titles and national insignia, and the beacon and navigation lights. The director lights are repeated as a key in the view's corner, drawn as the guide draws them.

New shared-panel states: the FCR standby override page (p. 407 figure), the T-ILS DED page in A/A TR and REC on band Y, a CNI page with an air-to-air TACAN range, and a cockpit locator outline for the AUDIO panels.

## Sources
- Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026). Read from a local copy with the hash below. No community guide is cited or followed.
- US Air Force, KC-135 Stratotanker fact sheet (af.mil): the tanker's overall length, span and height, and its F108 (CFM56) engines, for the 3D view only. The SME review could not load the page (HTTP 403), so these figures were checked against commonly published values instead; they affect no procedural claim.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 45; 54-55; 58; 66-67; 75; 83-84; 160-165; 236-237; 240; 407; 697-699; 706
```

## Evidence excerpts
- p. 45: RDY "Indicates the aerial refueling door is open and ready"; AR/NWS in the air "indicates that the refueling boom is latched"; DISC: "After a 3-second delay, the system will automatically recycle to ready."
- p. 67: AIR REFUEL OPEN "Opens aerial refueling door, reduces internal tank pressurization and depressurizes external tanks"; below 400 knots "the FLCS gains are set to takeoff/landing configuration".
- p. 75: RDR ALT switch STBY "The radar altimeter is powered on but will not transmit".
- p. 706: ECM power switch STBY: the pod is powered and warms up but does not transmit.
- p. 66: HOT MIC CIPHER switch "(N/I)"; HOT MIC "Activates direct communication to the ground crew or the boom operator".
- p. 84: "AR Disconnect. When in flight and the AIR REFUEL switch is in the OPEN position, pressing the button manually disconnects the refueling boom".
- p. 161: pre-refueling checklist, steps 1–8; "This should be done 3-5 minutes prior to refueling if equipped with external fuel tanks".
- p. 163: "The left row of lights indicates vertical alignment, and the right row of lights indicates longitudinal alignment. Green lights indicate a slight correction and red lights indicate the aircraft is at the limits".
- p. 164: "the \"AR NWS\" AR Status light illuminates"; the figures show RDY alone at pre-contact (p. 162) and AR NWS alone in contact (p. 164).
- p. 165: breakaway, and post-refueling checklist steps 1–9.
- p. 236: the TACAN mode "may be cycled between REC, T/R, and A/A T/R by momentarily positioning the DCS" switch to SEQ.
- p. 55: the CMDS control panel sits on the left auxiliary console, between the landing gear and HMCS panels.
- p. 163: the director lights figure: the left row D, red and green down arrows, a centre bar, green and red up arrows, U; the right row F, red, green, centre, green and red dashes, A. "Continue to move forward slowly, maintaining lateral alignment with the yellow stripe".
- pp. 162, 164: the cockpit views at pre-contact and contact (tanker above, the boom out of sight overhead in contact; USAF under the left wing).
- pp. 697–699: CMDS panel controls; STBY "The CMDS is powered but dispensing is not enabled, except for jettison using the JETT switch"; the quantity of each type shows "When set to the ON position".
- p. 407: OSB 4 OVRD sets the FCR to STBY "throughout any changes to the MMC master mode until OVRD is disabled".

## Illustrative, not sourced
- The scenario, tanker callsign, TACAN channel and band, fuel figures (3,200 to 6,200 lb), their split between fuselage and wing tanks, and the transfer rate (compressed to about 14 seconds).
- SEQ from A/A T/R is taken to give REC, from the order p. 236 lists the modes in.
- The DED title spacing for A/A TR, and the 4.2 NM range on the CNI page (its format follows the p. 236 figure).
- That RDY goes out while AR/NWS is lit is read from the two figures; the text does not say.
- The guide gives no exterior-lighting step for day, so none is made.
- That the boom operator normally disconnects once the offload is aboard or the tanks are full (disconnect step caution): general tanker practice, added at the SME review's suggestion; the guide gives the missile step button for ending early (p. 164).
- The CMDS starting at AUTO, its return to AUTO ("As required", p. 165 step 9), and chaff and flares at 60 each (the p. 697 figure's counts).
- The tanker's shape: overall dimensions follow the USAF KC-135 Stratotanker fact sheet (length 136 ft 3 in, span 130 ft 10 in, height 41 ft 8 in); fuselage, wing, tail, nacelle, pylon and boom shapes are modelled by eye from the guide's figures. Camera positions for each view, the boom angle (30°) and telescope extension, and which director light each step lights (up and forward on the approach, as the p. 163 figure shows; centred in contact) are illustrative.

## Not covered
- The HUD's DED data display (p. 162 technique) is mentioned, not drawn.
- The tanker does not respond to the reader's flying: each step shows a set position, with a scripted drift during the transfer. The F-16's own canopy and HUD are not drawn in the tanker view.
- External tanks; night lighting; probe-and-drogue tankers.

## Verification needed
In a running DCS build: the CMDS GO and quantity windows at STBY, the AR light sequence and the DISC recycle, whether RDY stays lit in contact, the T-ILS page in A/A TR, and the standby override page.

## Reviews
- Fresh-context agent review of the code and claims: no blockers. Fixed: the CNI TACAN field showed a channel in air-to-air mode, the rendezvous gates were merged, the fuel could finish before the transfer step, and the last step closed before its result could be read.
- Fresh-context agent review of the CMDS panel, tanker view and procedure changes: no blockers. Fixed: two panels pinned over each other on phones when the tanker shares the row, the ECM jamming condition in the CMDS step (XMIT 1 or 2, deception jamming against a lock), the camera jumping when a step changes mid-move, idle redraws with reduced motion, an unused dispose method, and comment clean-ups. Noted: three.js loads with the page, since the first step shows the tanker; it is still loaded only by this procedure.
- Fresh-context aviation SME review at a4d1c196: READY, no blockers. Applied its suggestions: the boom operator's normal disconnect in the disconnect caution, pp. 75 and 706 cited for RDR ALT and ECM standby, a stray comma in the intro, and a note that the KC-135 fact sheet could not be loaded. Two inferred readings (REC after A/A T/R; RDY out in contact) stay listed above for checking in DCS.
