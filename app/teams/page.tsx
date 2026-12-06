import type { Metadata } from "next";
import TeamScatter from "@/components/TeamScatter";
import TeamsTable from "@/components/TeamsTable";
import SquadCompare from "@/components/SquadCompare";
import Diverge from "@/components/Diverge";
import { allPpda } from "@/lib/aggregate";
import { getSquads, getTournament } from "@/lib/data";

export const metadata: Metadata = { title: "Teams" };

export default function TeamsPage() {
  const t = getTournament();
  const ppda = allPpda().sort((a, b) => a.ppda - b.ppda);
  const over = [...t.teams].sort((a, b) => (b.sgf - b.xgf) - (a.sgf - a.xgf));
  return (
    <div className="wrap" style={{ paddingTop: 56 }}>
      <div className="eyebrow">24 teams</div>
      <h1 style={{ fontSize: "clamp(2.2rem,5vw,3.6rem)", margin: "14px 0 10px" }}>Who actually played the best football?</h1>
      <p className="lede">Results are noisy; chance quality is steadier. Plot what each side created against what it allowed, per game, and the table you remember re-orders itself.</p>
      <div className="section split" style={{ marginTop: 32 }}>
        <div className="fig">
          <h3 className="fig-title">xG created vs conceded, per game</h3>
          <p className="fig-sub">Top-right = creates more, concedes less. Dashed lines are the tournament average. Click a team to open it.</p>
          <TeamScatter teams={t.teams} />
        </div>
        <div className="fig">
          <h3 className="fig-title">Finishing vs expectation</h3>
          <p className="fig-sub">Goals from shots minus xG over the tournament (own goals excluded, so it compares like with like). Totals, not rates: teams played between 3 and 7 games.</p>
          <Diverge rows={[...over.slice(0, 5), ...over.slice(-5)].map((x) => ({ label: x.name, v: x.sgf - x.xgf }))} posLabel="Scored more than xG" negLabel="Scored fewer" />
        </div>
      </div>
      <div className="section split" style={{ marginTop: 16 }}>
        <div className="fig">
          <h3 className="fig-title">Squad utilisation</h3>
          <SquadCompare squads={getSquads()} teams={t.teams} />
        </div>
        <div className="fig">
          <h3 className="fig-title">Who rotated, who didn’t</h3>
          <p className="fig-sub">Open any team to see every player’s minutes in every match.</p>
          <div className="muted" style={{ fontSize: 14, lineHeight: 1.6 }}>
            <p>Spain made <b style={{ color: "var(--text)" }}>10 changes</b> to their starting XI for the final group game against Albania, with qualification already secured, and 10 again in the Round of 16.</p>
            <p>England changed their starting XI by about one player a game and used just 21 of their 26 squad members.</p>
            <p style={{ marginBottom: 0 }}>Use the toggle to compare how deep each team went into its squad, and when it made its substitutions.</p>
          </div>
        </div>
      </div>
      <div className="section" style={{ marginTop: 16 }}>
        <div className="fig">
          <h3 className="fig-title">Pressing intensity (PPDA)</h3>
          <p className="fig-sub">Passes the opposition were allowed per defensive action in their own 60% of the pitch, averaged over each team’s matches. <b style={{ color: "var(--text)" }}>Lower = more aggressive pressing.</b></p>
          <PpdaBars rows={ppda} />
        </div>
      </div>
      <div className="section">
        <div className="section-head"><div><h2>Full table</h2><p>Sort any column. xGD = xG created minus xG conceded. GF and GA include own goals; “Shot goals − xG” counts only goals scored from shots, so it compares like with like.</p></div></div>
        <div className="card" style={{ padding: 8 }}><TeamsTable teams={t.teams} /></div>
      </div>
    </div>
  );
}

function PpdaBars({ rows }: { rows: { name: string; champion: boolean; ppda: number }[] }) {
  const max = Math.max(...rows.map((r) => r.ppda));
  return (
    <div role="list" style={{ columnCount: 2, columnGap: 40 }}>
      {rows.map((r, i) => (
        <div key={r.name} role="listitem" aria-label={`${i + 1}. ${r.name} ${r.ppda.toFixed(1)}`} style={{ display: "grid", gridTemplateColumns: "22px 112px 1fr 40px", gap: 8, alignItems: "center", padding: "4px 0", fontSize: 13, breakInside: "avoid" }}>
          <span className="num muted" style={{ fontSize: 11 }}>{i + 1}</span>
          <span style={{ fontWeight: r.champion ? 700 : 400, color: r.champion ? "var(--text)" : "var(--text-2)" }}>{r.name}</span>
          <span aria-hidden style={{ display: "block", height: 10 }}><i style={{ display: "block", height: 10, width: `${(r.ppda / max) * 100}%`, borderRadius: "0 5px 5px 0", background: r.champion ? "var(--s1)" : "var(--mute)" }} /></span>
          <span className="num" style={{ textAlign: "right", fontSize: 12 }}>{r.ppda.toFixed(1)}</span>
        </div>
      ))}
    </div>
  );
}
