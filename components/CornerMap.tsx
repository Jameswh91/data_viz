"use client";
import Pitch, { px, py } from "./Pitch";
import { useTip } from "./Tip";

interface C { team: string; min: number; side: 0 | 1; ex: number; ey: number; ok: boolean; short: boolean; xg: number; shots: number; goal: boolean; opp: string }

export default function CornerMap({ corners, color }: { corners: C[]; color: string }) {
  const { ref, show, hide, el } = useTip();
  const long = corners.filter((c) => !c.short);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div className="legend">
        <span><i className="line" style={{ background: color }} />Led to a shot</span>
        <span><i className="line" style={{ background: "var(--mute)" }} />No shot</span>
        <span><svg width="16" height="16" viewBox="-8 -8 16 16" aria-hidden><circle r={5} fill={color} stroke="var(--accent)" strokeWidth={2} /></svg> Led to a goal</span>
      </div>
      <Pitch label={`Corner deliveries, ${corners.length} corners`}>
        {long.map((c, i) => {
          const sx = c.side === 0 ? 0 : 80;
          const x1 = sx, y1 = py(120), x2 = px(c.ey), y2 = py(c.ex);
          const hit = c.shots > 0;
          return (
            <g key={i} onPointerMove={(e) => show(e, (<>
              <div className="t-name">vs {c.opp} · {c.min}′</div>
              <div className="t-row"><span className="muted">Found a teammate</span><b>{c.ok ? "Yes" : "No"}</b></div>
              <div className="t-row"><span className="muted">Shots / xG</span><b>{c.shots} / {c.xg.toFixed(2)}</b></div>
              {c.goal && <div style={{ marginTop: 3 }}>⚽ Goal</div>}
            </>))} onPointerLeave={hide}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={hit ? color : "var(--mute)"} strokeWidth={hit ? 0.5 : 0.28} strokeOpacity={hit ? 0.85 : 0.5} />
              <circle cx={x2} cy={y2} r={hit ? 1.5 : 1} fill={hit ? color : "var(--mute)"} fillOpacity={hit ? 1 : 0.7} stroke={c.goal ? "var(--accent)" : "var(--surface)"} strokeWidth={c.goal ? 0.7 : 0.35} />
              <circle cx={x2} cy={y2} r={3.2} fill="transparent" />
            </g>
          );
        })}
      </Pitch>
      {el}
    </div>
  );
}
