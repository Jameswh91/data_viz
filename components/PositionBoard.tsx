"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import MiniRadar from "./MiniRadar";

export interface BoardMetric { k: string; label: string; dp: number; suffix?: string; hint?: string }
export interface BoardRow {
  id: number; name: string; team: string; min: number;
  vals: Record<string, number>; pcts?: Record<string, number>; radar?: number[];
}

/** Leaderboard for one position: pick the overall score or any single metric to re-rank. */
export default function PositionBoard({ metrics, rows, defaultKey, noun }: { metrics: BoardMetric[]; rows: BoardRow[]; defaultKey: string; noun: string }) {
  const [key, setKey] = useState(defaultKey);
  const [limit, setLimit] = useState(15);
  const m = metrics.find((x) => x.k === key)!;
  const sorted = useMemo(() => [...rows].sort((a, b) => (b.vals[key] ?? -Infinity) - (a.vals[key] ?? -Infinity)), [rows, key]);
  const vs = sorted.map((r) => r.vals[key]).filter((v) => v != null);
  const lo = Math.min(...vs), hi = Math.max(...vs);
  const w = (v: number) => 6 + 94 * (hi === lo ? 1 : (v - lo) / (hi - lo));
  const fmt = (v: number) => (m.dp === 0 ? String(Math.round(v)) : v.toFixed(m.dp)) + (m.suffix ?? "");
  return (
    <div>
      <div className="pick" role="group" aria-label="Rank by">
        {metrics.map((x) => <button key={x.k} aria-pressed={key === x.k} onClick={() => { setKey(x.k); setLimit(15); }}>{x.label}</button>)}
      </div>
      {m.hint && <p className="fig-note" style={{ margin: "10px 0 0" }}>{m.hint}</p>}
      <ol className="board">
        {sorted.slice(0, limit).map((r, i) => (
          <li key={r.id} className={r.radar ? undefined : "no-radar"}>
            <span className="rk num">{i + 1}</span>
            {r.radar && <MiniRadar values={r.radar} />}
            <div className="nm">
              <Link href={`/players/${r.id}`} className="strong">{r.name}</Link>
              <div className="muted" style={{ fontSize: 12 }}>{r.team} · {r.min} min</div>
            </div>
            <div className="bar" aria-hidden><i style={{ width: `${w(r.vals[key])}%` }} /></div>
            <div className="val num">
              <b>{fmt(r.vals[key])}</b>
              {r.pcts && key !== "score" && r.pcts[key] != null && <span className="muted"> · {r.pcts[key]}th pct</span>}
            </div>
          </li>
        ))}
      </ol>
      {limit < sorted.length && (
        <div style={{ textAlign: "center", marginTop: 14 }}>
          <button className="input" style={{ cursor: "pointer" }} onClick={() => setLimit(limit + 20)}>Show more ({sorted.length - limit} left)</button>
        </div>
      )}
      <p className="fig-note">{sorted.length} {noun}.{rows.some((r) => r.radar) && " Small shape = radar of that player’s percentiles across this position’s metrics."}</p>
    </div>
  );
}
