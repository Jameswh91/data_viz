"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { useSort } from "./useSort";
import { useTip } from "./Tip";
import { placeLabels } from "@/lib/labels";
import { signed } from "@/lib/format";
import type { PlayerRow } from "@/lib/types";

const GROUPS = ["All", "FW", "MF", "DF", "GK"] as const;
const COLS = [
  { k: "min", l: "Min" }, { k: "goals", l: "G" }, { k: "xg", l: "xG" }, { k: "diff", l: "G−xG" }, { k: "shots", l: "Sh" },
  { k: "assists", l: "A" }, { k: "xa", l: "xA" }, { k: "prog_passes", l: "Prog P" }, { k: "prog_carries", l: "Prog C" }, { k: "def_actions", l: "Def" },
];
const get = (p: PlayerRow, k: string): number | string => {
  if (k === "name") return p.name; if (k === "team") return p.team; if (k === "diff") return p.goals - p.xg;
  return (p as unknown as Record<string, number>)[k];
};

export default function PlayersExplorer({ players }: { players: PlayerRow[] }) {
  const [grp, setGrp] = useState<(typeof GROUPS)[number]>("All");
  const [q, setQ] = useState("");
  const [team, setTeam] = useState("");
  const teams = useMemo(() => [...new Set(players.map((p) => p.team))].sort(), [players]);
  const rows = useMemo(() => players.filter((p) =>
    (grp === "All" || p.grp === grp) && (!team || p.team === team) && (!q || p.name.toLowerCase().includes(q.toLowerCase()) || p.full.toLowerCase().includes(q.toLowerCase()))),
  [players, grp, team, q]);
  const { sorted, toggle, aria } = useSort(rows, { key: "xg", dir: -1 }, get);
  const [limit, setLimit] = useState(25);
  const th = (k: string, l: string, left = false) => (
    <th key={k} className={left ? "l" : undefined} aria-sort={aria(k)}><button onClick={() => toggle(k, left ? 1 : -1)}>{l}{aria(k) ? (aria(k) === "ascending" ? " ↑" : " ↓") : ""}</button></th>
  );
  return (
    <>
      <div className="section split" style={{ marginTop: 32 }}>
        <div className="fig">
          <h3 className="fig-title">Finishing vs expectation</h3>
          <p className="fig-sub">Players with 1.0+ xG. On the line = scored what the chances warranted. Click a player to open.</p>
          <GoalsVsXg players={players} />
        </div>
        <div className="fig">
          <h3 className="fig-title">Top creators</h3>
          <p className="fig-sub">Expected assists (xA): the xG of shots a player’s passes set up.</p>
          <Bars rows={[...players].sort((a, b) => b.xa - a.xa).slice(0, 10)} />
        </div>
      </div>

      <div className="section">
        <div className="section-head"><div><h2>All players</h2><p>{players.length} players who featured. Sort any column.</p></div></div>
        <div className="controls">
          <div className="seg" role="group" aria-label="Position">
            {GROUPS.map((g) => <button key={g} aria-pressed={grp === g} onClick={() => { setGrp(g); setLimit(25); }}>{g}</button>)}
          </div>
          <select className="input" aria-label="Team" value={team} onChange={(e) => { setTeam(e.target.value); setLimit(25); }}>
            <option value="">All teams</option>{teams.map((t) => <option key={t}>{t}</option>)}
          </select>
          <input className="input" type="search" placeholder="Search player…" aria-label="Search players" value={q} onChange={(e) => { setQ(e.target.value); setLimit(25); }} />
          <span className="muted num" style={{ fontSize: 12 }}>{rows.length} players</span>
        </div>
        <div className="card" style={{ padding: 8 }}>
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr>{th("name", "Player", true)}{th("team", "Team", true)}<th className="l">Pos</th>{COLS.map((c) => th(c.k, c.l))}</tr></thead>
            <tbody>{sorted.slice(0, limit).map((p) => (
              <tr key={p.id}>
                <td className="strong"><Link href={`/players/${p.id}`}>{p.name}</Link></td>
                <td className="l muted">{p.code}</td><td className="l muted">{p.grp}</td>
                <td>{p.min}</td><td className="strong">{p.goals}</td><td>{p.xg.toFixed(2)}</td><td>{signed(p.goals - p.xg, 2)}</td><td>{p.shots}</td>
                <td>{p.assists}</td><td>{p.xa.toFixed(2)}</td><td>{p.prog_passes}</td><td>{p.prog_carries}</td><td>{p.def_actions}</td>
              </tr>))}
            </tbody>
          </table></div>
        </div>
        {limit < sorted.length && <div style={{ textAlign: "center", marginTop: 16 }}><button className="input" style={{ cursor: "pointer" }} onClick={() => setLimit(limit + 50)}>Show more ({sorted.length - limit} left)</button></div>}
      </div>
    </>
  );
}

function Bars({ rows }: { rows: PlayerRow[] }) {
  const max = Math.max(...rows.map((r) => r.xa));
  return (
    <div role="list">
      {rows.map((r) => (
        <Link key={r.id} href={`/players/${r.id}`} role="listitem" aria-label={`${r.name}, ${r.team}, ${r.xa.toFixed(2)} expected assists`} style={{ display: "grid", gridTemplateColumns: "170px 1fr 40px", gap: 10, alignItems: "center", padding: "5px 0", fontSize: 13 }}>
          <span style={{ whiteSpace: "nowrap" }}>{r.name} <span className="muted" style={{ fontSize: 11 }}>{r.code}</span></span>
          <span aria-hidden style={{ display: "block", height: 10 }}><i style={{ display: "block", height: 10, width: `${(r.xa / max) * 100}%`, background: "var(--s1)", borderRadius: "0 5px 5px 0" }} /></span>
          <span className="num" style={{ textAlign: "right", fontSize: 12 }}>{r.xa.toFixed(2)}</span>
        </Link>
      ))}
    </div>
  );
}

const W = 600, H = 460, M = { l: 44, r: 20, t: 20, b: 44 };
function GoalsVsXg({ players }: { players: PlayerRow[] }) {
  const router = useRouter();
  const { ref, show, showEl, hide, el } = useTip();
  const [hot, setHot] = useState<number | null>(null);
  const pts = players.filter((p) => p.xg >= 1.0);
  const max = Math.max(...pts.map((p) => Math.max(p.xg, p.goals))) + 0.5;
  const x = scaleLinear().domain([0, max]).range([M.l, W - M.r]);
  const y = scaleLinear().domain([0, max]).range([H - M.b, M.t]);
  const byGap = [...pts].sort((a, b) => Math.abs(b.goals - b.xg) - Math.abs(a.goals - a.xg)).slice(0, 8);
  const byXg = [...pts].sort((a, b) => b.xg - a.xg).slice(0, 6);
  const notable = new Set([...byXg, ...byGap].map((p) => p.id));
  const labels = placeLabels(pts.filter((p) => notable.has(p.id)).map((p) => ({ id: String(p.id), x: x(p.xg), y: y(p.goals), text: p.name.split(" ").slice(-1)[0], r: 5 })), 11, { w: W, h: H });
  const above = (p: PlayerRow) => p.goals >= p.xg;
  const tip = (p: PlayerRow) => (<>
    <div className="t-name">{p.name} <span className="muted" style={{ fontWeight: 400 }}>{p.code}</span></div>
    <div className="t-row"><span className="muted">Goals</span><b>{p.goals}</b></div>
    <div className="t-row"><span className="muted">xG</span><b>{p.xg.toFixed(2)}</b></div>
    <div className="t-row"><span className="muted">Shots</span><b>{p.shots}</b></div>
  </>);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div className="legend"><span><i style={{ background: "var(--s1)" }} /> Above the line (outscored xG)</span><span><i style={{ background: "var(--s2)" }} /> Below</span></div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label="Goals versus expected goals for players with at least 1.0 xG">
        {x.ticks(5).map((t) => <g key={"x" + t}><line className="grid" x1={x(t)} x2={x(t)} y1={M.t} y2={H - M.b} /><text className="tick" x={x(t)} y={H - M.b + 18} textAnchor="middle">{t}</text></g>)}
        {y.ticks(5).map((t) => <g key={"y" + t}><line className="grid" x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} /><text className="tick" x={M.l - 8} y={y(t) + 4} textAnchor="end">{t}</text></g>)}
        <line x1={x(0)} y1={y(0)} x2={x(max)} y2={y(max)} stroke="#6a6b6e" strokeDasharray="4 4" />
        <text className="tick" x={x(max) - 6} y={y(max) + 14} textAnchor="end">goals = xG</text>
        <text className="tick" x={(M.l + W - M.r) / 2} y={H - 8} textAnchor="middle">Expected goals (xG) →</text>
        <text className="tick" transform={`translate(12 ${(M.t + H - M.b) / 2}) rotate(-90)`} textAnchor="middle">Goals →</text>
        {pts.map((p) => (
          <g key={p.id} tabIndex={0} role="link" aria-label={`${p.name}: ${p.goals} goals from ${p.xg.toFixed(2)} xG`} style={{ cursor: "pointer", outline: "none", opacity: hot != null && hot !== p.id ? 0.3 : 1 }}
            onPointerMove={(e) => { setHot(p.id); show(e, tip(p)); }} onPointerLeave={() => { setHot(null); hide(); }}
            onFocus={(e) => { setHot(p.id); showEl(e.currentTarget, tip(p)); }} onBlur={() => { setHot(null); hide(); }}
            onClick={() => router.push(`/players/${p.id}`)} onKeyDown={(e) => { if (e.key === "Enter") router.push(`/players/${p.id}`); }}>
            <circle cx={x(p.xg)} cy={y(p.goals)} r={13} fill="transparent" />
            <circle cx={x(p.xg)} cy={y(p.goals)} r={5} fill={above(p) ? "var(--s1)" : "var(--s2)"} stroke="var(--surface)" strokeWidth={2} />
          </g>
        ))}
        {pts.filter((p) => notable.has(p.id)).map((p) => { const l = labels.get(String(p.id)); return l ? <text key={"l" + p.id} className="lab" x={l.x} y={l.y} textAnchor={l.anchor} style={{ pointerEvents: "none", paintOrder: "stroke", stroke: "var(--surface)", strokeWidth: 3 } as React.CSSProperties}>{p.name.split(" ").slice(-1)[0]}</text> : null; })}
      </svg>
      {el}
    </div>
  );
}
