# Outside views in 3D (F-16C procedures)

Everything the F-16C procedures show through a viewport is modelled in 3D in the untextured style of the air-refuelling tanker: the country behind the HUD (unguided bombs, takeoff, HUD markpoint), the AIM-120 bandit, the targeting pod pictures and the Maverick seeker video. Panels and symbology stay 2D. This replaces the SVG projections and the Maverick and runway picture files.

## How it works
- Data modules keep layouts and emit world slots (`data/cockpit/world.ts`). `scripts/world-slots.ts` renders the slots in view with one shared WebGL context; three.js loads only when a view is shown. Without WebGL a slot reads "3D view unavailable".
- HUD worlds use a flat perspective projection; the symbology positions were changed to match it (tangents rather than angles).

## Illustrative, not sourced
- All scenery, layouts and vehicle shapes. Vehicle dimensions between the published overall sizes are drawn by eye.
- Vehicles are enlarged where they could not otherwise be made out: 2.5 times behind the HUD and in the TV seeker, 1.4 times in the infrared seeker and pod stills (2 for the steerpoint still's car), 1 in the pod's depot; air defence sites 2.8 (SA-6) and 4.5 (SA-11); the falling bomb and a distant aircraft have a minimum drawn size.
- The infrared brickworks and tank scenes are approached on a 035° track so that buildings show two sides.
- Infrared brightness is by part, not a thermal model.
- The air defence and steerpoint pod stills are drawn far narrower than the field of view their format reads (about 0.5 to 0.6 degrees across the glass against WIDE 3.6), so their metersticks do not match the picture; the runway navigation preview is about 22 degrees across.

## Independent review
A fresh-context agent review of the code (read-only, no visual checks) raised nine points. Fixed: the depot picture's edge could be slewed into view; translucent ground layers thinned the picture's alpha; a lost WebGL context cached blank pictures; one failed picture disabled every view; the target locator line read the flat projection's stretched angle; the markpoint diamond sat off its landmark; the picture-in-picture could stand in for the main picture; identical bandit pictures were redrawn; a stale document reference. Not changed: world slots have no description of their own (the panel drawings carry the labels), and the failure text sits inside the drawing. The context-loss path has not been reproduced in a browser.

## Known limits
- The pod's north arrow is fixed, while the modelled views look along different tracks.
- At their true range and field of view, targets in the infrared Maverick seeker are small.
- In the pop-up's roll-in the steering line follows the target's lateral position on the glass and is pinned near its edge while the jet is rolled. This predates the 3D views; how the jet's line behaves in a roll has not been checked against the guide.
