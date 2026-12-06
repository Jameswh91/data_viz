import Link from "next/link";
import MatchViz from "@/components/MatchViz";
import { getMatch, getTournament } from "@/lib/data";

export default function Home() {
  const t = getTournament();
  const goals = t.matches.reduce((a, m) => a + m.hs + m.as, 0);
  const xg = t.matches.reduce((a, m) => a + m.hxg + m.axg, 0);
  const shots = t.teams.reduce((a, x) => a + x.shots, 0);
  const final = getMatch(t.matches.find((m) => m.stage === "Final")!.id);
  const cards = [
    { href: "/story", k: "Story", h: "Spain won everything. Should they have?", p: "A scroll-through of chance quality, finishing and the player behind it." },
    { href: "/matches", k: "Matches", h: "51 matches", p: "Shot maps with defender positions, xG race, stats and line-ups." },
    { href: "/teams", k: "Teams", h: "Who played best?", p: "xG created vs conceded, and who over- or under-performed." },
    { href: "/players", k: "Players", h: "Scorers & creators", p: "Radar profiles, goals vs xG, and the full table." },
  ];
  return (
    <div className="wrap">
      <section className="hero">
        <div className="eyebrow">UEFA Euro 2024 · Germany</div>
        <h1 style={{ margin: "18px 0 20px", maxWidth: "14ch" }}>The tournament, as the data saw it.</h1>
        <p className="lede">Every match, team and player from Euro 2024, explored through expected goals, shot maps and defender positions at the moment of each shot.</p>
        <div style={{ display: "flex", gap: 10, marginTop: 28, flexWrap: "wrap" }}>
          <Link href="/story" className="pill hi" style={{ fontSize: 13, padding: "12px 16px" }}>Read the story →</Link>
          <Link href="/matches" className="pill" style={{ fontSize: 13, padding: "12px 16px", border: "1px solid var(--line)" }}>Browse matches</Link>
        </div>
        <div className="stat-row">
          <div><div className="v">{t.matches.length}</div><div className="l">matches</div></div>
          <div><div className="v">{goals}</div><div className="l">goals (excl. shoot-outs; includes own goals)</div></div>
          <div><div className="v">{shots.toLocaleString()}</div><div className="l">shots mapped</div></div>
          <div><div className="v">{xg.toFixed(0)}</div><div className="l">total xG</div></div>
        </div>
      </section>
      <section className="section">
        <div className="section-head"><div><div className="eyebrow">Featured</div><h2 style={{ marginTop: 10 }}>The Final, shot by shot</h2><p>Spain 2–1 England. Click any shot to see who was in the way.</p></div><Link href={`/matches/${final.id}`} className="muted" style={{ fontSize: 13, textDecoration: "underline" }}>Full match page →</Link></div>
        <MatchViz home={final.home} away={final.away} shots={final.shots} />
      </section>
      <section className="section">
        <div className="grid2">
          {cards.map((c) => (
            <Link key={c.href} href={c.href} className="mcard" style={{ padding: 24 }}>
              <div className="eyebrow" style={{ marginBottom: 14 }}>{c.k}</div>
              <h3 style={{ fontSize: "1.5rem", marginBottom: 8 }}>{c.h}</h3>
              <p className="muted" style={{ margin: 0 }}>{c.p}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
