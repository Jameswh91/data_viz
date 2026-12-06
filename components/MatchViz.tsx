"use client";
import { useState } from "react";
import ShotMap, { ShotLegend } from "./ShotMap";
import type { Shot } from "@/lib/types";

export default function MatchViz({ home, away, shots }: { home: string; away: string; shots: Shot[] }) {
  const [sel, setSel] = useState<string | null>(null);
  const side = (team: string) => shots.filter((s) => s.team === team);
  const selShot = shots.find((s) => s.id === sel);
  return (
    <div className="fig">
      <h3 className="fig-title">Shot maps</h3>
      <p className="fig-sub">Every shot, attacking the goal at the top. Click a shot to reveal where the defenders and goalkeeper stood.</p>
      <ShotLegend color="var(--text-2)" />
      <div className="grid2" style={{ gap: 28 }}>
        <ShotMap label={`${home} — ${side(home).length} shots, ${side(home).reduce((a, s) => a + s.xg, 0).toFixed(2)} xG`}
          shots={side(home)} color="var(--s1)" selectedId={sel} onSelect={setSel} ariaLabel={`${home} shot map`} />
        <ShotMap label={`${away} — ${side(away).length} shots, ${side(away).reduce((a, s) => a + s.xg, 0).toFixed(2)} xG`}
          shots={side(away)} color="var(--s2)" selectedId={sel} onSelect={setSel} ariaLabel={`${away} shot map`} />
      </div>
      {selShot && (
        <p className="fig-note" aria-live="polite">
          <b style={{ color: "var(--text)" }}>{selShot.player}</b>, {selShot.min}′ — {selShot.xg.toFixed(2)} xG, {selShot.out.toLowerCase()}.
          Filled = teammates, hollow = opposition, square = goalkeeper.
        </p>
      )}
      <p className="fig-note">Shots from outside the cropped area (about 1% of all shots) are drawn on its lower edge.</p>
    </div>
  );
}
