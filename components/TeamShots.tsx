"use client";
import { useState } from "react";
import ShotMap, { ShotLegend } from "./ShotMap";
import type { MapShot } from "./ShotMap";

const inBox = (s: MapShot) => s.x >= 102 && s.y >= 18 && s.y <= 62;

export default function TeamShots({ shotsFor, shotsAgainst, team = "", games = 1, conceded }: { shotsFor: MapShot[]; shotsAgainst?: MapShot[]; team?: string; games?: number; conceded?: number }) {
  const [mode, setMode] = useState<"for" | "against">("for");
  const [sel, setSel] = useState<string | null>(null);
  const shots = mode === "for" || !shotsAgainst ? shotsFor : shotsAgainst;
  const goals = shots.filter((s) => s.out === "Goal").length;
  const xg = shots.reduce((a, s) => a + s.xg, 0);
  const box = shots.length ? Math.round((100 * shots.filter(inBox).length) / shots.length) : 0;
  const big = shots.filter((s) => s.xg >= 0.3).length;
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
        <h3 className="fig-title">{!shotsAgainst ? "Every shot of the tournament" : mode === "for" ? "Every shot taken" : "Every shot faced"}</h3>
        {shotsAgainst && <div className="seg" role="group" aria-label="Shots for or against">
          <button aria-pressed={mode === "for"} onClick={() => { setMode("for"); setSel(null); }}>Shots for</button>
          <button aria-pressed={mode === "against"} onClick={() => { setMode("against"); setSel(null); }}>Shots against</button>
        </div>}
      </div>
      <p className="fig-sub">
        {mode === "for" || !shotsAgainst
          ? `${shots.length} shots, ${goals} goals, ${xg.toFixed(1)} xG. Click a shot for defender positions.`
          : `${team} faced ${shots.length} shots in ${games} games (${(shots.length / games).toFixed(1)} per game): ${goals} goals conceded from ${xg.toFixed(1)} xG against${conceded != null && conceded > goals ? ` (plus ${conceded - goals} own goal${conceded - goals > 1 ? "s" : ""}, which are not shots)` : ""}. Click a shot to see who was defending.`}
      </p>
      <ShotLegend color={mode === "for" ? "var(--s1)" : "var(--s2)"} />
      <ShotMap shots={shots} color={mode === "for" ? "var(--s1)" : "var(--s2)"} selectedId={sel} onSelect={setSel} labelGoals={mode === "against"}
        ariaLabel={mode === "for" ? `Shot map for ${team}` : `Shots faced by ${team}`} />
      <p className="fig-note">
        {mode === "for" || !shotsAgainst
          ? "Shots from outside the cropped area (about 1% of all shots) are drawn on its lower edge."
          : `${box}% of shots faced came from inside the box; ${big} were big chances (0.3+ xG). Shots are drawn attacking the top goal, so this is ${team}’s goal seen from the opposition’s end.`}
      </p>
    </>
  );
}
