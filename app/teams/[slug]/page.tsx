import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMatch, getPlayersFile, getSquads, getTournament, teamBySlug } from "@/lib/data";
import SquadMatrix from "@/components/SquadMatrix";
import SubTimings from "@/components/SubTimings";
import Heatmap, { RampLegend } from "@/components/Heatmap";
import CornerMap from "@/components/CornerMap";
import { teamExtras } from "@/lib/aggregate";
import { slug } from "@/lib/slug";
import { dateLabel, signed } from "@/lib/format";
import TeamShots from "@/components/TeamShots";

export function generateStaticParams() { return getTournament().teams.map((t) => ({ slug: slug(t.name) })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = teamBySlug((await params).slug); return { title: t?.name ?? "Team" };
}

export default async function TeamPage({ params }: { params: Promise<{ slug: string }> }) {
  const team = teamBySlug((await params).slug);
  if (!team) notFound();
  const tour = getTournament();
  const ms = tour.matches.filter((m) => m.home === team.name || m.away === team.name);
  const full = ms.map((m) => getMatch(m.id));
  const shots = full.flatMap((m) => m.shots.filter((s) => s.team === team.name).map((s) => ({ ...s, match: String(m.id) })));
  const shotsAgainst = full.flatMap((m) => m.shots.filter((s) => s.team !== team.name).map((s) => ({ ...s, match: String(m.id) })));
  const players = getPlayersFile().players.filter((p) => p.team === team.name).sort((a, b) => b.min - a.min).slice(0, 12);
  const maxXg = Math.max(...ms.flatMap((m) => [m.hxg, m.axg]), 0.5);
  return (
    <div className="wrap" style={{ paddingTop: 40 }}>
      <Link href="/teams" className="muted" style={{ fontSize: 13 }}>← All teams</Link>
      <div className="eyebrow" style={{ marginTop: 24 }}>Group {team.group}</div>
      <h1 style={{ margin: "12px 0 12px" }}>{team.name}</h1>
      <p className="lede">
        {team.gf} goals from {team.xgf.toFixed(1)} xG ({signed(team.gf - team.xgf)}), {team.ga} conceded from {team.xga.toFixed(1)} xG against ({signed(team.xga - team.ga)} saved vs expectation).
      </p>
      <div className="section split" style={{ marginTop: 32 }}>
        <div className="fig">
          <h3 className="fig-title">Match by match: chance quality</h3>
          <p className="fig-sub">xG created vs conceded, with the result.</p>
          <div className="legend"><span><i className="line" style={{ background: "var(--s1)" }} />{team.name} xG</span><span><i className="line" style={{ background: "var(--s2)" }} />Opponent xG</span></div>
          {ms.map((m) => {
            const home = m.home === team.name;
            const f = home ? m.hxg : m.axg, a = home ? m.axg : m.hxg;
            const gf = home ? m.hs : m.as, ga = home ? m.as : m.hs;
            const res = m.winner === team.name ? "W" : m.winner ? "L" : gf > ga ? "W" : gf < ga ? "L" : "D";
            return (
              <Link href={`/matches/${m.id}`} key={m.id} style={{ display: "grid", gridTemplateColumns: "92px 1fr 70px", gap: 12, alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--line)" }} aria-label={`${home ? "v" : "at"} ${home ? m.away : m.home}, ${gf}-${ga}, xG ${f.toFixed(2)} to ${a.toFixed(2)}`}>
                <span style={{ fontSize: 13 }}><span className="muted" style={{ fontSize: 11 }}>{dateLabel(m.date)}</span><br />{home ? m.away : m.home}</span>
                <span aria-hidden style={{ display: "grid", gap: 3 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6 }}><i style={{ display: "block", height: 8, borderRadius: "0 4px 4px 0", background: "var(--s1)", width: `${(f / maxXg) * 100}%`, minWidth: 2 }} /><b className="num" style={{ fontSize: 11 }}>{f.toFixed(2)}</b></span>
                  <span style={{ display: "flex", alignItems: "center", gap: 6 }}><i style={{ display: "block", height: 8, borderRadius: "0 4px 4px 0", background: "var(--s2)", width: `${(a / maxXg) * 100}%`, minWidth: 2 }} /><b className="num" style={{ fontSize: 11, color: "var(--text-2)" }}>{a.toFixed(2)}</b></span>
                </span>
                <span className="num" style={{ textAlign: "right", fontSize: 14 }}><b>{gf}–{ga}</b> <span className="pill" style={{ marginLeft: 4 }}>{res}</span></span>
              </Link>
            );
          })}
        </div>
        <div className="fig">
          <TeamShots shotsFor={shots} shotsAgainst={shotsAgainst} team={team.name} games={ms.length} conceded={team.ga} />
        </div>
      </div>
      {(() => {
        const sq = getSquads()[team.name];
        const m = sq.metrics;
        return (
          <div className="section">
            <div className="section-head"><div><h2>Squad utilisation</h2>
              <p>{m.used} of {m.squad} squad members played. The 11 most-used players covered {((m.top11_share ?? 0) * 100).toFixed(0)}% of available minutes, with an average of {m.avg_changes.toFixed(1)} changes to the starting XI between matches.</p></div></div>
            <div className="split" style={{ gridTemplateColumns: "minmax(0,1.6fr) minmax(0,1fr)" }}>
              <div className="fig"><h3 className="fig-title">Minutes matrix</h3><p className="fig-sub">Every squad member, every match.</p><SquadMatrix team={sq} codes={tour.codes} teamName={team.name} /></div>
              <div className="fig"><h3 className="fig-title">Substitutions</h3><p className="fig-sub">Minute of each change, match by match.</p><SubTimings team={sq} codes={tour.codes} /></div>
            </div>
          </div>
        );
      })()}
      {(() => {
        const ex = teamExtras(team.name);
        const corners = ex.corners;
        const withShot = corners.filter((c) => c.shots > 0).length;
        const cxg = corners.reduce((a, c) => a + c.xg, 0);
        const cg = corners.filter((c) => c.goal).length;
        return (<>
          <div className="section">
            <div className="section-head"><div><h2>Pressing and ball-winning</h2>
              <p>{ex.ppda != null ? <>Average PPDA of <b style={{ color: "var(--text)" }}>{ex.ppda.toFixed(1)}</b> (lower = more aggressive pressing). </> : null}Maps are totals across {ex.n} matches; the team attacks left to right.</p></div></div>
            <div className="split" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <div className="fig"><h3 className="fig-title">Where they pressed</h3><p className="fig-sub">{ex.press.reduce((a, b) => a + b, 0)} pressures.</p><Heatmap grid={ex.press} label={`${team.name} pressures`} unit="pressures" per={ex.n} /><RampLegend low="fewer" high="more" /></div>
              <div className="fig"><h3 className="fig-title">Where they won the ball</h3><p className="fig-sub">{ex.wins.reduce((a, b) => a + b, 0)} recoveries, interceptions and tackles won.</p><Heatmap grid={ex.wins} label={`${team.name} ball wins`} unit="ball wins" per={ex.n} /><RampLegend low="fewer" high="more" /></div>
            </div>
          </div>
          <div className="section">
            <div className="section-head"><div><h2>Corners</h2>
              <p>{corners.length} corners; {withShot} led to a shot ({corners.length ? ((100 * withShot) / corners.length).toFixed(0) : 0}%), {cxg.toFixed(2)} xG in total, {cg} goal{cg === 1 ? "" : "s"}. Short corners are not drawn.</p></div></div>
            <div className="fig" style={{ maxWidth: 560 }}><h3 className="fig-title">Delivery map</h3><p className="fig-sub">Each line runs from the corner flag to where the ball landed.</p><CornerMap corners={corners} color="var(--s1)" /></div>
          </div>
        </>);
      })()}
      <div className="section">
        <h2 style={{ marginBottom: 16 }}>Most-used players</h2>
        <div className="card" style={{ padding: 8 }}>
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>Player</th><th>Pos</th><th>Min</th><th>Goals</th><th>xG</th><th>Assists</th><th>xA</th></tr></thead>
            <tbody>{players.map((p) => <tr key={p.id}><td className="strong"><Link href={`/players/${p.id}`}>{p.name}</Link></td><td className="l muted">{p.grp}</td><td>{p.min}</td><td>{p.goals}</td><td>{p.xg.toFixed(2)}</td><td>{p.assists}</td><td>{p.xa.toFixed(2)}</td></tr>)}</tbody>
          </table></div>
        </div>
      </div>
    </div>
  );
}
