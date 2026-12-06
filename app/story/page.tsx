import type { Metadata } from "next";
import StoryScroller, { RankRow, SpainRow } from "@/components/StoryScroller";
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
  const finishing = rank((x) => x.gf - x.xgf, 6);
  const saved = rank((x) => x.xga - x.ga, 6);
  const yamal = players.find((p) => p.name === "Lamine Yamal")!;
  const pool = players.filter((p) => p.grp === yamal.grp && p.min >= min_minutes).length;
  const final = getMatch(t.matches.find((m) => m.stage === "Final")!.id);
  return (
    <div className="wrap" style={{ paddingTop: 56 }}>
      <div className="eyebrow">Data story · Euro 2024</div>
      <h1 style={{ margin: "14px 0 18px", maxWidth: "16ch" }}>Spain won everything. Should they have?</h1>
      <p className="lede">A perfect record is a result, not a measurement. Here is what the chance-quality data says about the champions.</p>
      <div style={{ marginTop: 40 }}>
        <StoryScroller spain={spain} ranking={ranking} finishing={finishing} saved={saved} yamal={yamal} metrics={metrics} pool={pool} final={final} codes={t.codes} />
      </div>
      <div className="section card" style={{ maxWidth: 720 }}>
        <h3 style={{ marginBottom: 8 }}>Method & caveats</h3>
        <p className="muted" style={{ marginBottom: 0 }}>xG is StatsBomb’s model, which values each shot by location, body part, defender positions and more. It excludes penalty shoot-outs. Over seven matches the sample is small: part of Spain’s finishing premium is likely variance, and good finishers (and good keepers) do sustain real, if smaller, premiums.</p>
      </div>
    </div>
  );
}
