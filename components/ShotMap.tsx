"use client";
import Pitch, { px, py } from "./Pitch";
import { useTip } from "./Tip";
import { surname } from "@/lib/format";

export interface MapShot {
  id: string; min: number; x: number; y: number; xg: number; out: string; body: string; type: string; pen: boolean;
  player?: string; ff?: [number, number, 0 | 1, 0 | 1][]; end?: number[]; match?: string;
}

export const outcomeKind = (o: string): "goal" | "on" | "off" =>
  o === "Goal" ? "goal" : o === "Saved" || o === "Saved to Post" ? "on" : "off";

export const OUT_LABEL: Record<string, string> = {
  Goal: "Goal", Saved: "Saved", "Saved to Post": "Saved (post)", Blocked: "Blocked", "Off T": "Off target",
  Post: "Hit the post", "Saved Off Target": "Saved, off target", Wayward: "Wayward",
};

const radius = (xg: number) => 0.9 + Math.sqrt(xg) * 3.4;
const LABEL_FS = 2.7;

/** Place goal labels beside their markers, nudging vertically so no two labels overlap. */
function goalLabels(shots: MapShot[]) {
  const placed: { x0: number; x1: number; y0: number; y1: number }[] = [];
  const out: { id: string; x: number; y: number; anchor: "start" | "end"; text: string }[] = [];
  const goals = shots.filter((s) => s.out === "Goal").sort((a, b) => a.x - b.x);
  for (const s of goals) {
    const cx = px(s.y), cy = py(s.x);
    const text = `${s.player ? surname(s.player) : "Goal"} ${s.min}'`;
    const w = text.length * 1.55;
    const right = cx < 44;
    const x = cx + (right ? 1 : -1) * (radius(s.xg) + 1.2);
    const x0 = right ? x : x - w, x1 = right ? x + w : x;
    for (const dy of [0, 4, -4, 8, -8, 12]) {
      const y = cy + 1.1 + dy;
      const y0 = y - LABEL_FS, y1 = y + 1;
      if (!placed.some((p) => x0 < p.x1 && x1 > p.x0 && y0 < p.y1 && y1 > p.y0)) {
        placed.push({ x0, x1, y0, y1 });
        out.push({ id: s.id, x, y, anchor: right ? "start" : "end", text });
        break;
      }
    }
  }
  return out;
}

export function ShotLegend({ color }: { color: string }) {
  const sw = (k: "goal" | "on" | "off") => (
    <svg width="16" height="16" viewBox="-8 -8 16 16" aria-hidden>
      <circle r={5.2} fill={k === "off" ? "none" : color} fillOpacity={k === "on" ? 0.4 : 1} stroke={k === "goal" ? "var(--surface)" : color} strokeWidth={k === "goal" ? 2 : 1.6} />
    </svg>
  );
  return (
    <div className="legend">
      <span>{sw("goal")} Goal</span>
      <span>{sw("on")} On target</span>
      <span>{sw("off")} Off target / blocked</span>
      <span className="muted">Size = xG</span>
    </div>
  );
}

export default function ShotMap({
  shots, color, label, selectedId, onSelect, labelGoals = true, ariaLabel,
}: {
  shots: MapShot[]; color: string; label?: string; selectedId?: string | null;
  onSelect?: (id: string | null) => void; labelGoals?: boolean; ariaLabel: string;
}) {
  const { ref, show: showTip, showEl: showElTip, hide, el } = useTip();
  const sel = shots.find((s) => s.id === selectedId);
  // While a shot is selected its details sit below the pitch, and hover tips would cover the player positions.
  const show: typeof showTip = (e, c) => { if (!sel) showTip(e, c); };
  const showEl: typeof showElTip = (e, c) => { if (!sel) showElTip(e, c); };
  // draw big-xG last so they sit on top; selected topmost
  const ordered = [...shots].sort((a, b) => a.xg - b.xg);

  const tipContent = (s: MapShot) => (
    <>
      <div className="t-name">{s.player ?? "Shot"} <span className="muted" style={{ fontWeight: 400 }}>{s.min}'</span></div>
      <div className="t-row"><span className="muted">xG</span><b>{s.xg.toFixed(2)}</b></div>
      <div className="t-row"><span className="muted">Outcome</span><b style={{ fontFamily: "var(--sans)" }}>{OUT_LABEL[s.out] ?? s.out}</b></div>
      <div className="t-row"><span className="muted">{s.pen ? "Penalty" : s.type}</span><span>{s.body}</span></div>
      {s.ff ? <div className="t-h" style={{ marginTop: 4 }}>Click to see defender positions</div> : null}
    </>
  );

  const renderShot = (s: MapShot) => {
    const k = outcomeKind(s.out);
    const r = radius(s.xg);
    const cx = px(s.y), cy = py(s.x);
    const isSel = s.id === selectedId;
    const dim = !!sel && !isSel;
    return (
      <g key={s.id} tabIndex={0} role="button" aria-pressed={isSel} aria-label={`${s.player ?? "Shot"} ${s.min} minutes, xG ${s.xg.toFixed(2)}, ${OUT_LABEL[s.out] ?? s.out}`}
        style={{ cursor: s.ff ? "pointer" : "default", outline: "none", opacity: dim ? 0.16 : 1, transition: "opacity .15s" }}
        onPointerMove={(e) => show(e, tipContent(s))} onPointerLeave={hide}
        onFocus={(e) => showEl(e.currentTarget, tipContent(s))} onBlur={hide}
        onClick={() => onSelect?.(isSel ? null : s.id)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect?.(isSel ? null : s.id); } else if (e.key === "Escape") onSelect?.(null); }}>
        <circle cx={cx} cy={cy} r={Math.max(r + 1.6, 3)} fill="transparent" />
        <circle cx={cx} cy={cy} r={r}
          fill={k === "off" ? "none" : color} fillOpacity={k === "on" ? 0.4 : 1}
          stroke={k === "goal" ? "var(--surface)" : color} strokeWidth={k === "goal" ? 0.55 : 0.5}
          strokeOpacity={1} />
        {isSel && <circle cx={cx} cy={cy} r={r + 1.1} fill="none" stroke="var(--accent)" strokeWidth={0.45} />}
      </g>
    );
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      {label ? <div style={{ font: "600 14px var(--sans)", marginBottom: 6 }}>{label}</div> : null}
      <Pitch label={ariaLabel}>
        {ordered.filter((s) => s.id !== selectedId).map((s) => renderShot(s))}
        {sel?.ff && (
          <g style={{ pointerEvents: "none" }}>
            {sel.end && (
              <line x1={px(sel.y)} y1={py(sel.x)} x2={px(sel.end[1])} y2={py(sel.end[0])} stroke={color} strokeWidth={0.35} strokeDasharray="1 0.8" />
            )}
            {sel.ff.map((f, i) => (
              <g key={i}>
                {f[3] ? (
                  <rect x={px(f[1]) - 1.1} y={py(f[0]) - 1.1} width={2.2} height={2.2} fill={f[2] ? color : "#0e0f10"} stroke={f[2] ? "var(--surface)" : "#a9aaad"} strokeWidth={0.4} />
                ) : (
                  <circle cx={px(f[1])} cy={py(f[0])} r={1.05} fill={f[2] ? color : "#0e0f10"} stroke={f[2] ? "var(--surface)" : "#a9aaad"} strokeWidth={0.4} />
                )}
              </g>
            ))}
          </g>
        )}
        {sel && renderShot(sel)}
        {labelGoals && goalLabels(shots).filter((l) => !sel || l.id === sel.id).map((l) => (
          <text key={"l" + l.id} x={l.x} y={l.y} textAnchor={l.anchor} fontSize={LABEL_FS} fontWeight={600}
            style={{ fill: "var(--text)", paintOrder: "stroke", stroke: "var(--surface)", strokeWidth: 0.9 } as React.CSSProperties}>
            {l.text}
          </text>
        ))}
      </Pitch>
      {sel && (
        <div className="shot-focus" role="status">
          <div>
            <div><b>{sel.player ?? "Shot"} {sel.min}'</b> · {sel.xg.toFixed(2)} xG · {OUT_LABEL[sel.out] ?? sel.out}</div>
            <div className="muted">{sel.pen ? "Penalty" : sel.type}, {sel.body.toLowerCase()}.{sel.ff ? " Filled = teammates, hollow = opposition, square = goalkeeper." : ""}</div>
          </div>
          <button onClick={() => onSelect?.(null)} aria-label="Clear selected shot">Clear ✕</button>
        </div>
      )}
      {el}
    </div>
  );
}
