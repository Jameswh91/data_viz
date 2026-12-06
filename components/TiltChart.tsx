"use client";
import { scaleLinear } from "d3-scale";
import { useTip } from "./Tip";

const W = 900, H = 260, M = { l: 44, r: 14, t: 26, b: 30 };

export default function TiltChart({ home, away, tilt, end, codes }: { home: string; away: string; tilt: Record<string, number[]>; end: number; codes: Record<string, string> }) {
  const { ref, show, hide, el } = useTip();
  const nb = tilt[home].length;
  const x = scaleLinear().domain([0, nb * 5]).range([M.l, W - M.r]);
  const y = scaleLinear().domain([0, 100]).range([H - M.b, M.t]);
  const bw = x(5) - x(0);
  // rolling 15-minute window (this bucket and its neighbours) so tiny counts don't swing to 0% / 100%
  const win = (t: string, i: number) => [i - 1, i, i + 1].reduce((acc, j) => acc + (tilt[t][j] ?? 0), 0);
  const share = (i: number) => {
    const h = win(home, i), a = win(away, i);
    return h + a === 0 ? null : (100 * h) / (h + a);
  };
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div className="legend"><span><i className="line" style={{ background: "var(--s1)" }} />{home}</span><span><i className="line" style={{ background: "var(--s2)" }} />{away}</span><span className="muted">Share of final-third passes, rolling 15 minutes</span></div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img"
        aria-label={`Field tilt over time. ${home} had ${(100 * tilt[home].reduce((a, b) => a + b, 0) / Math.max(1, tilt[home].reduce((a, b) => a + b, 0) + tilt[away].reduce((a, b) => a + b, 0))).toFixed(0)} percent of final-third passes overall.`}>
        {[0, 25, 50, 75, 100].map((t) => (
          <g key={t}><line className="grid" x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} stroke={t === 50 ? "#55575b" : undefined} /><text className="tick" x={M.l - 8} y={y(t) + 4} textAnchor="end">{t}%</text></g>
        ))}
        {Array.from({ length: Math.ceil(nb / 3) }, (_, k) => k * 15).filter((t) => t <= nb * 5).map((t) => <text key={t} className="tick" x={x(t)} y={H - 8} textAnchor="middle">{t}′</text>)}
        <text className="tick" x={M.l + 2} y={M.t - 8}>{codes[home]} territory ↑</text>
        <text className="tick" x={M.l + 2} y={H - M.b + 0} style={{ display: "none" }}>.</text>
        {Array.from({ length: nb }, (_, i) => {
          const s = share(i);
          if (s == null) return null;
          const up = s >= 50;
          const top = y(Math.max(s, 50)), bot = y(Math.min(s, 50));
          return (
            <g key={i} onPointerMove={(e) => show(e, (<>
              <div className="t-h">around {i * 5 + 2}′ (±7′)</div>
              <div className="t-row"><span><i className="t-key" style={{ background: "var(--s1)" }} />{home}</span><b>{win(home, i)} ({s.toFixed(0)}%)</b></div>
              <div className="t-row"><span><i className="t-key" style={{ background: "var(--s2)" }} />{away}</span><b>{win(away, i)} ({(100 - s).toFixed(0)}%)</b></div>
            </>))} onPointerLeave={hide}>
              <rect x={x(i * 5) + 1} y={top} width={Math.max(1, bw - 2)} height={Math.max(1.5, bot - top)} rx={2} fill={up ? "var(--s1)" : "var(--s2)"} />
              <rect x={x(i * 5)} y={M.t} width={bw} height={H - M.t - M.b} fill="transparent" />
            </g>
          );
        })}
        <text className="tick" x={M.l + 2} y={H - M.b - 6} style={{ fill: "var(--text-2)" }}>{codes[away]} territory ↓</text>
      </svg>
      {el}
    </div>
  );
}
