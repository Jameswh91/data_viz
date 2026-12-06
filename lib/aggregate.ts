import { getExtras, getTournament } from "./data";
import type { Corner } from "./types";

const N = 96;

/** Sum extras across every match a team played. */
export function teamExtras(team: string) {
  const matches = getTournament().matches.filter((m) => m.home === team || m.away === team);
  const press = new Array(N).fill(0), wins = new Array(N).fill(0);
  const corners: (Corner & { match: number; opp: string })[] = [];
  const ppda: number[] = [];
  for (const m of matches) {
    const x = getExtras(m.id);
    x.press[team].forEach((v, i) => (press[i] += v));
    x.wins[team].forEach((v, i) => (wins[i] += v));
    if (x.ppda[team] != null) ppda.push(x.ppda[team]!);
    for (const c of x.corners) if (c.team === team) corners.push({ ...c, match: m.id, opp: m.home === team ? m.away : m.home });
  }
  return { n: matches.length, press, wins, corners, ppda: ppda.length ? ppda.reduce((a, b) => a + b, 0) / ppda.length : null };
}

export function allPpda() {
  const t = getTournament();
  return t.teams.map((tm) => ({ name: tm.name, champion: tm.champion, ppda: teamExtras(tm.name).ppda }))
    .filter((x): x is { name: string; champion: boolean; ppda: number } => x.ppda != null);
}
