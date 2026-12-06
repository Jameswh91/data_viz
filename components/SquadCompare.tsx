"use client";
import Link from "next/link";
import { useState } from "react";
import { useTip } from "./Tip";
import { slug } from "@/lib/slug";
import type { Squads, TeamRow } from "@/lib/types";

const METRICS = [
  { k: "avg_changes", label: "Rotation", title: "Average changes to the starting XI between matches", unit: "", d: 1, note: "More = bigger rotation" },
  { k: "used", label: "Players used", title: "Squad members who played at least one minute (of 26)", unit: "", d: 0, note: "More = deeper use of the squad" },
  { k: "top11", label: "Core minutes", title: "Share of minutes played by the 11 most-used players", unit: "%", d: 0, note: "Higher = a settled, narrow core" },
  { k: "avg_sub_min", label: "Sub timing", title: "Average minute of a substitution", unit: "′", d: 0, note: "Higher = changes made later" },
] as const;

export default function SquadCompare({ squads, teams }: { squads: Squads; teams: TeamRow[] }) {
  const [k, setK] = useState<(typeof METRICS)[number]["k"]>("avg_changes");
  const { ref, show, hide, el } = useTip();
  const meta = METRICS.find((m) => m.k === k)!;
  const val = (t: TeamRow) => {
    const m = squads[t.name].metrics;
    return k === "top11" ? (m.top11_share ?? 0) * 100 : k === "avg_changes" ? m.avg_changes : k === "used" ? m.used : (m.avg_sub_min ?? 0);
  };
  const rows = [...teams].sort((a, b) => val(b) - val(a));
  const max = Math.max(...rows.map(val));
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div className="controls">
        <div className="seg" role="group" aria-label="Metric">
          {METRICS.map((m) => <button key={m.k} aria-pressed={k === m.k} onClick={() => setK(m.k)}>{m.label}</button>)}
        </div>
      </div>
      <p className="fig-sub" aria-live="polite">{meta.title}. {meta.note}.</p>
      <div role="list">
        {rows.map((t) => {
          const v = val(t);
          const m = squads[t.name].metrics;
          return (
            <Link key={t.name} href={`/teams/${slug(t.name)}`} role="listitem" aria-label={`${t.name}: ${v.toFixed(meta.d)}${meta.unit}`}
              onPointerMove={(e) => show(e, (<>
                <div className="t-name">{t.name} <span className="muted" style={{ fontWeight: 400 }}>· {t.p} matches</span></div>
                <div className="t-row"><span className="muted">Avg XI changes</span><b>{m.avg_changes.toFixed(1)}</b></div>
                <div className="t-row"><span className="muted">Players used</span><b>{m.used} / {m.squad}</b></div>
                <div className="t-row"><span className="muted">Core-11 minutes</span><b>{((m.top11_share ?? 0) * 100).toFixed(0)}%</b></div>
                <div className="t-row"><span className="muted">Avg sub minute</span><b>{m.avg_sub_min ?? "—"}</b></div>
              </>))} onPointerLeave={hide}
              style={{ display: "grid", gridTemplateColumns: "112px 1fr 52px", gap: 10, alignItems: "center", padding: "4px 0", fontSize: 13 }}>
              <span style={{ fontWeight: t.champion ? 700 : 400, color: t.champion ? "var(--text)" : "var(--text-2)" }}>{t.name}</span>
              <span aria-hidden style={{ display: "block", height: 10 }}>
                <i style={{ display: "block", height: 10, width: `${Math.max(1, (v / max) * 100)}%`, borderRadius: "0 5px 5px 0", background: t.champion ? "var(--s1)" : "var(--mute)", transition: "width .4s" }} />
              </span>
              <span className="num" style={{ textAlign: "right", fontSize: 12 }}>{v.toFixed(meta.d)}{meta.unit}</span>
            </Link>
          );
        })}
      </div>
      <div className="legend" style={{ marginTop: 12, marginBottom: 0 }}><span><i style={{ background: "var(--s1)" }} /> Champions</span><span><i style={{ background: "var(--mute)" }} /> Other teams</span></div>
      {el}
    </div>
  );
}
