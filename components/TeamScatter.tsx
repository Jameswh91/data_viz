"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { scaleLinear } from "d3-scale";
import { useTip } from "./Tip";
import { placeLabels } from "@/lib/labels";
import { slug } from "@/lib/slug";
import type { TeamRow } from "@/lib/types";

const W = 640, H = 500, M = { l: 52, r: 24, t: 28, b: 50 };

export default function TeamScatter({ teams }: { teams: TeamRow[] }) {
  const router = useRouter();
  const { ref, show, showEl, hide, el } = useTip();
  const [hot, setHot] = useState<string | null>(null);
  const pts = teams.map((t) => ({ t, xf: t.xgf / t.p, xa: t.xga / t.p }));
  const xs = pts.map((p) => p.xf), ys = pts.map((p) => p.xa);
  const x = scaleLinear().domain([Math.floor(Math.min(...xs) * 5) / 5 - 0.05, Math.ceil(Math.max(...xs) * 5) / 5 + 0.05]).range([M.l, W - M.r]);
  // reversed: fewer xG conceded is up
  const y = scaleLinear().domain([Math.ceil(Math.max(...ys) * 5) / 5 + 0.05, Math.floor(Math.min(...ys) * 5) / 5 - 0.05]).range([H - M.b, M.t]);
  const avgF = xs.reduce((a, b) => a + b, 0) / xs.length;
  const avgA = ys.reduce((a, b) => a + b, 0) / ys.length;
  const order = [...pts].sort((a, b) => Number(b.t.champion) - Number(a.t.champion) || (b.xf - b.xa) - (a.xf - a.xa));
  const labels = placeLabels(order.map((p) => ({ id: p.t.name, x: x(p.xf), y: y(p.xa), text: p.t.code, r: p.t.champion ? 7 : 5 })), 11, { w: W, h: H });

  const tipFor = (p: (typeof pts)[number]) => (
    <>
      <div className="t-name">{p.t.name} <span className="muted" style={{ fontWeight: 400 }}>· {p.t.p} games</span></div>
      <div className="t-row"><span className="muted">xG for / game</span><b>{p.xf.toFixed(2)}</b></div>
      <div className="t-row"><span className="muted">xG against / game</span><b>{p.xa.toFixed(2)}</b></div>
      <div className="t-row"><span className="muted">Goals scored–conceded</span><b>{p.t.gf}–{p.t.ga}</b></div>
    </>
  );

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div className="legend">
        <span><i style={{ background: "var(--s1)" }} /> Champions (Spain)</span>
        <span><i style={{ background: "var(--mute)" }} /> Other teams</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img"
        aria-label="Scatter of expected goals created versus conceded per game for the 24 teams">
        {x.ticks(5).map((t) => <g key={"x" + t}><line className="grid" x1={x(t)} x2={x(t)} y1={M.t} y2={H - M.b} /><text className="tick" x={x(t)} y={H - M.b + 18} textAnchor="middle">{t.toFixed(1)}</text></g>)}
        {y.ticks(5).map((t) => <g key={"y" + t}><line className="grid" x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} /><text className="tick" x={M.l - 8} y={y(t) + 4} textAnchor="end">{t.toFixed(1)}</text></g>)}
        <line x1={x(avgF)} x2={x(avgF)} y1={M.t} y2={H - M.b} stroke="#4a4b4e" strokeDasharray="4 4" />
        <line x1={M.l} x2={W - M.r} y1={y(avgA)} y2={y(avgA)} stroke="#4a4b4e" strokeDasharray="4 4" />
        <text className="tick" x={(M.l + W - M.r) / 2} y={H - 8} textAnchor="middle">xG created per game →</text>
        <text className="tick" transform={`translate(14 ${(M.t + H - M.b) / 2}) rotate(-90)`} textAnchor="middle">← xG conceded per game (inverted: up is better)</text>
        {order.slice().reverse().map((p) => {
          const c = p.t.champion;
          const dim = hot && hot !== p.t.name;
          return (
            <g key={p.t.name} tabIndex={0} role="link" aria-label={`${p.t.name}: ${p.xf.toFixed(2)} xG created, ${p.xa.toFixed(2)} conceded per game`}
              style={{ cursor: "pointer", outline: "none", opacity: dim ? 0.35 : 1 }}
              onPointerMove={(e) => { setHot(p.t.name); show(e, tipFor(p)); }} onPointerLeave={() => { setHot(null); hide(); }}
              onFocus={(e) => { setHot(p.t.name); showEl(e.currentTarget, tipFor(p)); }} onBlur={() => { setHot(null); hide(); }}
              onClick={() => router.push(`/teams/${slug(p.t.name)}`)}
              onKeyDown={(e) => { if (e.key === "Enter") router.push(`/teams/${slug(p.t.name)}`); }}>
              <circle cx={x(p.xf)} cy={y(p.xa)} r={14} fill="transparent" />
              <circle cx={x(p.xf)} cy={y(p.xa)} r={c ? 7 : 5} fill={c ? "var(--s1)" : "var(--mute)"} stroke="var(--surface)" strokeWidth={2} />
            </g>
          );
        })}
        {order.map((p) => {
          const l = labels.get(p.t.name);
          if (!l) return null;
          return <text key={"l" + p.t.name} className="lab" x={l.x} y={l.y} textAnchor={l.anchor} style={{ fontWeight: p.t.champion ? 700 : 500, opacity: hot && hot !== p.t.name ? 0.35 : 1, pointerEvents: "none" }}>{p.t.code}</text>;
        })}
      </svg>
      {el}
    </div>
  );
}
