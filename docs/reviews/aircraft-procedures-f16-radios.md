# F-16C radios procedures: evidence

Issue #504. Three procedures: `radio-tuning`, `radio-presets`, `radio-backup`.

## Source

Eagle Dynamics, DCS F-16C Viper Early Access Guide (EN, 16 August 2026), pp. 65–66, 89,
103–104, 251–263. Page citations are on each step.

```review-sources
source: https://www.digitalcombatsimulator.com/upload/iblock/e78/33zl8132hi71d3tv0194vvkzpzl3mrr6/DCS%20F-16C%20Early%20Access%20Guide%20EN.pdf
sha256: b26f89b715cd130f82798a2e8973a1b7dd52b4366007feb4c7a29677f248e7c5
pages: 65-66; 89; 103-104; 251-263
```

## Not checked in DCS

Nothing here has been flown in the simulator. No DCS build is claimed.

## Assumed or inferred

The guide does not show or state these:

- One DCS switch movement down takes the CNI increment/decrement symbol from STPT to UHF
  (p. 103 gives only "previous" and "next" data field).
- Two movements down take the UHF page asterisks from the entry field to the preset
  frequency, by way of the preset number (p. 258 gives only "up/down").
- The CNI page's frequency in GUARD, and the preset number it shows in BACK UP.
- Reopening the UHF page after editing a preset still shows that preset.
- Where the channel number sits on the UHF page once a preset is tuned, and that the entry field
  repeats it (p. 253 says the page shows the channel, but has no figure of it).
- How typed digits are drawn before ENTR, apart from the one partial entry on p. 258.
- The backup frequency display keeps the manual knobs' frequency in PRESET and GRD, and
  shows the tuned frequency only while STATUS is held (read from pp. 260–261).
- The CHAN display is blank in GRD (p. 260 covers only PRESET and MNL).
- SQL after GD returns the radio to its earlier preset or frequency (pp. 65–66 describe only
  what GD tunes).

Channel assignments and frequencies are made up, except 243.0 and 121.5 MHz.

## Not covered

Encryption, frequency hopping and datalink over the radios are not implemented in DCS
(p. 251). TONE, VOL and receiver bandwidth have no function.

## Fix made on the way

The backup UHF panel's LED windows were drawn at half the size of their digits, so the top
and bottom segments fell outside them (also on the panel's cockpit page).
