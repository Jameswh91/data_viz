"use client";
import { scaleLinear } from "d3-scale";
import { useTip } from "./Tip";
import type { SquadTeam } from "@/lib/types";

const W = 600, ROW = 28, M = { l: 70, r: 14, t: 8, b: 26 };

export default function SubTimings({ team, codes }: { team: SquadTeam; codes: Record<string, string> }) {
  const { ref, show, hide, el } = useTip();
  const maxM = Math.max(95, ...team.matches.map((m) => m.end));
  const x = scaleLinear().domain([0, maxM]).range([M.l, W - M.r]);
  const H = M.t + team.matches.length * ROW + M.b;
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label="Minute of each substitution, match by match">
        {[0, 15, 30, 45, 60, 75, 90, ...(maxM > 100 ? [105, 120] : [])].filter((t) => t <= maxM).map((t) => (
          <g key={t}><line className="grid" x1={x(t)} x2={x(t)} y1={M.t} y2={H - M.b} /><text className="tick" x={x(t)} y={H - 8} textAnchor="middle">{t}′</text></g>
        ))}
        {team.matches.map((m, j) => {
          const y = M.t + j * ROW + ROW / 2;
          const subs = team.subs[j] ?? [];
          const seen: Record<number, number> = {};
          return (
            <g key={m.id}>
              <text className="lab" x={M.l - 10} y={y + 4} textAnchor="end" style={{ fontSize: 12 }}>{codes[m.opp] ?? m.opp}</text>
              <line x1={x(0)} x2={x(m.end)} y1={y} y2={y} stroke="#3a3b3d" strokeWidth={1} />
              {subs.map((mn, i) => {
                const c = (seen[mn] = (seen[mn] ?? 0) + 1) - 1;
                return (
                  <g key={i} onPointerMove={(e) => show(e, <><div className="t-name">Substitution {mn}′</div><div className="t-h">vs {m.opp}</div></>)} onPointerLeave={hide}>
                    <circle cx={x(mn)} cy={y - 5 + c * 4} r={9} fill="transparent" />
                    <circle cx={x(mn)} cy={y - 5 + c * 4} r={4.2} fill="var(--s3)" stroke="var(--surface)" strokeWidth={1.5} />
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      {el}
    </div>
  );
}
