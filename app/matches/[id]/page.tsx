import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getExtras, getMatch, getTournament } from "@/lib/data";
import PassNetworks from "@/components/PassNetwork";
import TiltChart from "@/components/TiltChart";
import Heatmap, { RampLegend } from "@/components/Heatmap";
import { dateLabel } from "@/lib/format";
import MatchViz from "@/components/MatchViz";
import XgRace from "@/components/XgRace";
import StatBars from "@/components/StatBars";
import type { LineupRow } from "@/lib/types";

export function generateStaticParams() {
  return getTournament().matches.map((m) => ({ id: String(m.id) }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const m = getTournament().matches.find((x) => String(x.id) === id);
  return { title: m ? `${m.home} ${m.hs}–${m.as} ${m.away}` : "Match" };
}

function Lineup({ rows, team, color }: { rows: LineupRow[]; team: string; color: string }) {
  const starters = rows.filter((r) => r.starter);
  const bench = rows.filter((r) => !r.starter);
  const row = (r: LineupRow) => (
    <li key={r.id}>
      <span className="n">{r.num}</span>
      <Link href={`/players/${r.id}`}>{r.name}{r.cards.map((c, i) => <span key={i} className="card-sq" title={c} style={{ background: c.includes("Yellow") ? "#fbb315" : "#dc3c3d" }} />)}</Link>
      <span className="m">{r.min}′</span>
    </li>
  );
  return (
    <div>
      <h3 style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}><i style={{ width: 14, height: 3, borderRadius: 2, background: color, display: "inline-block" }} />{team}</h3>
      <ul className="lineup">{starters.map(row)}</ul>
      {bench.length > 0 && <>
        <div className="eyebrow" style={{ color: "var(--text-2)", margin: "14px 0 4px" }}>Used substitutes</div>
        <ul className="lineup sub">{bench.map(row)}</ul>
      </>}
    </div>
  );
}

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = getTournament();
  if (!t.matches.some((m) => String(m.id) === id)) notFound();
  const m = getMatch(id);
  const x = getExtras(id);
  const goalsOf = (team: string) => m.goals.filter((g) => g.team === team);
  const gl = (g: (typeof m.goals)[number]) => (
    <div key={`${g.min}${g.player}`}><b>{g.og ? "Own goal" : g.player}</b> {g.min}′{g.pen ? " (pen)" : ""}{g.ast ? <span> · assist {g.ast}</span> : null}</div>
  );
  const diff = m.hxg - m.axg;
  const worse = m.winner && ((m.winner === m.home && diff < -0.3) || (m.winner === m.away && diff > 0.3));

  return (
    <div className="wrap" style={{ paddingTop: 40 }}>
      <Link href="/matches" className="muted" style={{ fontSize: 13 }}>← All matches</Link>
      <div className="eyebrow" style={{ marginTop: 24 }}>{m.group ? `Group ${m.group}` : m.stage} · {dateLabel(m.date)} · {m.stadium}</div>
      <h1 className="sr-only">{m.home} {m.hs}–{m.as} {m.away}</h1>
      <div className="scoreboard">
        <div className="team"><Link href={`/teams/${m.home.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>{m.home}</Link></div>
        <div className="score">{m.hs}–{m.as}{m.pens && <small>{m.pens[0]}–{m.pens[1]} pens</small>}{m.end > 95 && !m.pens && <small>after extra time</small>}{m.end > 95 && m.pens && <small style={{ marginTop: 0 }}>after extra time</small>}</div>
        <div className="team r"><Link href={`/teams/${m.away.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>{m.away}</Link></div>
      </div>
      <div className="goal-list">
        <div>{goalsOf(m.home).map(gl)}</div>
        <div className="r">{goalsOf(m.away).map(gl)}</div>
      </div>
      <p className="lede" style={{ marginTop: 28 }}>
        {m.hxg.toFixed(2)} xG to {m.axg.toFixed(2)}.{" "}
        {worse ? `${m.winner} won despite creating the lower-quality chances.` : Math.abs(diff) < 0.3 ? "A level match on chance quality." : `${diff > 0 ? m.home : m.away} created the better chances.`}
      </p>

      <div className="section" style={{ marginTop: 32 }}>
        <MatchViz home={m.home} away={m.away} shots={m.shots} />
      </div>

      <div className="section split" style={{ marginTop: 16 }}>
        <div className="fig">
          <h3 className="fig-title">xG race</h3>
          <p className="fig-sub">Cumulative expected goals; a step is a shot, a dot is a goal.</p>
          <XgRace home={m.home} away={m.away} timeline={m.timeline} goals={m.goals} end={m.end} codes={t.codes} />
        </div>
        <div className="fig">
          <h3 className="fig-title">Match stats</h3>
          <p className="fig-sub">Open play and set pieces, excluding the shoot-out.</p>
          <StatBars home={m.home} away={m.away} hs={m.stats[m.home]} as={m.stats[m.away]} />
        </div>
      </div>

      <div className="section" style={{ marginTop: 16 }}>
        <PassNetworks home={m.home} away={m.away} nets={x.net} />
      </div>

      <div className="section" style={{ marginTop: 16 }}>
        <div className="fig">
          <h3 className="fig-title">Territory and pressing</h3>
          <p className="fig-sub">Who held the final third, and where each team pressed.{" "}
            PPDA (passes allowed per defensive action; lower = more aggressive pressing): <b style={{ color: "var(--text)" }}>{m.home} {x.ppda[m.home] ?? "—"}</b> · <b style={{ color: "var(--text)" }}>{m.away} {x.ppda[m.away] ?? "—"}</b>.</p>
          <TiltChart home={m.home} away={m.away} tilt={x.tilt} end={x.end} codes={t.codes} />
          <div className="grid2" style={{ gap: 28, marginTop: 24 }}>
            {[m.home, m.away].map((tm) => (
              <div key={tm}>
                <div style={{ font: "600 14px var(--sans)", marginBottom: 6 }}>{tm}: pressures ({x.press[tm].reduce((a, b) => a + b, 0)})</div>
                <Heatmap grid={x.press[tm]} label={`${tm} pressures`} unit="pressures" />
              </div>
            ))}
          </div>
          <RampLegend low="fewer" high="more pressures" />
          <p className="fig-note">Pressures are shown from each team’s own perspective: it defends the left side and attacks right.</p>
        </div>
      </div>

      <div className="section">
        <h2 style={{ marginBottom: 20 }}>Line-ups</h2>
        <div className="grid2" style={{ gap: 40 }}>
          <Lineup rows={m.lineups[m.home]} team={m.home} color="var(--s1)" />
          <Lineup rows={m.lineups[m.away]} team={m.away} color="var(--s2)" />
        </div>
      </div>
    </div>
  );
}
