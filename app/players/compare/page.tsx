import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import CompareView, { type CmpGroup } from "@/components/CompareView";
import { getPlayersFile, getPositions } from "@/lib/data";

export const metadata: Metadata = { title: "Compare two players", description: "Two players, side by side on per-90 measures and percentiles within their position." };

export default function ComparePage() {
  const { players } = getPlayersFile();
  const pos = getPositions();
  const groups = {} as Record<"FW" | "MF" | "DF", CmpGroup>;
  for (const g of ["FW", "MF", "DF"] as const) {
    const keys = pos.metrics[g].map((m) => m.k);
    const rows = players.filter((p) => p.grp === g && pos.players[String(p.id)]?.pct).map((p) => {
      const pp = pos.players[String(p.id)];
      return {
        id: p.id, name: p.name, team: p.team, code: p.code, min: p.min, rank: pp.rank ?? 99,
        per90: Object.fromEntries(keys.map((k) => [k, pp.per90[k]])), pct: Object.fromEntries(keys.map((k) => [k, pp.pct![k]])),
      };
    }).sort((a, b) => a.rank - b.rank);
    groups[g] = { metrics: pos.metrics[g], minMinutes: pos.min_minutes, players: rows };
  }
  return (
    <div className="wrap" style={{ paddingTop: 40 }}>
      <Link href="/players" className="muted" style={{ fontSize: 13 }}>← All players</Link>
      <div className="eyebrow" style={{ marginTop: 24 }}>Player comparison</div>
      <h1 style={{ margin: "12px 0 10px", fontSize: "clamp(2.2rem,5vw,3.6rem)" }}>They look similar. Where do they differ?</h1>
      <p className="lede">Pick two players in the same position. Each row shows both players’ percentile among their position group, with the per-90 figure behind it.</p>
      <Suspense fallback={<div className="fig" style={{ marginTop: 28, minHeight: 320 }} />}>
        <CompareView groups={groups} defaults={{ grp: "FW", a: 316046, b: 68574 }} />
      </Suspense>
    </div>
  );
}
