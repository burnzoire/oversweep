/**
 * Cockpit locator: where each panel sits in the jet.
 *
 * Each region is one line drawing (a PNG in `public/`). Panel outlines are
 * pixels from the drawing's top left, drawn in an SVG overlay whose viewBox is
 * `0 0 width height`. The seated view has its own pixel box; a region's
 * `overview` is its outline there (empty until calibrated).
 */
export type Point = [number, number];

export interface LocatorRegion {
  id: string;
  title: string;
  /** Path under the site root. */
  image: string;
  width: number;
  height: number;
  overview: Point[];
}

export interface LocatorPanel {
  region: string;
  outline: Point[];
  /** Shown under the panel name when the panel's catalogue area is not specific enough. */
  where?: string;
}

export interface CockpitLocator {
  airframe: string;
  seated: { image: string; width: number; height: number; alt: string };
  regions: LocatorRegion[];
  /** Keyed by catalogue panel id. Panels not listed have no calibrated outline yet. */
  panels: Record<string, LocatorPanel>;
}
