import { getMatch, getTournament } from "./data";

export interface ZoneShot { x: number; y: number; xg: number; pen: boolean; out: string }

export const ZONES = [
  { k: "six", label: "Six-yard box", test: (s: ZoneShot) => s.x >= 114 && s.y >= 30 && s.y <= 50 },
  { k: "box", label: "Rest of the penalty area", test: (s: ZoneShot) => s.x >= 102 && s.y >= 18 && s.y <= 62 && !(s.x >= 114 && s.y >= 30 && s.y <= 50) },
  { k: "outc", label: "Outside the box, central", test: (s: ZoneShot) => !(s.x >= 102 && s.y >= 18 && s.y <= 62) && s.y >= 24 && s.y <= 56 },
  { k: "outw", label: "Outside the box, wide", test: (s: ZoneShot) => !(s.x >= 102 && s.y >= 18 && s.y <= 62) && !(s.y >= 24 && s.y <= 56) },
] as const;

/** Non-penalty shots by zone: counts and xG. */
export function zoneCounts(shots: ZoneShot[]) {
  return ZONES.map((z) => {
    const ss = shots.filter((s) => !s.pen && z.test(s));
    return { k: z.k, label: z.label, n: ss.length, xg: ss.reduce((a, s) => a + s.xg, 0), goals: ss.filter((s) => s.out === "Goal").length };
  });
}

let _avg: { k: string; perGame: number; xgPerGame: number }[] | undefined;
/** Tournament-average shots faced per team per game, by zone (every team-match counts once). */
export function zoneAverages() {
  if (_avg) return _avg;
  const ms = getTournament().matches;
  const tot = ZONES.map(() => ({ n: 0, xg: 0 }));
  for (const m of ms) {
    const shots = getMatch(m.id).shots;
    ZONES.forEach((z, i) => {
      const ss = shots.filter((s) => !s.pen && z.test(s));
      tot[i].n += ss.length; tot[i].xg += ss.reduce((a, s) => a + s.xg, 0);
    });
  }
  const games = ms.length * 2;
  return (_avg = ZONES.map((z, i) => ({ k: z.k, perGame: tot[i].n / games, xgPerGame: tot[i].xg / games })));
}
