"use client";
import { useTip } from "./Tip";

/** Goal as seen from the pitch: x = StatsBomb y (36..44), z up to 2.67 yards. */
export default function GoalMouth({ shots, name }: { shots: [number, number, 0 | 1, number, number, number][]; name: string }) {
  const { ref, show, hide, el } = useTip();
  const S = 12; // px per yard in the viewBox
  const x = (y: number) => 60 + (y - 40) * S, z = (v: number) => 4 + (2.67 - Math.min(v, 3)) * S;
  const r = (xg: number) => 3 + Math.sqrt(xg) * 9;
  const ord = [...shots].sort((a, b) => a[3] - b[3]);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div className="legend">
        <span><svg width="16" height="16" viewBox="-8 -8 16 16" aria-hidden><circle r={5} fill="var(--s1)" fillOpacity={0.4} stroke="var(--s1)" strokeWidth={1.6} /></svg> Saved</span>
        <span><svg width="16" height="16" viewBox="-8 -8 16 16" aria-hidden><circle r={5.2} fill="var(--s2)" stroke="var(--surface)" strokeWidth={2} /></svg> Goal conceded</span>
        <span className="muted">Size = xG of the shot</span>
      </div>
      <svg viewBox="0 0 120 56" style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label={`${name}: on-target shots faced, seen from the pitch`}>
        <line x1={0} x2={120} y1={z(0)} y2={z(0)} stroke="#3d3f43" strokeWidth={0.5} />
        <path d={`M${x(36)} ${z(0)} V${z(2.67)} H${x(44)} V${z(0)}`} fill="none" stroke="#9a9ca1" strokeWidth={1} strokeLinejoin="round" />
        {[1, 2].map((h) => <line key={h} x1={x(36)} x2={x(44)} y1={z(h)} y2={z(h)} stroke="var(--grid)" strokeWidth={0.4} />)}
        {[37.33, 38.67, 40, 41.33, 42.67].map((v) => <line key={v} x1={x(v)} x2={x(v)} y1={z(0)} y2={z(2.67)} stroke="var(--grid)" strokeWidth={0.4} />)}
        {ord.map((s, i) => {
          const goal = s[2] === 1;
          return (
            <g key={i} onPointerMove={(e) => show(e, (<><div className="t-name">{goal ? "Goal conceded" : "Saved"} · {s[5]}′</div><div className="t-row"><span className="muted">xG</span><b>{s[3].toFixed(2)}</b></div></>))} onPointerLeave={hide}>
              <circle cx={x(s[0])} cy={z(s[1])} r={Math.max(r(s[3]) * 0.55, 2.2)} fill={goal ? "var(--s2)" : "var(--s1)"} fillOpacity={goal ? 1 : 0.4} stroke={goal ? "var(--surface)" : "var(--s1)"} strokeWidth={goal ? 0.9 : 0.8} />
              <circle cx={x(s[0])} cy={z(s[1])} r={5} fill="transparent" />
            </g>
          );
        })}
      </svg>
      {el}
    </div>
  );
}
