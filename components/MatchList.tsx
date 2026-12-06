"use client";
import { useMemo, useState } from "react";
import MatchCard from "./MatchCard";
import type { MatchSummary } from "@/lib/types";
import { STAGES } from "@/lib/format";

export default function MatchList({ matches, teams }: { matches: MatchSummary[]; teams: string[] }) {
  const [stage, setStage] = useState<string>("All");
  const [team, setTeam] = useState<string>("");
  const list = useMemo(
    () => matches.filter((m) => (stage === "All" || m.stage === stage) && (!team || m.home === team || m.away === team)),
    [matches, stage, team],
  );
  return (
    <>
      <div className="controls">
        <div className="seg" role="group" aria-label="Stage">
          {["All", ...STAGES].map((s) => (
            <button key={s} aria-pressed={stage === s} onClick={() => setStage(s)}>{s === "Group Stage" ? "Groups" : s === "Quarter-finals" ? "QF" : s === "Semi-finals" ? "SF" : s === "Round of 16" ? "R16" : s}</button>
          ))}
        </div>
        <select className="input" aria-label="Team" value={team} onChange={(e) => setTeam(e.target.value)}>
          <option value="">All teams</option>
          {teams.map((t) => <option key={t}>{t}</option>)}
        </select>
        <span className="muted num" style={{ fontSize: 12 }}>{list.length} matches</span>
      </div>
      <div className="mgrid">{list.map((m) => <MatchCard key={m.id} m={m} />)}</div>
    </>
  );
}
