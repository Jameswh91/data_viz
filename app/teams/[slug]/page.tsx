import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMatch, getPlayersFile, getTournament, teamBySlug } from "@/lib/data";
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
          <TeamShots shots={shots} />
        </div>
      </div>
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
