"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { useTip } from "./Tip";
import { placeLabels } from "@/lib/labels";

export interface MapPoint { id: number; name: string; grp: "DF" | "MF" | "FW"; team: string; x: number; y: number; euro24: boolean; min: number; traits: string[]; comps: string[] }

const W = 900, H = 620, PAD = 24;
const COL = { DF: "var(--s1)", MF: "var(--s3)", FW: "var(--s2)" } as const;
const NAME = { DF: "Defenders", MF: "Midfielders", FW: "Forwards" } as const;

function Mark({ g, cx, cy, r, ...rest }: { g: "DF" | "MF" | "FW"; cx: number; cy: number; r: number } & React.SVGProps<SVGElement>) {
  const p = { fill: COL[g], stroke: "var(--surface)", strokeWidth: 1.2, ...(rest as object) } as React.SVGProps<SVGPathElement>;
  if (g === "DF") return <circle cx={cx} cy={cy} r={r} {...(p as React.SVGProps<SVGCircleElement>)} />;
  if (g === "MF") return <rect x={cx - r * 0.9} y={cy - r * 0.9} width={r * 1.8} height={r * 1.8} {...(p as React.SVGProps<SVGRectElement>)} />;
  return <path d={`M${cx} ${cy - r * 1.15}L${cx + r * 1.05} ${cy + r * 0.8}L${cx - r * 1.05} ${cy + r * 0.8}Z`} {...p} />;
}

export default function PlayerMap({ points }: { points: MapPoint[] }) {
  const router = useRouter();
  const { ref, show, showEl, hide, el } = useTip();
  const [only24, setOnly24] = useState(true);
  const [hot, setHot] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [off, setOff] = useState<Set<string>>(new Set());
  const toggleGrp = (g: string) => setOff((o) => { const n = new Set(o); if (n.has(g)) n.delete(g); else n.add(g); return n; });

  const vis = useMemo(() => points.filter((p) => (!only24 || p.euro24) && !off.has(p.grp)), [points, only24, off]);
  // zoom to whatever is currently shown, so filtering by position spreads the points out
  const ext = vis.length ? vis : points;
  const xs = ext.map((p) => p.x), ys = ext.map((p) => p.y);
  const sx = scaleLinear().domain([Math.min(...xs), Math.max(...xs)]).range([PAD, W - PAD]);
  const sy = scaleLinear().domain([Math.min(...ys), Math.max(...ys)]).range([PAD, H - PAD]);

  const match = q.trim().length > 1 ? new Set(points.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase())).map((p) => p.id)) : null;

  // label the busiest Euro 2024 players so the map reads without hovering
  const labelled = useMemo(() => {
    const base = vis.filter((p) => p.euro24).sort((a, b) => b.min - a.min).slice(0, only24 ? 36 : 22);
    const extra = match ? points.filter((p) => match.has(p.id)) : [];
    const ids = new Set([...base, ...extra].map((p) => p.id));
    const items = vis.filter((p) => ids.has(p.id)).map((p) => ({ id: String(p.id), x: sx(p.x), y: sy(p.y), text: p.name.split(" ").slice(-1)[0], r: 5 }));
    return { items, placed: placeLabels(items, 11, { w: W, h: H }) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vis, match, only24, off]);

  const tipFor = (p: MapPoint) => (
    <>
      <div className="t-name">{p.name} <span className="muted" style={{ fontWeight: 400 }}>· {p.team}</span></div>
      <div className="t-h">{NAME[p.grp].replace(/s$/, "")} · {p.comps.join(", ")}</div>
      {p.traits.length > 0 && <div className="t-row"><span className="muted">Style</span><b style={{ fontFamily: "var(--sans)", fontWeight: 500, textAlign: "right" }}>{p.traits.slice(0, 2).join(", ")}</b></div>}
      <div className="t-h" style={{ marginTop: 4 }}>{p.euro24 ? "Click for the player page" : "Not at Euro 2024"}</div>
    </>
  );

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "center", marginBottom: 12 }}>
        <div className="pick" role="group" aria-label="Positions shown" style={{ margin: 0 }}>
          {(["DF", "MF", "FW"] as const).map((g) => (
            <button key={g} aria-pressed={!off.has(g)} onClick={() => toggleGrp(g)} title={off.has(g) ? `Show ${NAME[g].toLowerCase()}` : `Hide ${NAME[g].toLowerCase()}`}
              style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
              <svg width="12" height="12" viewBox="-7 -7 14 14" aria-hidden><Mark g={g} cx={0} cy={0} r={5.5} /></svg>{NAME[g]}
            </button>
          ))}
        </div>
        <div className="seg" role="group" aria-label="Which players">
          <button aria-pressed={only24} onClick={() => setOnly24(true)}>Euro 2024 squads</button>
          <button aria-pressed={!only24} onClick={() => setOnly24(false)}>All {points.length}</button>
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a player…" aria-label="Find a player" className="search" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img"
        aria-label="Map placing players close together when their on-ball style is similar">
        {vis.map((p) => {
          const dim = (hot != null && hot !== p.id) || (match != null && !match.has(p.id));
          const r = (match?.has(p.id) || hot === p.id) ? 7 : 4.6;
          return (
            <g key={p.id} tabIndex={p.euro24 ? 0 : -1} style={{ cursor: p.euro24 ? "pointer" : "default", outline: "none", opacity: dim ? 0.18 : p.euro24 ? 1 : 0.55 }}
              onPointerMove={(e) => { setHot(p.id); show(e, tipFor(p)); }} onPointerLeave={() => { setHot(null); hide(); }}
              onFocus={(e) => { setHot(p.id); showEl(e.currentTarget, tipFor(p)); }} onBlur={() => { setHot(null); hide(); }}
              onClick={() => p.euro24 && router.push(`/players/${p.id}`)}
              onKeyDown={(e) => { if (e.key === "Enter" && p.euro24) router.push(`/players/${p.id}`); }}>
              <circle cx={sx(p.x)} cy={sy(p.y)} r={11} fill="transparent" />
              <Mark g={p.grp} cx={sx(p.x)} cy={sy(p.y)} r={r} />
            </g>
          );
        })}
        {labelled.items.map((i) => {
          const l = labelled.placed.get(i.id);
          if (!l) return null;
          const id = Number(i.id);
          const dim = (hot != null && hot !== id) || (match != null && !match.has(id));
          return <text key={"l" + i.id} className="lab" x={l.x} y={l.y} textAnchor={l.anchor} style={{ opacity: dim ? 0.2 : 1, pointerEvents: "none", paintOrder: "stroke", stroke: "var(--surface)", strokeWidth: 3 }}>{i.text}</text>;
        })}
      </svg>
      <p className="fig-note">Axes have no units: distance is the only thing that means something. Nearby players have similar on-ball profiles (t-SNE projection of {points.length} players, each with 360+ minutes).</p>
      {el}
    </div>
  );
}
