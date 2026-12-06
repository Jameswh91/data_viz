import Link from "next/link";
import Pitch, { px, py } from "./Pitch";
import { surname } from "@/lib/format";
import type { MatchFull, PlayerRow, PosMetric } from "@/lib/types";

export interface SpainGame { id: number; opp: string; gf: number; ga: number; xf: number; xa: number }

const Card = ({ href, verb, q, cta, children }: { href: string; verb: string; q: string; cta: string; children: React.ReactNode }) => (
  <Link href={href} className="entry">
    <div className="eyebrow">{verb}</div>
    <h3>{q}</h3>
    <div className="entry-viz">{children}</div>
    <span className="entry-cta">{cta} →</span>
  </Link>
);

/** Spain's seven games: goals scored (bar) against xG (tick). Games where the chances were rated lower than the opponent's are marked. */
function SpainPreview({ games }: { games: SpainGame[] }) {
  const max = Math.max(...games.map((g) => Math.max(g.gf, g.xf)), 4);
  return (
    <div role="img" aria-label={`Spain goals and xG in each of their ${games.length} games: ${games.map((g) => `${g.opp} ${g.gf}-${g.ga}, xG ${g.xf.toFixed(2)} to ${g.xa.toFixed(2)}`).join("; ")}`}>
      {games.map((g) => (
        <div key={g.id} className="sp-row">
          <span>{g.opp}</span>
          <span className="sp-track"><i style={{ width: `${(g.gf / max) * 100}%` }} /><b style={{ left: `${(g.xf / max) * 100}%` }} /></span>
          <span className="num">{g.gf}–{g.ga}</span>
          <span className={"sp-flag" + (g.xf < g.xa ? " on" : "")}>{g.xf < g.xa ? "lower xG" : ""}</span>
        </div>
      ))}
      <div className="legend" style={{ margin: "8px 0 0" }}><span><i className="line" style={{ background: "var(--s1)" }} />Spain goals</span><span><i className="line" style={{ background: "var(--text)", width: 3, height: 12 }} />Spain xG</span></div>
    </div>
  );
}

/** The Final's shots at the goal end: goals large and labelled, everything else faint. Both teams are drawn attacking the same goal. */
function FinalPreview({ m }: { m: MatchFull }) {
  const r = (xg: number) => 0.9 + Math.sqrt(xg) * 3.4;
  const col = (t: string) => (t === m.home ? "var(--s1)" : "var(--s2)");
  const goals = m.shots.filter((s) => s.out === "Goal");
  const placed: { x0: number; x1: number; y0: number; y1: number }[] = [];
  const labels = [...goals].sort((a, b) => a.y - b.y).map((s) => {
    const cx = px(s.y), cy = py(s.x), right = cx < 44, text = `${surname(s.player)} ${s.min}'`, w = text.length * 1.9;
    const x = cx + (right ? 1 : -1) * (r(s.xg) + 1.4);
    for (const dy of [1.2, 5.5, -3.5, 9.5, -7.5]) {
      const box = { x0: right ? x : x - w, x1: right ? x + w : x, y0: cy + dy - 3, y1: cy + dy + 1 };
      if (!placed.some((q) => box.x0 < q.x1 && box.x1 > q.x0 && box.y0 < q.y1 && box.y1 > q.y0)) { placed.push(box); return { s, x, y: cy + dy, right, text }; }
    }
    return { s, x, y: cy + 1.2, right, text };
  });
  return (
    <Pitch label={`Shots in the ${m.home} v ${m.away} Final; goals: ${goals.map((g) => `${g.player} ${g.min} minutes`).join(", ")}`} crop={{ h: 36 }}>
      {[...m.shots].filter((s) => s.out !== "Goal").sort((a, b) => a.xg - b.xg).map((s) => (
        <circle key={s.id} cx={px(s.y)} cy={py(s.x)} r={r(s.xg)} fill={col(s.team)} fillOpacity={0.16} stroke={col(s.team)} strokeOpacity={0.5} strokeWidth={0.4} />
      ))}
      {goals.map((s) => <circle key={s.id} cx={px(s.y)} cy={py(s.x)} r={r(s.xg)} fill={col(s.team)} stroke="var(--surface)" strokeWidth={0.6} />)}
      {labels.map(({ s, x, y, right, text }) => (
        <text key={"l" + s.id} x={x} y={y} textAnchor={right ? "start" : "end"} fontSize={3.2} fontWeight={600} style={{ fill: "var(--text)", paintOrder: "stroke", stroke: "var(--surface)", strokeWidth: 0.9 } as React.CSSProperties}>{text}</text>
      ))}
    </Pitch>
  );
}

/** Four-measure percentile dot plot for two players. */
function ComparePreview({ a, b, metrics }: { a: PlayerRow; b: PlayerRow; metrics: PosMetric[] }) {
  return (
    <div role="img" aria-label={`Percentiles for ${a.name} and ${b.name}: ${metrics.map((m) => `${m.label} ${a.pct![m.k]} and ${b.pct![m.k]}`).join("; ")}`}>
      {metrics.map((m) => {
        const pa = a.pct![m.k], pb = b.pct![m.k];
        return (
          <div key={m.k} className="cp-row">
            <span>{m.label}</span>
            <span className="cp-track"><b style={{ left: `${Math.min(pa, pb)}%`, width: `${Math.abs(pa - pb)}%` }} /><i style={{ left: `${pa}%`, background: "var(--s1)" }} /><i style={{ left: `${pb}%`, background: "var(--s2)" }} /></span>
          </div>
        );
      })}
      <div className="legend" style={{ margin: "8px 0 0" }}><span><i style={{ background: "var(--s1)" }} />{surname(a.name)}</span><span><i style={{ background: "var(--s2)" }} />{surname(b.name)}</span><span className="muted">Percentile among forwards</span></div>
    </div>
  );
}

export default function HomeEntries({ spain, final, a, b, metrics }: { spain: SpainGame[]; final: MatchFull; a: PlayerRow; b: PlayerRow; metrics: PosMetric[] }) {
  return (
    <div className="entries">
      <Card href="/story" verb="Read" q="Spain won all seven games. Were the chances as convincing?" cta="Read the story"><SpainPreview games={spain} /></Card>
      <Card href={`/matches/${final.id}`} verb="Explore" q="Which shots decided the Final? Spain 2–1 England." cta="Open the Final, shot by shot"><FinalPreview m={final} /></Card>
      <Card href={`/players/compare?a=${a.id}&b=${b.id}`} verb="Compare" q={`${surname(a.name)} and ${surname(b.name)}: same wing, same team. Where do they differ?`} cta="Compare the two players"><ComparePreview a={a} b={b} metrics={metrics} /></Card>
    </div>
  );
}
