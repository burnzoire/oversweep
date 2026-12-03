# Aircraft Procedures — F-16C targeting pod (TGP) operation

## Scope
One procedure covering the AN/AAQ-33 pod's own operation, under Systems in the F-16C manual: power and initialization, STBY, the mode menu and standby override, the A-G format, SOI, slewing and Cursor Zero, area, point and inertial track, polarity track, FLIR WHOT and BHOT, the TV camera and picture-in-picture, variable zoom, XR zoom, declutter, the control page (AGC/MGC), the LASR DED page (pod code, LST code, A-G laser mode), laser arm, TRNG ranging, multi-target track, laser spot track, the IR pointer, the mask warning, A-A mode, and putting the pod away. The weapon delivery is the separate GBU-12 procedure.

## Sources
- Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026). No community guide is cited or followed.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 47-48; 83-87; 330-331; 336-337; 341-342; 486-519
```

## Illustrative, not sourced
- The scenario, the depot and every pod picture are modelled in 3D (`tgp-scene.ts` lays out the depot, `outside-views-3d.md`); fields of view follow the guide's p. 492 figures (WIDE 3.6°, NARO 1.0°, TV 0.5°). Ranges, times and the meterstick are illustrative. The variable zoom is shown soft and the processed XR picture sharp.
- The TV picture is the same scene by daylight, in grey (the camera has no colour), black-hot is the infrared picture inverted and compressed, and the PIP is the 0.5° TV picture in the middle half of the NARO one (p. 499 item 26).
- Not drawn in the guide's images, so placed or sized by assumption: the XR indicator box and the flashing/soft picture while XR processes, the situational awareness indicator box, the IR pointer tick marks and the PTR word position, the LST code and LSRCH/DETECT/LTRACK placement and full-screen crosshairs (placed from the p. 513 images), the A-A format (symbology not given), the multi-target squares and circle, the MASK TGP text and TISL box positions on the HUD.
- Not shown in the guide: how OSB 6 selects TV (assumed a full-screen TV picture); the TV fields-of-view words ("TV WIDE", "TV PIP"); the NOT TIMED OUT/IBIT layout (the p. 504 image is small); whether the HUD shows L in TRNG (shown as L); the HUD flashing of MASK TGP (shown steady).
- The mode menu, control page and standby page are placed from the p. 500, 501 and 504 images at the resolution of the PDF.
- Multi-target track adds the second and third target off-screen: the steps show the result, not the slews.
- Laser ranging happens at 7.2 NM, inside the guide's 8 NM limit (p. 510).

## Corrections noted in the GBU-12 procedure
- Area track is TMS right (short); TMS forward (short) is point track and held is area (pp. 490–491). The GBU-12 step "Area track" uses TMS forward briefly. Not changed here.

## Reviews
- Fresh-context aviation SME review pending; not yet requested.
