import type { Metadata } from "next";
import TeamScatter from "@/components/TeamScatter";
import TeamsTable from "@/components/TeamsTable";
import { getTournament } from "@/lib/data";

export const metadata: Metadata = { title: "Teams" };

export default function TeamsPage() {
  const t = getTournament();
  const over = [...t.teams].sort((a, b) => (b.gf - b.xgf) - (a.gf - a.xgf));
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
          <p className="fig-sub">Goals scored minus xG over the tournament. Biggest over- and under-performers.</p>
          <Diverge rows={[...over.slice(0, 5), ...over.slice(-5)].map((x) => ({ label: x.name, v: x.gf - x.xgf }))} />
        </div>
      </div>
      <div className="section">
        <div className="section-head"><div><h2>Full table</h2><p>Sort any column. xGD = xG created minus xG conceded.</p></div></div>
        <div className="card" style={{ padding: 8 }}><TeamsTable teams={t.teams} /></div>
      </div>
    </div>
  );
}

function Diverge({ rows }: { rows: { label: string; v: number }[] }) {
  const max = Math.max(...rows.map((r) => Math.abs(r.v)));
  return (
    <div role="list">
      {rows.map((r) => (
        <div key={r.label} role="listitem" aria-label={`${r.label} ${r.v > 0 ? "+" : ""}${r.v.toFixed(1)}`} style={{ display: "grid", gridTemplateColumns: "104px 1fr 44px", alignItems: "center", gap: 10, padding: "5px 0", fontSize: 13 }}>
          <span>{r.label}</span>
          <div style={{ position: "relative", height: 10 }} aria-hidden>
            <div style={{ position: "absolute", left: "50%", top: -3, bottom: -3, width: 1, background: "#4a4b4e" }} />
            <div style={{ position: "absolute", top: 0, height: 10, borderRadius: r.v > 0 ? "0 5px 5px 0" : "5px 0 0 5px", background: r.v > 0 ? "var(--s1)" : "var(--s2)", width: `${(Math.abs(r.v) / max) * 50}%`, [r.v > 0 ? "left" : "right"]: "50%" }} />
          </div>
          <span className="num" style={{ textAlign: "right", fontSize: 12 }}>{r.v > 0 ? "+" : "−"}{Math.abs(r.v).toFixed(1)}</span>
        </div>
      ))}
      <div className="legend" style={{ marginTop: 12, marginBottom: 0 }}><span><i style={{ background: "var(--s1)" }} /> Scored more than xG</span><span><i style={{ background: "var(--s2)" }} /> Scored fewer</span></div>
    </div>
  );
}
