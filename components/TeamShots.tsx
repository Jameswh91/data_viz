"use client";
import { useState } from "react";
import ShotMap, { ShotLegend } from "./ShotMap";
import type { MapShot } from "./ShotMap";

export default function TeamShots({ shots }: { shots: MapShot[] }) {
  const [sel, setSel] = useState<string | null>(null);
  const goals = shots.filter((s) => s.out === "Goal").length;
  const xg = shots.reduce((a, s) => a + s.xg, 0);
  return (
    <>
      <h3 className="fig-title">Every shot of the tournament</h3>
      <p className="fig-sub">{shots.length} shots, {goals} goals, {xg.toFixed(1)} xG. Click a shot for defender positions.</p>
      <ShotLegend color="var(--s1)" />
      <ShotMap shots={shots} color="var(--s1)" selectedId={sel} onSelect={setSel} labelGoals={false} ariaLabel="Shot map for the whole tournament" />
      <p className="fig-note">Shots from outside the cropped area (about 1% of all shots) are drawn on its lower edge.</p>
    </>
  );
}
