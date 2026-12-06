import type { Metadata } from "next";
import PlayersExplorer from "@/components/PlayersExplorer";
import { getGks, getPlayersFile, getSimilar } from "@/lib/data";
import PlayerMap, { type MapPoint } from "@/components/PlayerMap";
import Diverge from "@/components/Diverge";
import PositionNav from "@/components/PositionNav";

export const metadata: Metadata = { title: "Players" };

export default function PlayersPage() {
  const { players } = getPlayersFile();
  const gks = getGks().filter((g) => g.shots_all >= 25).sort((a, b) => b.prevented - a.prevented);
  const sim = getSimilar();
  const have = new Set(players.map((x) => x.id));
  const points: MapPoint[] = sim.players.map((q) => ({ id: q.id, name: q.name, grp: q.grp as MapPoint["grp"], team: q.team, x: q.x, y: q.y, euro24: have.has(q.id), min: q.min, traits: q.traits.map((t) => t.label), comps: q.comps }));
  return (
    <div className="wrap" style={{ paddingTop: 56 }}>
      <div className="eyebrow">{players.length} players</div>
      <h1 style={{ fontSize: "clamp(2.2rem,5vw,3.6rem)", margin: "14px 0 10px" }}>Scorers, creators, and the lucky</h1>
      <p className="lede">Goals tell you who finished. xG and xA tell you who was getting the chances, and who was setting them up.</p>
      <PositionNav />
      <PlayersExplorer players={players} />
      <div className="section">
        <div className="section-head"><div><h2>Player-style map</h2><p>Every outfield player with 360+ minutes across Euro 2020 and 2024, the 2018 and 2022 World Cups, Copa América 2024 and AFCON 2023, placed by how they play. Click a Euro 2024 player for their page, or find a player and see who sits nearby.</p></div></div>
        <div className="fig"><PlayerMap points={points} /></div>
      </div>
      <div className="section">
        <div className="section-head"><div><h2>Goalkeepers</h2><p>Goals conceded against the quality of every shot faced: xG faced minus goals conceded. Positive means the keeper beat the model. Keepers who faced 25+ shots.</p></div></div>
        <div className="fig" style={{ maxWidth: 640 }}>
          <Diverge rows={gks.map((g) => ({ label: g.name, v: g.prevented, id: g.id }))} posLabel="Conceded fewer than expected" negLabel="Conceded more" href={(id) => `/players/${id}`} fmt={(v) => (v > 0 ? "+" : "−") + Math.abs(v).toFixed(1)} />
        </div>
      </div>
    </div>
  );
}
