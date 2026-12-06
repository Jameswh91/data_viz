"use client";
import Link from "next/link";
import { useState } from "react";
import { GRP_LABEL } from "@/lib/format";

export interface Neighbour { id: number; name: string; team: string; grp: string; comps: string[]; sim: number; href: string | null; traits: string[]; cmp?: string | null }

export default function SimilarPlayers({ name, grp, traits, weak, rows, n }: { name: string; grp: string; traits: string[]; weak: string[]; rows: Neighbour[]; n: number }) {
  const [same, setSame] = useState(true);
  const filt = rows.filter((r) => r.grp === grp);
  const fallback = same && filt.length < 5; // hybrid roles (e.g. wing-backs listed as midfielders) have few true position matches
  const shown = (same && !fallback ? filt : rows).slice(0, 8);
  return (
    <div className="fig">
      <h3 className="fig-title">Players who play like {name}</h3>
      <p className="fig-sub">Closest style matches among {n} outfield players across six tournaments (Euro 2020 and 2024, World Cups 2018 and 2022, Copa América 2024, AFCON 2023). Based on what they do on the ball, not how good they are.</p>
      <div className="trait-row">
        <span className="muted">Defined by</span> {traits.map((t) => <span key={t} className="chip chip-hi">{t}</span>)}
        {weak.length > 0 && <><span className="muted" style={{ marginLeft: 8 }}>Light on</span> {weak.map((t) => <span key={t} className="chip">{t}</span>)}</>}
      </div>
      <div className="seg" style={{ margin: "14px 0 10px" }} role="group" aria-label="Position filter">
        <button aria-pressed={!same} onClick={() => setSame(false)}>Any position</button>
        <button aria-pressed={same} onClick={() => setSame(true)}>Same position ({GRP_LABEL[grp]?.toLowerCase()})</button>
      </div>
      {fallback && <p className="fig-note" style={{ marginTop: 0 }}>Few players in this position share this profile, so all positions are shown.</p>}
      <ol className="sim-list">
        {shown.map((r) => (
          <li key={r.id}>
            <div className="sim-name">
              {r.href ? <Link href={r.href} className="strong">{r.name}</Link> : <span className="strong">{r.name}</span>}
              <span className="muted"> · {r.team} · {r.grp}</span>
              <div className="muted sim-sub">{r.comps.join(", ")}{r.traits.length ? ` · ${r.traits.slice(0, 2).join(", ")}` : ""}{r.cmp && <> · <Link href={r.cmp} className="sim-cmp" aria-label={`Compare ${name} with ${r.name}`}>Compare →</Link></>}</div>
            </div>
            <div className="sim-bar" aria-hidden><i style={{ width: `${r.sim}%` }} /></div>
            <div className="sim-val">{Math.round(r.sim)}</div>
          </li>
        ))}
      </ol>
      <p className="fig-note">Score: 100 is an identical profile, 0 is as different as a typical pair of players. Names without a link did not play at Euro 2024.</p>
    </div>
  );
}
