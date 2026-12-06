import type { Metadata } from "next";
import MatchList from "@/components/MatchList";
import { getTournament } from "@/lib/data";

export const metadata: Metadata = { title: "Matches" };

export default function MatchesPage() {
  const t = getTournament();
  const teams = t.teams.map((x) => x.name).sort();
  return (
    <div className="wrap" style={{ paddingTop: 56 }}>
      <div className="eyebrow">51 matches</div>
      <h1 style={{ fontSize: "clamp(2.2rem,5vw,3.6rem)", margin: "14px 0 10px" }}>Every match, through the xG lens</h1>
      <p className="lede">The bar under each score splits expected goals — who created the better chances. Open any match for shot maps with defender positions, the xG race and team stats.</p>
      <div style={{ marginTop: 32 }}><MatchList matches={t.matches} teams={teams} /></div>
    </div>
  );
}
