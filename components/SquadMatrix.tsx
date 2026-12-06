"use client";
import { useState } from "react";
import { useTip } from "./Tip";
import type { SquadTeam } from "@/lib/types";
import { dateLabel } from "@/lib/format";

const ROW = 21, LABEL = 168, CELL = 78, GAP = 6, TOP = 62, TOT = 44;
const stageShort = (s: string) => (s === "Group Stage" ? "G" : s === "Round of 16" ? "R16" : s === "Quarter-finals" ? "QF" : s === "Semi-finals" ? "SF" : "F");

export default function SquadMatrix({ team, codes, teamName }: { team: SquadTeam; codes: Record<string, string>; teamName: string }) {
  const { ref, show, hide, el } = useTip();
  const [hot, setHot] = useState<number | null>(null);
  const n = team.matches.length;
  const W = LABEL + n * (CELL + GAP) + TOT;
  const H = TOP + team.players.length * ROW + 8;
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div className="legend">
        <span><i className="line" style={{ background: "var(--s1)" }} />Started (bar fills from the left)</span>
        <span><i className="line" style={{ background: "var(--s3)" }} />Came on (bar fills from the right)</span>
        <span className="muted">Bar length = share of the match played</span>
      </div>
      <div style={{ overflowX: "auto" }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", minWidth: 560, height: "auto", display: "block" }} role="img"
          aria-label={`Minutes played by every ${teamName} squad member in each match`}>
          {team.matches.map((m, j) => {
            const x0 = LABEL + j * (CELL + GAP);
            const ch = team.changes[j];
            return (
              <g key={m.id}>
                <text className="lab" x={x0 + CELL / 2} y={16} textAnchor="middle" style={{ fontSize: 12 }}>{codes[m.opp] ?? m.opp.slice(0, 3).toUpperCase()}</text>
                <text className="tick" x={x0 + CELL / 2} y={30} textAnchor="middle">{stageShort(m.stage)} · {dateLabel(m.date)}</text>
                <text className="tick" x={x0 + CELL / 2} y={48} textAnchor="middle" style={{ fill: ch != null && ch >= 5 ? "var(--text)" : "var(--text-2)", fontWeight: ch != null && ch >= 5 ? 700 : 400 }}>
                  {ch == null ? "—" : `${ch} change${ch === 1 ? "" : "s"}`}
                </text>
              </g>
            );
          })}
          <text className="tick" x={4} y={48}>Changes to the starting XI →</text>
          {team.players.map((p, i) => {
            const y = TOP + i * ROW;
            const dim = hot != null && hot !== p.id;
            return (
              <g key={p.id} style={{ opacity: dim ? 0.35 : 1 }}>
                {i % 2 === 0 && <rect x={0} y={y - 2} width={W} height={ROW} fill="#ffffff" fillOpacity={0.025} rx={3} />}
                <text className="tick" x={20} y={y + 12} textAnchor="end" style={{ fontFamily: "var(--mono)" }}>{p.num}</text>
                <text className="lab" x={28} y={y + 12} style={{ fontSize: 12, fill: p.total ? "var(--text)" : "var(--text-2)" }}>{p.name.length > 22 ? p.name.slice(0, 21) + "…" : p.name}</text>
                {p.mins.map((mn, j) => {
                  const x0 = LABEL + j * (CELL + GAP);
                  const end = team.matches[j].end;
                  const w = (mn / end) * CELL;
                  const st = p.starts[j] === 1;
                  const tipFn = (e: React.PointerEvent) => {
                    setHot(p.id);
                    show(e, (<>
                      <div className="t-name">{p.name}</div>
                      <div className="t-h">vs {team.matches[j].opp} · {team.matches[j].stage}</div>
                      <div className="t-row"><span className="muted">{mn === 0 ? "Did not play" : st ? "Started" : "Came on"}</span><b>{mn ? `${mn}′` : "—"}</b></div>
                    </>));
                  };
                  return (
                    <g key={j} onPointerMove={tipFn} onPointerLeave={() => { setHot(null); hide(); }}>
                      <rect x={x0} y={y} width={CELL} height={ROW - 6} rx={3} fill="var(--surface-2)" />
                      {mn > 0 && <rect x={st ? x0 : x0 + CELL - w} y={y} width={Math.max(w, 2)} height={ROW - 6} rx={3} fill={st ? "var(--s1)" : "var(--s3)"} />}
                      <rect x={x0} y={y - 2} width={CELL} height={ROW} fill="transparent" />
                    </g>
                  );
                })}
                <text className="tick" x={LABEL + n * (CELL + GAP) + TOT - 6} y={y + 12} textAnchor="end" style={{ fontFamily: "var(--mono)", fill: "var(--text)" }}>{p.total}</text>
              </g>
            );
          })}
          <text className="tick" x={LABEL + n * (CELL + GAP) + TOT - 6} y={48} textAnchor="end">Min</text>
        </svg>
      </div>
      {el}
    </div>
  );
}
