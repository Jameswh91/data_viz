import type { TeamStats } from "@/lib/types";

const ROWS: { key: keyof TeamStats; label: string; d?: number; pct?: boolean; own?: boolean }[] = [
  { key: "xg", label: "Expected goals (xG)", d: 2 },
  { key: "shots", label: "Shots" },
  { key: "sot", label: "Shots on target" },
  { key: "poss", label: "Possession (share of passes)", d: 0, pct: true },
  { key: "passes", label: "Passes" },
  { key: "pass_pct", label: "Pass accuracy", d: 0, pct: true, own: true },
  { key: "final_third_passes", label: "Completed passes into final third" },
  { key: "pressures", label: "Pressures" },
  { key: "corners", label: "Corners" },
  { key: "fouls", label: "Fouls" },
];

export default function StatBars({ home, away, hs, as }: { home: string; away: string; hs: TeamStats; as: TeamStats }) {
  return (
    <div>
      <div className="legend" style={{ justifyContent: "space-between" }}>
        <span><i className="line" style={{ background: "var(--s1)" }} />{home}</span>
        <span>{away}<i className="line" style={{ background: "var(--s2)" }} /></span>
      </div>
      {ROWS.map((r) => {
        const a = hs[r.key] as number, b = as[r.key] as number;
        const tot = r.own ? 100 : a + b || 1;
        const f = (v: number) => (r.d != null ? v.toFixed(r.d) : String(v)) + (r.pct ? "%" : "");
        return (
          <div key={r.key} role="group" aria-label={`${r.label}: ${home} ${f(a)}, ${away} ${f(b)}`}>
            <div className="sbar">
              <span className="v">{f(a)}</span>
              <div>
                <div className="mid">{r.label}</div>
                <div className="tr" aria-hidden>
                  <span><i style={{ width: `${(a / tot) * 100}%`, background: "var(--s1)" }} /></span>
                  <span><i style={{ width: `${(b / tot) * 100}%`, background: "var(--s2)" }} /></span>
                </div>
              </div>
              <span className="v r">{f(b)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
