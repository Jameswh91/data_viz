"use client";
import { useState } from "react";
import { useTip } from "./Tip";
import { METRIC_LABEL } from "@/lib/format";

const S = 360, C = S / 2, R = 118;

export default function Radar({ metrics, pct, per90, group, n }: {
  metrics: string[]; pct: Record<string, number>; per90: Record<string, number>; group: string; n: number;
}) {
  const { ref, showEl, show, hide, el } = useTip();
  const [hot, setHot] = useState<string | null>(null);
  const ang = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / metrics.length;
  const pt = (i: number, v: number) => [C + Math.cos(ang(i)) * R * (v / 100), C + Math.sin(ang(i)) * R * (v / 100)] as const;
  const poly = metrics.map((m, i) => pt(i, pct[m]).join(",")).join(" ");
  const tip = (m: string) => (<>
    <div className="t-name">{METRIC_LABEL[m]}</div>
    <div className="t-row"><span className="muted">Percentile</span><b>{pct[m]}</b></div>
    <div className="t-row"><span className="muted">{m === "pass_pct" ? "Rate" : "Per 90"}</span><b>{m === "pass_pct" ? per90[m].toFixed(1) + "%" : per90[m].toFixed(2)}</b></div>
  </>);
  return (
    <div ref={ref} style={{ position: "relative", maxWidth: 440, margin: "0 auto" }}>
      <svg viewBox={`0 0 ${S} ${S}`} style={{ width: "100%", height: "auto", display: "block", overflow: "visible" }} role="img"
        aria-label={`Percentile radar versus ${n} ${group} players. ${metrics.map((m) => `${METRIC_LABEL[m]} ${pct[m]}`).join(", ")}`}>
        {[25, 50, 75, 100].map((r) => (
          <polygon key={r} points={metrics.map((_, i) => pt(i, r).join(",")).join(" ")} fill="none" stroke="var(--grid)" strokeWidth={r === 100 ? 1.4 : 1} />
        ))}
        {metrics.map((m, i) => { const [x, y] = pt(i, 100); return <line key={m} x1={C} y1={C} x2={x} y2={y} stroke="var(--grid)" />; })}
        <text className="tick" x={C + 3} y={C - R * 0.5 + 3}>50</text>
        <polygon points={poly} fill="var(--s1)" fillOpacity={0.28} stroke="var(--s1)" strokeWidth={2.25} strokeLinejoin="round" />
        {metrics.map((m, i) => {
          const [x, y] = pt(i, pct[m]);
          const [lx, ly] = pt(i, 100);
          const dx = Math.cos(ang(i)), dy = Math.sin(ang(i));
          const anchor = Math.abs(dx) < 0.25 ? "middle" : dx > 0 ? "start" : "end";
          return (
            <g key={m}>
              <text className="lab" x={lx + dx * 14} y={ly + dy * 14 + (dy > 0.5 ? 8 : dy < -0.5 ? -2 : 4)} textAnchor={anchor} style={{ fontSize: 11 }}>{METRIC_LABEL[m]}</text>
              <g tabIndex={0} aria-label={`${METRIC_LABEL[m]}: ${pct[m]}th percentile`} style={{ outline: "none" }}
                onPointerMove={(e) => { setHot(m); show(e, tip(m)); }} onPointerLeave={() => { setHot(null); hide(); }}
                onFocus={(e) => { setHot(m); showEl(e.currentTarget, tip(m)); }} onBlur={() => { setHot(null); hide(); }}>
                <circle cx={x} cy={y} r={16} fill="transparent" />
                <circle cx={x} cy={y} r={hot === m ? 6 : 4.5} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} />
              </g>
              <text className="tick" x={x} y={y - 9} textAnchor="middle" style={{ fill: "var(--text)", fontWeight: 600, paintOrder: "stroke", stroke: "var(--surface)", strokeWidth: 3, pointerEvents: "none" } as React.CSSProperties}>{pct[m]}</text>
            </g>
          );
        })}
      </svg>
      {el}
    </div>
  );
}
