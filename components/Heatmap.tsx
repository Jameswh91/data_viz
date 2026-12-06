"use client";
import FullPitch from "./FullPitch";
import { useTip } from "./Tip";
import { interpolateRgbBasis } from "d3-interpolate";

const GX = 12, GY = 8;
// single-hue sequential ramp on the dark surface: dim -> bright (palette blue steps 700 -> 250)
const ramp = interpolateRgbBasis(["#0e3d7e", "#1757ac", "#2370cd", "#338ced", "#6aabf1", "#b6d5f8"]);

export default function Heatmap({ grid, label, unit, per = 1 }: { grid: number[]; label: string; unit: string; per?: number }) {
  const { ref, show, hide, el } = useTip();
  const max = Math.max(1, ...grid);
  const total = grid.reduce((a, b) => a + b, 0);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <FullPitch label={`${label}. ${total} ${unit} in total.`}>
        {grid.map((v, i) => {
          const gx = i % GX, gy = Math.floor(i / GX);
          const t = v / max;
          return (
            <rect key={i} x={gx * 10} y={gy * 10} width={10} height={10} fill={v === 0 ? "transparent" : ramp(0.05 + 0.95 * t)} fillOpacity={v === 0 ? 0 : 0.18 + 0.82 * t}
              stroke="var(--surface)" strokeWidth={0.25}
              onPointerMove={(e) => show(e, (<><div className="t-h">{label}</div><div className="t-row"><span className="muted">{unit}</span><b>{per === 1 ? v : (v / per).toFixed(1)}</b></div><div className="t-h">{per === 1 ? "in this zone" : "per match in this zone"}</div></>))} onPointerLeave={hide} />
          );
        })}
        {/* pitch lines redrawn on top of the cells */}
        <g fill="none" stroke="#7a7d82" strokeOpacity={0.5} strokeWidth={0.3} pointerEvents="none">
          <rect x={0} y={0} width={120} height={80} /><path d="M60 0 V80" /><circle cx={60} cy={40} r={10} />
          <rect x={0} y={18} width={18} height={44} /><rect x={102} y={18} width={18} height={44} />
        </g>
      </FullPitch>
      {el}
    </div>
  );
}

export function RampLegend({ low, high }: { low: string; high: string }) {
  return (
    <div className="legend" aria-hidden>
      <span>{low}</span>
      <span style={{ width: 120, height: 8, borderRadius: 4, background: `linear-gradient(90deg, ${ramp(0.05)}, ${ramp(0.5)}, ${ramp(1)})` }} />
      <span>{high}</span>
    </div>
  );
}
