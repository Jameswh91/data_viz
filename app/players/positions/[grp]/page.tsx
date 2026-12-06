import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PositionBoard, { type BoardMetric, type BoardRow } from "@/components/PositionBoard";
import PositionNav from "@/components/PositionNav";
import { getGks, getPlayersFile, getPositions } from "@/lib/data";
import { GRP_LABEL } from "@/lib/format";
import { POS_SLUG } from "@/lib/positions";

export function generateStaticParams() { return Object.keys(POS_SLUG).map((grp) => ({ grp })); }
export async function generateMetadata({ params }: { params: Promise<{ grp: string }> }): Promise<Metadata> {
  const g = POS_SLUG[(await params).grp];
  return { title: g ? GRP_LABEL[g] : "Players" };
}

const LEDE: Record<string, string> = {
  DF: "Defenders are judged on what they win, clear and block, and on how they get the ball forward. These are the Euro 2024 defenders who did the most of it.",
  MF: "Midfielders carry, pass, press and recover. Rank them on all of it, or pick the one thing you care about.",
  FW: "Forwards: who got the chances, who created them, and who carried the ball into danger.",
  GK: "Keepers are measured against the quality of shots they faced, then on claiming and distribution.",
};

export default async function PositionPage({ params }: { params: Promise<{ grp: string }> }) {
  const g = POS_SLUG[(await params).grp];
  if (!g) notFound();
  const label = GRP_LABEL[g];
  const pf = getPlayersFile();
  const byId = new Map(pf.players.map((p) => [p.id, p]));

  let metrics: BoardMetric[] = [];
  let rows: BoardRow[] = [];
  let defaultKey = "score";
  let leaders: { label: string; top: { id: number; name: string; v: string }[] }[] = [];
  let sub = "";

  if (g === "GK") {
    const gks = getGks().map((k) => ({ k, p: byId.get(k.id)! })).filter((x) => x.p && x.p.min >= 180);
    defaultKey = "prevented";
    metrics = [
      { k: "prevented", label: "xG faced − goals conceded", dp: 1, hint: "Positive: conceded fewer goals than the quality of every shot faced suggests. Small samples (a few matches), so treat as indicative." },
      { k: "save_pct", label: "Save %", dp: 1, suffix: "%", hint: "Share of shots on target saved. Depends heavily on shot quality." },
      { k: "claims", label: "Claims per 90", dp: 2 },
      { k: "sweeper", label: "Sweeper actions per 90", dp: 2, hint: "Actions outside the box to clear danger." },
      { k: "pass_pct", label: "Pass accuracy", dp: 1, suffix: "%" },
      { k: "long_pct", label: "Long passes", dp: 1, suffix: "%", hint: "Share of passes that were long: a style measure, not good or bad." },
    ];
    rows = gks.map(({ k, p }) => ({
      id: k.id, name: p.name, team: p.team, min: p.min,
      vals: { prevented: k.prevented, save_pct: k.save_pct ?? 0, claims: (k.claims / p.min) * 90, sweeper: (k.sweeper / p.min) * 90, pass_pct: k.pass_pct ?? 0, long_pct: k.long_pct ?? 0 },
    }));
    sub = `Goalkeepers with 180+ minutes (${rows.length}).`;
    leaders = metrics.map((m) => ({ label: m.label, top: [...rows].sort((a, b) => b.vals[m.k] - a.vals[m.k]).slice(0, 3).map((r) => ({ id: r.id, name: r.name, v: (m.dp ? r.vals[m.k].toFixed(m.dp) : String(Math.round(r.vals[m.k]))) + (m.suffix ?? "") })) }));
  } else {
    const pos = getPositions();
    const ms = pos.metrics[g as "DF" | "MF" | "FW"];
    metrics = [
      { k: "score", label: "Overall score", dp: 1, hint: `Average percentile across all ${ms.length} metrics below, against ${label.toLowerCase()} with ${pos.min_minutes}+ minutes. 50 is typical; 80+ is standout in most areas.` },
      ...ms.map((m) => ({ k: m.k, label: m.label, dp: m.rate ? 1 : 2, suffix: m.rate ? "%" : "" })),
    ];
    rows = pf.players.filter((p) => p.grp === g && pos.players[p.id]?.pct).map((p) => {
      const x = pos.players[p.id];
      return { id: p.id, name: p.name, team: p.team, min: p.min, vals: { score: x.score!, ...x.per90 }, pcts: x.pct, radar: ms.map((m) => x.pct![m.k]) };
    });
    sub = `${rows.length} ${label.toLowerCase()} with ${pos.min_minutes}+ minutes. Per-90 values; percentiles against the same group.`;
    leaders = ms.map((m) => ({ label: m.label, top: [...rows].sort((a, b) => b.vals[m.k] - a.vals[m.k]).slice(0, 3).map((r) => ({ id: r.id, name: r.name, v: m.rate ? r.vals[m.k].toFixed(1) + "%" : r.vals[m.k].toFixed(2) })) }));
  }

  return (
    <div className="wrap" style={{ paddingTop: 40 }}>
      <Link href="/players" className="muted" style={{ fontSize: 13 }}>← All players</Link>
      <div className="eyebrow" style={{ marginTop: 24 }}>Position</div>
      <h1 style={{ margin: "12px 0 12px" }}>{label}</h1>
      <p className="lede">{LEDE[g]}</p>
      <PositionNav active={g} />
      <div className="section">
        <div className="fig">
          <h3 className="fig-title">{g === "GK" ? "Goalkeeper rankings" : `Top ${label.toLowerCase()}, by radar`}</h3>
          <p className="fig-sub">{sub} Choose a measure to re-rank.</p>
          <PositionBoard metrics={metrics} rows={rows} defaultKey={defaultKey} noun={label.toLowerCase()} />
          {g !== "GK" && <p className="fig-note">These are volume measures: they reward players who see more of the ball or have more defending to do, so they describe activity and style rather than settle who was “best”. Overall score is my own construction.</p>}
        </div>
      </div>
      <div className="section">
        <div className="section-head"><div><h2>Who leads each measure</h2><p>Top three {label.toLowerCase()} on each metric.</p></div></div>
        <div className="leaders">
          {leaders.map((l) => (
            <div key={l.label}>
              <h4>{l.label}</h4>
              <ol>{l.top.map((t) => <li key={t.id}><Link href={`/players/${t.id}`}>{t.name}</Link><b className="num">{t.v}</b></li>)}</ol>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
