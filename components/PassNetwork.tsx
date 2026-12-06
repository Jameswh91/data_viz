"use client";
import { useState } from "react";
import FullPitch from "./FullPitch";
import { useTip } from "./Tip";
import type { TeamNet } from "@/lib/types";

export function NetworkMap({ net, color, team, minPasses }: { net: TeamNet; color: string; team: string; minPasses: number }) {
  const { ref, show, showEl, hide, el } = useTip();
  const [hot, setHot] = useState<number | null>(null);
  const byId = new Map(net.nodes.map((n) => [n.id, n]));
  const edges = net.edges.filter((e) => e.n >= minPasses);
  const maxE = Math.max(1, ...net.edges.map((e) => e.n));
  const r = (n: number) => 1.9 + Math.sqrt(n) * 0.5;
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <FullPitch label={`${team} pass network`}>
        {edges.map((e) => {
          const a = byId.get(e.a)!, b = byId.get(e.b)!;
          const on = hot == null || hot === e.a || hot === e.b;
          return (
            <line key={`${e.a}-${e.b}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeLinecap="round"
              strokeWidth={0.35 + (e.n / maxE) * 2.2} strokeOpacity={on ? 0.6 : 0.08}
              onPointerMove={(ev) => show(ev, (<><div className="t-name">{a.name} ↔ {b.name}</div><div className="t-row"><span className="muted">Completed passes</span><b>{e.n}</b></div></>))} onPointerLeave={hide} />
          );
        })}
        {net.nodes.map((n) => {
          const tip = (<><div className="t-name">{n.name}</div><div className="t-row"><span className="muted">Passes</span><b>{n.n}</b></div><div className="t-row"><span className="muted">Avg position</span><b>{n.x.toFixed(0)}, {n.y.toFixed(0)}</b></div></>);
          return (
            <g key={n.id} tabIndex={0} role="img" aria-label={`${n.name}, ${n.n} passes`} style={{ outline: "none", opacity: hot != null && hot !== n.id && !edges.some((e) => (e.a === hot && e.b === n.id) || (e.b === hot && e.a === n.id)) ? 0.35 : 1 }}
              onPointerMove={(ev) => { setHot(n.id); show(ev, tip); }} onPointerLeave={() => { setHot(null); hide(); }}
              onFocus={(ev) => { setHot(n.id); showEl(ev.currentTarget, tip); }} onBlur={() => { setHot(null); hide(); }}>
              <circle cx={n.x} cy={n.y} r={r(n.n) + 2} fill="transparent" />
              <circle cx={n.x} cy={n.y} r={r(n.n)} fill={color} stroke="var(--surface)" strokeWidth={0.6} />
              <text x={n.x} y={n.y + 1.15} textAnchor="middle" fontSize={3.1} fontWeight={700} style={{ fill: "#0e0f10", pointerEvents: "none" }}>{n.num}</text>
            </g>
          );
        })}
      </FullPitch>
      {el}
    </div>
  );
}

export default function PassNetworks({ home, away, nets }: { home: string; away: string; nets: Record<string, TeamNet> }) {
  const [min, setMin] = useState(5);
  const cap = (t: string) => {
    const n = nets[t];
    const sh = n.shape;
    return (
      <div className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>
        {n.until ? `Starting XI until the first substitution (${n.until}′).` : "Full match, no substitutions."}
        {sh && <> Defensive line {sh.defline.toFixed(0)} yds from goal · team height {sh.height.toFixed(0)} · length {sh.length.toFixed(0)}.</>}
      </div>
    );
  };
  return (
    <div className="fig">
      <h3 className="fig-title">Pass networks</h3>
      <p className="fig-sub">Dots are average positions (sized by passes); lines are completed passes between two players. Both teams attack left to right.</p>
      <div className="controls" style={{ marginBottom: 12 }}>
        <span className="muted" style={{ fontSize: 13 }}>Show links with at least</span>
        <div className="seg" role="group" aria-label="Minimum passes per link">
          {[3, 5, 8].map((v) => <button key={v} aria-pressed={min === v} onClick={() => setMin(v)}>{v} passes</button>)}
        </div>
      </div>
      <div className="grid2" style={{ gap: 28 }}>
        {[[home, "var(--s1)"], [away, "var(--s2)"]].map(([t, c]) => (
          <div key={t}>
            <div style={{ font: "600 14px var(--sans)", marginBottom: 6 }}>{t}</div>
            <NetworkMap net={nets[t]} color={c} team={t} minPasses={min} />
            {cap(t)}
          </div>
        ))}
      </div>
    </div>
  );
}
