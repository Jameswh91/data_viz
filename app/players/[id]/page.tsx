import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getGks, getPlayerDetail, getPlayersFile, getPositions, getSimilar, getTournament } from "@/lib/data";
import { SLUG_OF } from "@/lib/positions";
import SimilarPlayers from "@/components/SimilarPlayers";
import GoalMouth from "@/components/GoalMouth";
import { GRP_LABEL, METRIC_LABEL, dateLabel, signed, surname } from "@/lib/format";
import { slug } from "@/lib/slug";
import Radar from "@/components/Radar";
import TeamShots from "@/components/TeamShots";
import InsightChart from "@/components/InsightChart";
import { playerInsight } from "@/lib/insights";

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
  const posFile = getPositions();
  const pp = posFile.players[String(p.id)];
  const pmetrics = p.grp !== "GK" ? posFile.metrics[p.grp as "DF" | "MF" | "FW"].map((m) => m.k) : [];
  const pool = file.players.filter((x) => x.grp === p.grp && posFile.players[String(x.id)]?.pct).length;
  const shots = d.shots.map((s, i) => ({ ...s, id: `${s.match}-${i}`, player: p.name, match: String(s.match) }));
  const tiles: [string, string][] = [
    ["Minutes", String(p.min)], ["Goals", String(p.goals)], ["xG", p.xg.toFixed(2)], ["Assists", String(p.assists)], ["xA", p.xa.toFixed(2)], ["Shots", String(p.shots)],
  ];
  const allGks = p.grp === "GK" ? getGks().filter((g) => (file.players.find((x) => x.id === g.id)?.min ?? 0) >= 180) : [];
  const gk = p.grp === "GK" ? getGks().find((g) => g.id === p.id) : undefined;
  const gkTiles: [string, string][] = gk ? [
    ["Minutes", String(p.min)], ["On target faced", String(gk.faced)], ["Saves", String(gk.saves)], ["Conceded", String(gk.goals)],
    ["Save %", gk.save_pct != null ? gk.save_pct.toFixed(0) + "%" : "—"], ["xG faced − conceded", (gk.prevented > 0 ? "+" : gk.prevented < 0 ? "−" : "") + Math.abs(gk.prevented).toFixed(1)],
  ] : [];
  const gkMinOf = (id: number) => file.players.find((x) => x.id === id)?.min ?? 1;
  const gkRows = gk ? ([
    ["xG faced − goals conceded", (g: typeof gk) => g.prevented, (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1)],
    ["Save %", (g: typeof gk) => g.save_pct ?? 0, (v: number) => v.toFixed(0) + "%"],
    ["Claims per 90", (g: typeof gk) => (g.claims / gkMinOf(g.id)) * 90, (v: number) => v.toFixed(2)],
    ["Sweeper actions per 90", (g: typeof gk) => (g.sweeper / gkMinOf(g.id)) * 90, (v: number) => v.toFixed(2)],
    ["Pass accuracy", (g: typeof gk) => g.pass_pct ?? 0, (v: number) => v.toFixed(0) + "%"],
    ["Long passes", (g: typeof gk) => g.long_pct ?? 0, (v: number) => v.toFixed(0) + "%"],
  ] as [string, (g: typeof gk) => number, (v: number) => string][]).map(([l, f, fm]) => ({ l, v: fm(f(gk)), rank: 1 + allGks.filter((o) => f(o) > f(gk)).length })) : [];
  const sim = getSimilar();
  const simP = sim.players.find((x) => x.id === p.id);
  const simById = new Map(sim.players.map((x) => [x.id, x]));
  const have = new Set(file.players.map((x) => x.id));
  const canCmp = (qid: number, qgrp: string) => !!pp?.pct && qgrp === p.grp && qid !== p.id && !!posFile.players[String(qid)]?.pct;
  const neighbours = simP ? simP.nn.map(([nid, sc]) => { const q = simById.get(nid)!; return { id: q.id, name: q.name, team: q.team, grp: q.grp, comps: q.comps, sim: sc, href: have.has(q.id) ? `/players/${q.id}` : null, traits: q.traits.map((t) => t.label), cmp: canCmp(q.id, q.grp) ? `/players/compare?a=${p.id}&b=${q.id}` : null }; }) : [];
  const ins = playerInsight(p, file.players, posFile, GRP_LABEL[p.grp]);
  // Comparison entry points: the closest style matches who played here, plus the best-ranked same-position teammate.
  const teammate = pp?.pct ? file.players.filter((x) => x.team === p.team && canCmp(x.id, x.grp)).sort((a, b) => posFile.players[String(a.id)].rank! - posFile.players[String(b.id)].rank!)[0] : undefined;
  const cmpTargets = pp?.pct ? [...(teammate ? [{ id: teammate.id, name: teammate.name, why: "teammate" }] : []), ...neighbours.filter((n) => n.cmp).slice(0, 3).map((n) => ({ id: n.id, name: n.name, why: "similar style" }))].filter((t, i, a) => a.findIndex((u) => u.id === t.id) === i) : [];
  const best = pp?.pct ? [...pmetrics].sort((a, b) => pp.pct![b] - pp.pct![a]) : [];
  const gkLog = gk ? d.log.map((l) => { const ss = gk.shots.filter((x) => String(x[4]) === String(l.match)); const goals = ss.reduce((a, x) => a + x[2], 0); return { match: l.match, faced: ss.length, goals, saves: ss.length - goals }; }) : [];
  return (
    <div className="wrap" style={{ paddingTop: 40 }}>
      <Link href="/players" className="muted" style={{ fontSize: 13 }}>← All players</Link> <span className="muted" style={{ fontSize: 13 }}>·</span> <Link href={`/players/positions/${SLUG_OF[p.grp]}`} className="muted" style={{ fontSize: 13 }}>{GRP_LABEL[p.grp]}</Link>
      <div className="eyebrow" style={{ marginTop: 24 }}><Link href={`/teams/${slug(p.team)}`}>{p.team}</Link> · {GRP_LABEL[p.grp]?.replace(/s$/, "")} · {p.apps} apps, {p.starts} starts</div>
      <h1 style={{ margin: "12px 0 8px" }}>{p.name}</h1>
      {p.full !== p.name && <div className="muted">{p.full}</div>}
      {ins && (
        <section className="insight" aria-label="Key finding">
          <div>
            <div className="eyebrow">Key finding</div>
            <h2>{ins.headline}</h2>
            <p className="ev">{ins.evidence}</p>
            <details className="more"><summary>How this was chosen</summary><p>{ins.note}</p></details>
          </div>
          <div className="fig"><InsightChart ins={ins} title={`Most ${ins.label} at Euro 2024`} /></div>
        </section>
      )}
      <div className="stat-row" style={{ gridTemplateColumns: "repeat(6, 1fr)" }}>
        {(gk ? gkTiles : tiles).map(([l, v]) => <div key={l}><div className="v">{v}</div><div className="l">{l}</div></div>)}
      </div>
      {cmpTargets.length > 0 && (
        <div className="cmp-cta">
          <span>Compare {surname(p.name)} with</span>
          {cmpTargets.map((t) => <Link key={t.id} href={`/players/compare?a=${p.id}&b=${t.id}`} className="chip chip-hi">{t.name} <small>{t.why}</small></Link>)}
        </div>
      )}
      <div className="section split">
        <div className="fig">
          <h3 className="fig-title">{gk ? "How they rank" : `Profile vs other ${GRP_LABEL[p.grp].toLowerCase()}`}</h3>
          {gk && (<>
            <p className="fig-sub">Among {allGks.length} goalkeepers with 180+ minutes. Rank 1 = highest. Passing and long-ball share describe style, not quality.</p>
            <ol className="rank-list">{gkRows.map((r) => <li key={r.l}><span>{r.l}</span><b className="num">{r.v}</b><span className="muted num">#{r.rank}</span></li>)}</ol>
            <p className="fig-note"><Link href="/players/positions/goalkeepers" style={{ textDecoration: "underline" }}>See all goalkeeper rankings</Link></p>
          </>)}
          {pp?.pct ? (<>
            <p className="fig-sub">Percentile among {pool} {GRP_LABEL[p.grp].toLowerCase()} with {posFile.min_minutes}+ minutes, per 90. Higher is more of the thing — not always “better”.</p>
            <Radar metrics={pmetrics} pct={pp.pct} per90={pp.per90} group={GRP_LABEL[p.grp].toLowerCase()} n={pool} />
            <p className="fig-note">Best: {best.slice(0, 2).map((m) => `${METRIC_LABEL[m]} (${pp.pct![m]})`).join(", ")}. Lowest: {best.slice(-1).map((m) => `${METRIC_LABEL[m]} (${pp.pct![m]})`).join("")}.</p>
            <p className="fig-note" style={{ marginTop: 6 }}>Overall score {pp.score!.toFixed(1)}: <Link href={`/players/positions/${SLUG_OF[p.grp]}`} style={{ textDecoration: "underline" }}>#{pp.rank} of {pool} {GRP_LABEL[p.grp].toLowerCase()}</Link>.</p>
          </>) : (
            <p className="fig-sub">{p.grp === "GK" ? "" : `Needs ${posFile.min_minutes}+ minutes for a percentile profile (${p.name} has ${p.min}).`}</p>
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
          </>) : shots.length ? <TeamShots shotsFor={shots} /> : <><h3 className="fig-title">Shots</h3><p className="fig-sub">No shots in this tournament.</p></>}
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
          {gk ? (<>
            <thead><tr><th>Date</th><th className="l">Match</th><th className="l">Stage</th><th>Min</th><th>On target faced</th><th>Saves</th><th>Conceded</th><th>Save %</th></tr></thead>
            <tbody>{d.log.map((l, i) => {
              const m = mById.get(String(l.match))!; const g = gkLog[i];
              return <tr key={l.match}><td className="l muted">{dateLabel(l.date)}</td><td className="l strong"><Link href={`/matches/${l.match}`}>{m.home} {m.hs}–{m.as} {m.away}</Link></td><td className="l muted">{l.stage}</td><td>{l.min}</td><td>{g.faced}</td><td>{g.saves}</td><td className="strong">{g.goals}</td><td>{g.faced ? Math.round((100 * g.saves) / g.faced) + "%" : "—"}</td></tr>;
            })}</tbody>
          </>) : (<>
          <thead><tr><th>Date</th><th className="l">Match</th><th className="l">Stage</th><th>Min</th><th>Shots</th><th>xG</th></tr></thead>
          <tbody>{d.log.map((l) => {
            const m = mById.get(String(l.match))!; const ss = d.shots.filter((s) => String(s.match) === String(l.match));
            return <tr key={l.match}><td className="l muted">{dateLabel(l.date)}</td><td className="l strong"><Link href={`/matches/${l.match}`}>{m.home} {m.hs}–{m.as} {m.away}</Link></td><td className="l muted">{l.stage}</td><td>{l.min}</td><td>{ss.length}</td><td>{signed(ss.reduce((a, s) => a + s.xg, 0), 2).replace("+", "")}</td></tr>;
          })}</tbody></>)}
        </table></div></div>
      </div>
    </div>
  );
}
