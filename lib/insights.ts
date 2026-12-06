import { surname } from "./format";
import type { PlayerRow, PositionsFile } from "./types";

/**
 * Computed editorial opening for a player page: the tournament total in which the player ranks highest
 * (top three only). Nothing is hand-written per player, so every claim is derived from players.json.
 */
interface Def { k: keyof PlayerRow & string; label: string; dp: number; pct?: string }
// Order is the tie-break when a player is top-three in several totals: the most storyline-worthy first.
const DEFS: Def[] = [
  { k: "xa", label: "expected assists", dp: 2, pct: "xa" },
  { k: "goals", label: "goals", dp: 0 },
  { k: "assists", label: "assists", dp: 0 },
  { k: "xg", label: "expected goals", dp: 2, pct: "npxg" },
  { k: "key_passes", label: "key passes", dp: 0, pct: "key_passes" },
  { k: "prog_carries", label: "progressive carries", dp: 0, pct: "prog_carries" },
  { k: "dribbles", label: "dribbles won", dp: 0, pct: "dribbles" },
  { k: "shots", label: "shots", dp: 0, pct: "shots" },
  { k: "prog_passes", label: "progressive passes", dp: 0, pct: "prog_passes" },
  { k: "recoveries", label: "ball recoveries", dp: 0 },
  { k: "tackles", label: "tackles won", dp: 0 },
  { k: "interceptions", label: "interceptions", dp: 0 },
  { k: "def_actions", label: "defensive actions", dp: 0 },
  { k: "pressures", label: "pressures", dp: 0, pct: "pressures" },
];

export interface InsightRow { id: number; name: string; code: string; v: number; subject: boolean }
export interface Insight {
  metric: string; label: string; dp: number; rank: number; tied: boolean;
  headline: string; evidence: string; note: string;
  rows: InsightRow[];
  /** The player the subject is compared with: the one just below a leader, else the one just above. */
  ref: { name: string; v: number; ahead: boolean } | null;
}

const ORD = ["", "first", "second", "third"];

export function playerInsight(p: PlayerRow, all: PlayerRow[], posFile: PositionsFile, grpLabel: string): Insight | null {
  if (p.grp === "GK") return null;
  const pool = all.filter((x) => x.grp !== "GK");
  const S = surname(p.name);
  let best: { d: Def; pos: number; rank: number; tied: boolean } | null = null;
  for (const d of DEFS) {
    const v = p[d.k] as number;
    if (!(v > 0)) continue;
    const rank = 1 + pool.filter((x) => (x[d.k] as number) > v).length;
    const equal = pool.filter((x) => (x[d.k] as number) === v).length;
    const pos = rank + equal - 1; // worst place the player could be given ties
    if (pos > 3) continue;
    if (!best || rank < best.rank) best = { d, pos, rank, tied: equal > 1 };
  }
  if (!best) return null;
  const { d, rank, tied } = best;
  const v = p[d.k] as number;
  const f = (n: number) => n.toFixed(d.dp);
  const sorted = [...pool].sort((a, b) => (b[d.k] as number) - (a[d.k] as number) || a.min - b.min).slice(0, 6);
  const rows: InsightRow[] = sorted.map((x) => ({ id: x.id, name: x.name, code: x.code, v: x[d.k] as number, subject: x.id === p.id }));
  if (!rows.some((r) => r.subject)) rows.push({ id: p.id, name: p.name, code: p.code, v, subject: true });
  const i = rows.findIndex((r) => r.subject);
  const ref = rank === 1 ? (rows[i + 1] ? { r: rows[i + 1], ahead: true } : null) : (rows[i - 1] ? { r: rows[i - 1], ahead: false } : null);

  const headline = rank === 1 && !tied ? `${S} led the tournament in ${d.label}.`
    : rank === 1 ? `${S} shared the tournament lead in ${d.label}.`
    : `${S} ranked ${ORD[rank]} at the tournament for ${d.label}.`;
  const evidence = d.k === "xa"
    ? `${S}’s passes created ${f(v)} xG of shooting chances, alongside ${p.assists} recorded assist${p.assists === 1 ? "" : "s"}.`
    : d.k === "goals" ? `${f(v)} goals from ${p.xg.toFixed(2)} xG across ${p.shots} shots.`
    : d.k === "assists" ? `${f(v)} assists from ${p.xa.toFixed(2)} expected assists.`
    : d.k === "xg" ? `${f(v)} xG from ${p.shots} shots; ${p.goals} ${p.goals === 1 ? "goal" : "goals"} scored.`
    : `${f(v)} ${d.label} in ${p.min} minutes.`;
  const pct = d.pct ? posFile.players[String(p.id)]?.pct?.[d.pct] : undefined;
  const note = `Tournament totals over ${p.min} minutes, so they reward playing time.${pct != null ? ` Per 90 minutes, the percentile among ${grpLabel.toLowerCase()} is ${pct}.` : ""} Chosen automatically: the total where the player ranks highest, among ${DEFS.length} measures, if that is top three.`;
  return { metric: d.k, label: d.label, dp: d.dp, rank, tied, headline, evidence, note, rows, ref: ref ? { name: ref.r.name, v: ref.r.v, ahead: ref.ahead } : null };
}
