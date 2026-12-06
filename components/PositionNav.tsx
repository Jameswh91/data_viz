import Link from "next/link";
import { getPlayersFile } from "@/lib/data";
import { GRP_LABEL } from "@/lib/format";
import { POS_ORDER, SLUG_OF } from "@/lib/positions";

const BLURB: Record<string, string> = {
  GK: "Shot-stopping, claims, distribution", DF: "Winning the ball, clearing it, building out",
  MF: "Progressing, creating, ball-winning", FW: "Goals, chances, carrying",
};

/** Four position cards linking to /players/positions/<slug>. */
export default function PositionNav({ active }: { active?: string }) {
  const { players } = getPlayersFile();
  return (
    <nav className="posnav" aria-label="Browse players by position">
      {POS_ORDER.map((g) => (
        <Link key={g} href={`/players/positions/${SLUG_OF[g]}`} aria-current={active === g ? "page" : undefined}>
          <div className="n">{GRP_LABEL[g]}</div>
          <div className="s">{players.filter((p) => p.grp === g).length} players · {BLURB[g]}</div>
        </Link>
      ))}
    </nav>
  );
}
