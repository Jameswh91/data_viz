import type { Metadata } from "next";
import PlayersExplorer from "@/components/PlayersExplorer";
import { getPlayersFile } from "@/lib/data";

export const metadata: Metadata = { title: "Players" };

export default function PlayersPage() {
  const { players } = getPlayersFile();
  return (
    <div className="wrap" style={{ paddingTop: 56 }}>
      <div className="eyebrow">{players.length} players</div>
      <h1 style={{ fontSize: "clamp(2.2rem,5vw,3.6rem)", margin: "14px 0 10px" }}>Scorers, creators, and the lucky</h1>
      <p className="lede">Goals tell you who finished. xG and xA tell you who was getting the chances, and who was setting them up.</p>
      <PlayersExplorer players={players} />
    </div>
  );
}
