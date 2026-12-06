"use client";
import Link from "next/link";
import { useSort } from "./useSort";
import { signed, STAGES } from "@/lib/format";
import { slug } from "@/lib/slug";
import type { TeamRow } from "@/lib/types";

const COLS: { k: string; l: string; tip?: string }[] = [
  { k: "p", l: "P" }, { k: "gf", l: "GF" }, { k: "ga", l: "GA" }, { k: "xgf", l: "xGF" }, { k: "xga", l: "xGA" },
  { k: "xgd", l: "xGD" }, { k: "xgdpg", l: "xGD/g" }, { k: "over", l: "Shot goals − xG" }, { k: "poss", l: "Poss%" },
];

const val = (t: TeamRow, k: string): number | string => {
  switch (k) {
    case "name": return t.name;
    case "xgd": return t.xgf - t.xga;
    case "xgdpg": return (t.xgf - t.xga) / t.p;
    case "over": return t.sgf - t.xgf;
    case "reached": return t.reached;
    default: return (t as unknown as Record<string, number>)[k];
  }
};

export default function TeamsTable({ teams }: { teams: TeamRow[] }) {
  const { sorted, toggle, aria } = useSort(teams, { key: "xgdpg", dir: -1 }, val);
  const th = (k: string, l: string, left = false) => (
    <th key={k} className={left ? "l" : undefined} aria-sort={aria(k)}><button onClick={() => toggle(k, left ? 1 : -1)}>{l}{aria(k) ? (aria(k) === "ascending" ? " ↑" : " ↓") : ""}</button></th>
  );
  return (
    <div className="tbl-wrap">
      <table className="tbl">
        <thead><tr>{th("name", "Team", true)}{th("reached", "Reached", true)}{COLS.map((c) => th(c.k, c.l))}</tr></thead>
        <tbody>
          {sorted.map((t) => (
            <tr key={t.name}>
              <td className="strong"><Link href={`/teams/${slug(t.name)}`}>{t.name}</Link>{t.champion && <span className="pill hi" style={{ marginLeft: 8 }}>Champions</span>}</td>
              <td className="l muted">{STAGES[t.reached] === "Group Stage" ? "Groups" : STAGES[t.reached]}</td>
              <td>{t.p}</td><td>{t.gf}</td><td>{t.ga}</td><td>{t.xgf.toFixed(1)}</td><td>{t.xga.toFixed(1)}</td>
              <td className="strong">{signed(t.xgf - t.xga)}</td><td>{signed((t.xgf - t.xga) / t.p, 2)}</td>
              <td>{signed(t.sgf - t.xgf)}</td><td>{t.poss.toFixed(0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
