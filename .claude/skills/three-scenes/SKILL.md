---
name: three-scenes
description: Build or revise a 3D scene for an Oversweep page (an aircraft, tanker, ship or other outside view) with three.js, in the site's untextured style, wired to the procedure player and the page's accessibility and reduced-motion rules.
---

# 3D scenes (three.js)

Worked example: the KC-135R tanker, `src/scripts/tanker-3d.ts`, shown by the
F-16C air-refuelling procedure (`src/scripts/procedure-refuel.ts`). Read it
before starting; reuse its helpers rather than writing new ones, and move a
helper into a shared module once a second scene needs it.

## When to use 3D

Use a 3D scene when the reader has to judge position, angle or motion from
outside the cockpit (a tanker's boom and director lights, a ship's deck, a
formation lead). Panels and display symbology are drawn as on a page (2D
SVG line art, cockpit-panels skill); anything seen in a viewport (out of
the window, behind the HUD, a camera or seeker picture) is 3D with true
perspective. `three` is a pinned dependency, lazy-loaded: never pull it into
pages that don't show a view.

## Views inside cockpit drawings

- A data module keeps the layout and emits a world slot (`worldSlot` in
  `data/cockpit/world.ts`); `scripts/world-slots.ts` renders visible slots
  with one shared WebGL context (`scripts/three/world-renderer.ts`). Add a
  scene there rather than a second renderer or a picture file.
- Shared parts: `scripts/three/kit.ts`, `scenery.ts`, `looks.ts`, `models.ts`.
- Use the sensor's real range and field of view, the same for every sensor
  looking at one scene. Do not move the camera closer to make a thing show.
- Pod and seeker pictures have no colour. A digital zoom only enlarges.
- Give perspective something to show: view a site off the axes of its
  buildings and roads, run roads to the horizon, lay fields in uneven strips.
- Trees line a road on both sides or stand clear of it (`offRoads`), never
  on it.

## Subject and sources

- Get the subject right first: the exact type and variant the procedure
  uses (Nathan corrected a KC-130 to the KC-135 for the F-16's boom).
- Overall dimensions come from official or military publications (e.g. the
  USAF fact sheet), never community models or guides. Shapes between those
  dimensions are drawn by eye; say so in the file's header comment and list
  the published numbers used.
- Markings, lights and anything the procedure relies on (director lights,
  stripes, beacons) follow the official sim guide's description and figures,
  cited by page in the review doc.
- Document the axes and units in the header: metres, x forward, y up, z to
  the right wing, origin at the nose.

## Look (Nathan: "untextured please, I prefer the style")

- **No textures or images.** Solids are `MeshStandardMaterial`
  (`roughness 0.75`, `metalness 0.05`) in a small named palette:
  body `0xc4c8cd`, dark parts `0x2a2d31`, markings `0x5a5f66`, glass
  `0x1a1d22` (roughness 0.3). Colour only where the real part is painted to
  warn or guide (the yellow `0xe0b021` stripe, red and green lights).
- **Outlines:** every solid gets `EdgesGeometry(g, 28)` drawn with
  `LineBasicMaterial({ color: 0x1d1f22, opacity: 0.55, transparent })`,
  which gives the line-drawing look shared with the 2D panels. Skip
  outlines on small or curved detail where they turn to noise.
- **Lights** (navigation, beacons, director cells) are
  `MeshBasicMaterial` so they read as lit whatever the shading; a dark cell
  is its colour at 18 %.
- **Lettering and insignia** are geometry: the stroke-font `lettering()` and
  `ShapeGeometry` insignia, laid on the skin with `polygonOffset` so they
  don't z-fight. Decals on curved or angled surfaces must be placed on the
  surface (`onWing`, `skin()`), not floated above it.
- **Sky and light rig:** background and fog `0xe6edf3` (fog 300 to 1400 m),
  `HemisphereLight(0xf4f8ff, 0xb5b8b0, 2.2)` and a `DirectionalLight` of 2.2
  from above and to one side, casting shadows. Shadows: `PCFShadowMap`
  (three 0.187 dropped `PCFSoftShadowMap` and warns), map 2048, bias
  -0.0004, the shadow camera fitted tightly round the subject.
- Pixel ratio capped at 2; antialias on.

## Geometry

- Build fuselages from a radius-and-centre-line profile (`radius(s)`,
  `centre(s)`) and `skin()`; wings and tails by lofting NACA sections
  (`aerofoil`, `section`, `loft`); mirror the other side (`mirrored`).
- Custom `BufferGeometry` must wind outward or it renders inside out and
  hides what lies behind it (the belly stripe vanished until the skin
  patches and fin sections were re-wound). Check from both sides.
- Moving parts are nested `Group`s pivoting at the real hinge (boom: outer
  tube, ruddevators, then an `inner` telescoping group).

## Views and motion

- A scene exposes a small API (`set(state)`, `at(seconds)`), not its
  internals. Each step maps to a named pose: camera eye, look point and fov,
  plus part positions. `set` eases between poses over 1.6 s, starting from
  wherever the camera and parts are now, so nothing jumps.
- **Frame each pose on what the step is about.** Check every pose in the
  browser: the boom went out of frame overhead at contact until the look
  point was raised.
- **Timed motion runs on the procedure player**, like every other timed
  sequence (play, pause, replay, drag bar under the panels): the player's
  clock calls `at(seconds)`, so pausing freezes the scene with the cockpit
  indications and dragging moves them together. The scene never runs its
  own endless loop; only the short pose moves use `requestAnimationFrame`.
  Ambient motion builds up from nothing (the drift settles in over 2.5 s)
  and only starts in the step where it belongs (the drift is in the fuel
  transfer, not at contact).
- Anything the scene shows that the reader must read (director lights) is
  also reported out (`onLights`) and drawn as a 2D key over the view.
- Blinking lights (beacons) stop with reduced motion and when the view is
  hidden.

## Page wiring and accessibility

- Load with a dynamic `import()` when the first step that needs the scene
  is shown; on failure (no WebGL) add `no-3d` to the view, which shows the
  aria-label text instead.
- The view is `role="img"` with an `aria-label` per pose that says what the
  reader would see. Don't name lights that are changing in the label.
- Reduced motion: poses snap, ambient motion is off and the player starts
  at the end.
- Render only when the view is visible (`document.hidden`, `offsetParent`).
- No maturity labels or "not real" copy on or around the scene.

## Checks

- `tsc --noEmit`, the build, and the procedure tests.
- Walk every step that shows the scene in the browser at desktop and phone
  widths; take screenshots of each pose for the PR (pr-screenshots branch).
- Play, pause, drag and replay any timed step; check with reduced motion.
- A fresh-context review of the scene code (sign conventions, Euler order,
  loops left running, state when stepping back), as for any substantive code.
