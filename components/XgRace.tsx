"use client";
import { useState } from "react";
import { line, curveStepAfter } from "d3-shape";
import { scaleLinear } from "d3-scale";
import { useTip } from "./Tip";
import { surname } from "@/lib/format";
import type { GoalEvt } from "@/lib/types";

const W = 600, H = 320, M = { l: 36, r: 70, t: 18, b: 30 };

function cumAt(tl: [number, number][], t: number) {
  let v = 0;
  for (const [tt, c] of tl) { if (tt <= t + 1e-6) v = c; else break; }
  return v;
}

export default function XgRace({
  home, away, timeline, goals, end, codes,
}: {
  codes: Record<string, string>; home: string; away: string; timeline: Record<string, [number, number][]>; goals: GoalEvt[]; end: number;
}) {
  const { ref, show, hide, el } = useTip();
  const [hover, setHover] = useState<number | null>(null);
  const maxX = Math.max(90, end);
  const maxY = Math.max(1, ...Object.values(timeline).map((t) => t[t.length - 1][1])) * 1.12;
  const x = scaleLinear().domain([0, maxX]).range([M.l, W - M.r]);
  const y = scaleLinear().domain([0, maxY]).range([H - M.b, M.t]).nice(4);
  const path = line<[number, number]>().x((d) => x(d[0])).y((d) => y(d[1])).curve(curveStepAfter);
  const colors: Record<string, string> = { [home]: "var(--s1)", [away]: "var(--s2)" };
  const ticks = [0, 15, 30, 45, 60, 75, 90, ...(maxX > 90 ? [105, 120] : [])].filter((t) => t <= maxX);

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const svg = e.currentTarget.ownerSVGElement!;
    const rect = svg.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * W;
    const t = Math.round(Math.min(maxX, Math.max(0, x.invert(sx))));
    setHover(t);
    const evts = goals.filter((g) => g.min === t);
    show(e, (
      <>
        <div className="t-h">{t}′</div>
        {[home, away].map((tm) => (
          <div className="t-row" key={tm}>
            <span><i className="t-key" style={{ background: colors[tm] }} />{tm}</span>
            <b>{cumAt(timeline[tm], t + 0.99).toFixed(2)}</b>
          </div>
        ))}
        {evts.map((g, i) => <div key={i} style={{ marginTop: 4 }}>⚽ {g.player} <span className="muted">({g.team})</span></div>)}
      </>
    ));
  };

  const endVals = [home, away].map((tm) => ({ tm, v: timeline[tm][timeline[tm].length - 1][1] }));
  // nudge end labels apart
  const ly = endVals.map((d) => y(d.v));
  if (Math.abs(ly[0] - ly[1]) < 14) { const mid = (ly[0] + ly[1]) / 2; const up = ly[0] <= ly[1]; ly[0] = mid + (up ? -7 : 7); ly[1] = mid + (up ? 7 : -7); }

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div className="legend">
        {[home, away].map((tm) => <span key={tm}><i className="line" style={{ background: colors[tm] }} />{tm}</span>)}
        <span><svg width="14" height="14" viewBox="-7 -7 14 14" aria-hidden><circle r={4.5} fill="var(--text-2)" stroke="var(--surface)" strokeWidth={1.5} /></svg> Goal</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img"
        aria-label={`Cumulative expected goals over time. ${home} ${endVals[0].v.toFixed(2)}, ${away} ${endVals[1].v.toFixed(2)}.`}>
        {y.ticks(4).map((t) => (
          <g key={t}>
            <line className="grid" x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} />
            <text className="tick" x={M.l - 8} y={y(t) + 4} textAnchor="end">{t.toFixed(1)}</text>
          </g>
        ))}
        {ticks.map((t) => <text key={t} className="tick" x={x(t)} y={H - 10} textAnchor="middle">{t}′</text>)}
        <line className="axis" x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} />
        <line x1={x(45)} x2={x(45)} y1={M.t} y2={H - M.b} stroke="#3a3b3d" strokeDasharray="3 4" />
        <text className="tick" x={x(45) + 4} y={M.t + 8}>HT</text>
        {[home, away].map((tm) => (
          <path key={tm} d={path(timeline[tm]) ?? ""} fill="none" stroke={colors[tm]} strokeWidth={2.25} strokeLinejoin="round" />
        ))}
        {goals.map((g, i) => {
          const t = g.min + g.sec / 60;
          const yv = g.og ? cumAt(timeline[g.team], t) : cumAt(timeline[g.team], t);
          return (
            <g key={i}>
              <circle cx={x(t)} cy={y(yv)} r={5.5} fill={colors[g.team]} stroke="var(--surface)" strokeWidth={2} />
              <text className="lab" x={x(t)} y={y(yv) - 11} textAnchor={t > maxX - 12 ? "end" : "middle"} style={{ paintOrder: "stroke", stroke: "var(--surface)", strokeWidth: 3 } as React.CSSProperties}>
                {g.og ? "OG" : surname(g.player)} {g.min}′
              </text>
            </g>
          );
        })}
        {endVals.map((d, i) => (
          <text key={d.tm} className="lab" x={W - M.r + 8} y={ly[i] + 4} style={{ fill: "var(--text)" }}>{codes[d.tm]} {d.v.toFixed(2)}</text>
        ))}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={M.t} y2={H - M.b} stroke="var(--text-2)" strokeWidth={1} />}
        <rect x={M.l} y={M.t} width={W - M.l - M.r} height={H - M.t - M.b} fill="transparent"
          onPointerMove={onMove} onPointerLeave={() => { setHover(null); hide(); }} />
      </svg>
      {el}
    </div>
  );
}
