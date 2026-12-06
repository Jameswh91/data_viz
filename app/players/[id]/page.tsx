import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getGks, getPlayerDetail, getPlayersFile, getSimilar, getTournament } from "@/lib/data";
import SimilarPlayers from "@/components/SimilarPlayers";
import GoalMouth from "@/components/GoalMouth";
import { GRP_LABEL, METRIC_LABEL, dateLabel, signed } from "@/lib/format";
import { slug } from "@/lib/slug";
import Radar from "@/components/Radar";
import TeamShots from "@/components/TeamShots";

export function generateStaticParams() { return getPlayersFile().players.map((p) => ({ id: String(p.id) })); }
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = getPlayersFile().players.find((x) => String(x.id) === id);
  return { title: p?.name ?? "Player" };
}

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const file = getPlayersFile();
  const p = file.players.find((x) => String(x.id) === id);
  if (!p) notFound();
  const d = getPlayerDetail(id);
  const t = getTournament();
  const mById = new Map(t.matches.map((m) => [String(m.id), m]));
  const pool = file.players.filter((x) => x.grp === p.grp && x.min >= file.min_minutes).length;
  const shots = d.shots.map((s, i) => ({ ...s, id: `${s.match}-${i}`, player: p.name, match: String(s.match) }));
  const tiles: [string, string][] = [
    ["Minutes", String(p.min)], ["Goals", String(p.goals)], ["xG", p.xg.toFixed(2)], ["Assists", String(p.assists)], ["xA", p.xa.toFixed(2)], ["Shots", String(p.shots)],
  ];
  const gk = p.grp === "GK" ? getGks().find((g) => g.id === p.id) : undefined;
  const sim = getSimilar();
  const simP = sim.players.find((x) => x.id === p.id);
  const simById = new Map(sim.players.map((x) => [x.id, x]));
  const have = new Set(file.players.map((x) => x.id));
  const neighbours = simP ? simP.nn.map(([nid, sc]) => { const q = simById.get(nid)!; return { id: q.id, name: q.name, team: q.team, grp: q.grp, comps: q.comps, sim: sc, href: have.has(q.id) ? `/players/${q.id}` : null, traits: q.traits.map((t) => t.label) }; }) : [];
  const best = p.pct ? [...file.metrics].sort((a, b) => p.pct![b] - p.pct![a]) : [];
  return (
    <div className="wrap" style={{ paddingTop: 40 }}>
      <Link href="/players" className="muted" style={{ fontSize: 13 }}>← All players</Link>
      <div className="eyebrow" style={{ marginTop: 24 }}><Link href={`/teams/${slug(p.team)}`}>{p.team}</Link> · {GRP_LABEL[p.grp]?.replace(/s$/, "")} · {p.apps} apps, {p.starts} starts</div>
      <h1 style={{ margin: "12px 0 8px" }}>{p.name}</h1>
      {p.full !== p.name && <div className="muted">{p.full}</div>}
      <div className="stat-row" style={{ gridTemplateColumns: "repeat(6, 1fr)" }}>
        {tiles.map(([l, v]) => <div key={l}><div className="v">{v}</div><div className="l">{l}</div></div>)}
      </div>
      <div className="section split">
        <div className="fig">
          <h3 className="fig-title">Profile vs other {GRP_LABEL[p.grp].toLowerCase()}</h3>
          {p.pct ? (<>
            <p className="fig-sub">Percentile among {pool} {GRP_LABEL[p.grp].toLowerCase()} with {file.min_minutes}+ minutes, per 90. Higher is more of the thing — not always “better”.</p>
            <Radar metrics={file.metrics} pct={p.pct} per90={p.per90} group={GRP_LABEL[p.grp].toLowerCase()} n={pool} />
            <p className="fig-note">Best: {best.slice(0, 2).map((m) => `${METRIC_LABEL[m]} (${p.pct![m]})`).join(", ")}. Lowest: {best.slice(-1).map((m) => `${METRIC_LABEL[m]} (${p.pct![m]})`).join("")}.</p>
          </>) : (
            <p className="fig-sub">{p.grp === "GK" ? "Goalkeepers are profiled with shot-stopping and distribution instead — see the goal-mouth map." : `Needs ${file.min_minutes}+ minutes for a percentile profile (${p.name} has ${p.min}).`}</p>
          )}
        </div>
        <div className="fig">
          {gk ? (<>
            <h3 className="fig-title">Shots faced</h3>
            <p className="fig-sub">{gk.faced} on target: {gk.saves} saved, {gk.goals} conceded. Seen from the pitch, looking at the goal.</p>
            <GoalMouth shots={gk.shots} name={p.name} />
            <div className="stat-row" style={{ gridTemplateColumns: "repeat(3, 1fr)", marginTop: 16 }}>
              <div><div className="v" style={{ fontSize: 24 }}>{gk.xg_all.toFixed(1)}</div><div className="l">xG faced (all {gk.shots_all} shots)</div></div>
              <div><div className="v" style={{ fontSize: 24 }}>{gk.prevented > 0 ? "+" : "−"}{Math.abs(gk.prevented).toFixed(1)}</div><div className="l">xG faced minus goals conceded</div></div>
              <div><div className="v" style={{ fontSize: 24 }}>{gk.long_pct != null ? gk.long_pct.toFixed(0) + "%" : "—"}</div><div className="l">of passes were long</div></div>
            </div>
            <p className="fig-note">Positive = conceded fewer goals than the quality of shots faced suggests. Small samples: treat it as indicative.</p>
          </>) : shots.length ? <TeamShots shots={shots} /> : <><h3 className="fig-title">Shots</h3><p className="fig-sub">No shots in this tournament.</p></>}
        </div>
      </div>
      {simP && (
        <div className="section">
          <SimilarPlayers name={p.name} grp={p.grp} traits={simP.traits.map((t) => t.label)} weak={simP.weak.map((t) => t.label)} rows={neighbours} n={sim.players.length} />
        </div>
      )}
      <div className="section">
        <h2 style={{ marginBottom: 16 }}>Match log</h2>
        <div className="card" style={{ padding: 8 }}><div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Date</th><th className="l">Match</th><th className="l">Stage</th><th>Min</th><th>Shots</th><th>xG</th></tr></thead>
          <tbody>{d.log.map((l) => {
            const m = mById.get(String(l.match))!; const ss = d.shots.filter((s) => String(s.match) === String(l.match));
            return <tr key={l.match}><td className="l muted">{dateLabel(l.date)}</td><td className="l strong"><Link href={`/matches/${l.match}`}>{m.home} {m.hs}–{m.as} {m.away}</Link></td><td className="l muted">{l.stage}</td><td>{l.min}</td><td>{ss.length}</td><td>{signed(ss.reduce((a, s) => a + s.xg, 0), 2).replace("+", "")}</td></tr>;
          })}</tbody>
        </table></div></div>
      </div>
    </div>
  );
}
