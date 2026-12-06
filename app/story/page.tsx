import type { Metadata } from "next";
import StoryScroller, { Facts, RankRow, SpainRow } from "@/components/StoryScroller";
import { getMatch, getPlayersFile, getTournament } from "@/lib/data";

export const metadata: Metadata = { title: "Spain won everything. Should they have?" };

export default function StoryPage() {
  const t = getTournament();
  const { players, metrics, min_minutes } = getPlayersFile();
  const spain: SpainRow[] = t.matches.filter((m) => m.home === "Spain" || m.away === "Spain").map((m) => {
    const h = m.home === "Spain";
    return { id: m.id, opp: h ? m.away : m.home, stage: m.group ? `Group ${m.group}` : m.stage, gf: h ? m.hs : m.as, ga: h ? m.as : m.hs, xf: h ? m.hxg : m.axg, xa: h ? m.axg : m.hxg };
  });
  const rank = (f: (x: (typeof t.teams)[number]) => number, n: number): RankRow[] =>
    [...t.teams].sort((a, b) => f(b) - f(a)).slice(0, n).map((x) => ({ name: x.name, v: f(x), spain: x.name === "Spain" }));
  const ranking = rank((x) => (x.xgf - x.xga) / x.p, 8);
  const finishing = rank((x) => x.sgf - x.xgf, 6);
  const saved = rank((x) => x.xga - x.sga, 6);
  const sp = t.teams.find((x) => x.name === "Spain")!;
  const byRate = [...t.teams].sort((a, b) => (b.sgf - b.xgf) / b.p - (a.sgf - a.xgf) / a.p);
  const topRate = byRate.find((x) => x.name !== "Spain" && (x.sgf - x.xgf) / x.p > (sp.sgf - sp.xgf) / sp.p);
  const facts: Facts = {
    sgf: sp.sgf, ogf: sp.ogf, xgf: sp.xgf, surplus: sp.sgf - sp.xgf,
    surplusRank: [...t.teams].sort((a, b) => (b.sgf - b.xgf) - (a.sgf - a.xgf)).findIndex((x) => x.name === "Spain") + 1,
    perGame: (sp.sgf - sp.xgf) / sp.p, games: sp.p,
    rateLeader: topRate ? { name: topRate.name, perGame: (topRate.sgf - topRate.xgf) / topRate.p, games: topRate.p } : null,
    sga: sp.sga, xga: sp.xga, saved: sp.xga - sp.sga,
  };
  const yamal = players.find((p) => p.name === "Lamine Yamal")!;
  const pool = players.filter((p) => p.grp === yamal.grp && p.min >= min_minutes).length;
  const final = getMatch(t.matches.find((m) => m.stage === "Final")!.id);
  return (
    <div className="wrap" style={{ paddingTop: 56 }}>
      <div className="eyebrow">Data story · Euro 2024</div>
      <h1 style={{ margin: "14px 0 18px", maxWidth: "16ch" }}>Spain won everything. Should they have?</h1>
      <p className="lede">Spain’s perfect record concealed a less dominant chance-quality record. Here is how big the gap really was, and what closed it.</p>
      <div style={{ marginTop: 40 }}>
        <StoryScroller spain={spain} ranking={ranking} finishing={finishing} saved={saved} facts={facts} yamal={yamal} metrics={metrics} pool={pool} final={final} codes={t.codes} />
      </div>
      <div className="section card" style={{ maxWidth: 720 }}>
        <h3 style={{ marginBottom: 8 }}>Method & caveats</h3>
        <p className="muted" style={{ marginBottom: 0 }}>xG is StatsBomb’s model, which values each shot by location, body part, defender positions and more. It excludes penalty shoot-outs. “Goals” compared with xG are goals from shots only: own goals (Spain scored 15 in total, one of them an own goal by an opponent) have no shot, so they are left out. Rankings are totals or per-game rates over three to seven matches against different opponents, so they describe chance quality, not overall team strength. The sample is small: part of Spain’s finishing surplus is likely variance, though good finishers and keepers do sustain real, smaller premiums.</p>
      </div>
    </div>
  );
}
