import Link from "next/link";
import type { MatchSummary } from "@/lib/types";
import { dateLabel } from "@/lib/format";

export default function MatchCard({ m }: { m: MatchSummary }) {
  const tot = m.hxg + m.axg || 1;
  const hw = (m.hxg / tot) * 100;
  const label = `${m.home} ${m.hs}, ${m.away} ${m.as}. Expected goals ${m.hxg.toFixed(2)} to ${m.axg.toFixed(2)}.`;
  return (
    <Link href={`/matches/${m.id}`} className="mcard" aria-label={label}>
      <div className="meta">
        <span>{m.group ? `Group ${m.group}` : m.stage}</span>
        <span>{dateLabel(m.date)}</span>
      </div>
      <div className="row">
        <div className="tm" style={{ opacity: m.winner && m.winner !== m.home ? 0.7 : 1 }}>{m.home}</div>
        <div className="sc">{m.hs}–{m.as}</div>
        <div className="tm r" style={{ opacity: m.winner && m.winner !== m.away ? 0.7 : 1 }}>{m.away}</div>
      </div>
      {m.pens && <div className="muted num" style={{ textAlign: "center", fontSize: 11, marginTop: 6 }}>{m.pens[0]}–{m.pens[1]} on penalties</div>}
      <div className="xgbar" aria-hidden>
        <div style={{ display: "flex", justifyContent: "space-between", font: "500 11px var(--mono)", color: "var(--text-2)", marginBottom: 5 }}>
          <span>{m.hxg.toFixed(2)} xG</span><span>{m.axg.toFixed(2)} xG</span>
        </div>
        <div style={{ display: "flex", gap: 2, height: 6 }}>
          <div style={{ width: `${hw}%`, background: "var(--s1)", borderRadius: 3 }} />
          <div style={{ flex: 1, background: "var(--s2)", borderRadius: 3 }} />
        </div>
      </div>
    </Link>
  );
}
