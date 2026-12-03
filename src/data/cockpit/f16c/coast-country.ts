/**
 * The country round Batumi's runway 13 as the recoveries see it: mountains inland, a coast highway with two roads off
 * it up the valleys, a town and a village. It is generic, not mapped. `scripts/three/hud-worlds.ts` draws it.
 *
 * Runway frame: u feet along runway 13 from its start, v feet right of the centreline. Coast frame: n feet north along
 * the coast, e feet inland from it.
 */
export type P = [number, number];

export const fromCoast = ([n, e]: P): P => [-1500 - 0.656 * n + 0.755 * e, -0.755 * n - 0.656 * e];

/** Roads in the coast frame: the highway along the coast, passing beyond the runway's far end, and two inland. */
export const HIGHWAYS: P[][] = [
  [[-150000, 9800], [-60000, 11200], [-25000, 9300], [-8000, 10000], [4000, 9700], [14000, 8200], [26000, 6800], [50000, 5500], [90000, 8000], [150000, 9000]],
  [[14000, 8200], [18000, 16000], [24000, 28000], [30000, 45000], [33000, 70000], [45000, 105000]],
  [[-25000, 9300], [-27000, 18000], [-33000, 29000], [-37000, 44000], [-52000, 66000]],
];

/** Clusters of houses: centre and half-size in the coast frame. */
export const TOWNS: { at: P; north: number; inland: number; houses: number }[] = [
  { at: [20000, 7000], north: 7500, inland: 4500, houses: 520 },
  { at: [-19000, 15500], north: 3200, inland: 2800, houses: 170 },
];

const smooth = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };

export const offRoad = (n: number, e: number) => Math.min(...HIGHWAYS.flatMap(line => line.slice(1).map((b, i) => {
  const a = line[i], dn = b[0] - a[0], de = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((n - a[0]) * dn + (e - a[1]) * de) / (dn * dn + de * de)));
  return Math.hypot(n - a[0] - t * dn, e - a[1] - t * de);
})));

/** The ground's height, feet: flat along the coast and the roads, rising to ridges inland. */
export function height(n: number, e: number) {
  const rise = smooth((e - 17000) / 32000);
  if (!rise) return 0;
  const ridges = 0.4 * Math.sin(n / 9000 + e / 21000) + 0.3 * Math.sin(n / 4300 - e / 7600 + 1.7) + 0.3 * Math.sin(n / 17500 + e / 12500 + 4);
  const peak = 2600 + 3600 * smooth((e - 55000) / 90000);
  return rise * smooth((offRoad(n, e) - 1800) / 9000) * peak * (0.62 + 0.55 * ridges);
}

/** Points scattered through a town, thicker toward its middle. */
export function townPoints(town: (typeof TOWNS)[number], count: number, rand: () => number): P[] {
  return Array.from({ length: count }, () => {
    const r = rand() ** 0.8, a = rand() * 2 * Math.PI;
    return fromCoast([town.at[0] + r * town.north * Math.cos(a), town.at[1] + r * town.inland * Math.sin(a)]);
  });
}

/** Points every `gap` feet along a road. */
export const along = (line: P[], gap: number): P[] => line.slice(1).flatMap((b, i) => {
  const a = line[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return Array.from({ length: Math.floor(len / gap) }, (_, k): P => fromCoast([a[0] + ((b[0] - a[0]) * k * gap) / len, a[1] + ((b[1] - a[1]) * k * gap) / len]));
});
