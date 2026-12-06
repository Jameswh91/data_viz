"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { surname, GRP_LABEL } from "@/lib/format";
import type { PosMetric } from "@/lib/types";

export interface CmpPlayer { id: number; name: string; team: string; code: string; min: number; rank: number; per90: Record<string, number>; pct: Record<string, number> }
export interface CmpGroup { metrics: PosMetric[]; minMinutes: number; players: CmpPlayer[] }
type G = "FW" | "MF" | "DF";

const THEME: Record<string, string> = {
  xa: "Chance creation", key_passes: "Chance creation", passes_into_box: "Chance creation", prog_passes: "Chance creation",
  npxg: "Shooting", shots: "Shooting", receipts_box: "Shooting",
  prog_carries: "Carrying and dribbling", dribbles: "Carrying and dribbling",
  pressures: "Pressing and defending", recoveries: "Pressing and defending", tackles: "Pressing and defending", interceptions: "Pressing and defending",
  clearances: "Pressing and defending", blocks: "Pressing and defending", aerials_won: "Pressing and defending",
  pass_pct: "Passing",
};
const THEME_ORDER = ["Chance creation", "Shooting", "Carrying and dribbling", "Passing", "Pressing and defending"];
const ord = (n: number) => { const s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
const fmtV = (k: string, v: number) => (k === "pass_pct" ? v.toFixed(0) + "%" : v.toFixed(2));

export default function CompareView({ groups, defaults }: { groups: Record<G, CmpGroup>; defaults: { grp: G; a: number; b: number } }) {
  const router = useRouter(); const path = usePathname(); const sp = useSearchParams();
  const find = (id: number) => (["FW", "MF", "DF"] as G[]).map((g) => ({ g, p: groups[g].players.find((x) => x.id === id) })).find((x) => x.p);
  const qa = Number(sp.get("a")), qb = Number(sp.get("b"));
  const A0 = find(qa) ?? find(defaults.a)!;
  const grp = A0.g, G = groups[grp], A = A0.p!;
  const B = G.players.find((x) => x.id === qb && x.id !== A.id) ?? (A0.p!.id === defaults.a ? G.players.find((x) => x.id === defaults.b) : undefined) ?? G.players.find((x) => x.id !== A.id && x.team === A.team) ?? G.players.find((x) => x.id !== A.id)!;
  const set = (a: number, b: number) => router.replace(`${path}?a=${a}&b=${b}`, { scroll: false });
  const setGrp = (g: G) => { const ps = groups[g].players; set(ps[0].id, ps[1].id); };

  const rows = useMemo(() => G.metrics.map((m) => {
    const pa = A.pct[m.k], pb = B.pct[m.k];
    return { ...m, pa, pb, va: A.per90[m.k], vb: B.per90[m.k], gap: Math.abs(pa - pb), theme: THEME[m.k] ?? "Other" };
  }), [G, A, B]);
  const themes = THEME_ORDER.map((t) => ({ t, rows: rows.filter((r) => r.theme === t) })).filter((x) => x.rows.length);
  const widest = [...rows].sort((x, y) => y.gap - x.gap)[0];
  const closest = [...rows].sort((x, y) => x.gap - y.gap)[0];
  const aLeads = rows.filter((r) => r.pa > r.pb).length, bLeads = rows.filter((r) => r.pb > r.pa).length;
  const SA = surname(A.name), SB = surname(B.name);
  const lead = (r: typeof widest) => (r.pa > r.pb ? SA : SB);

  const picker = (label: string, color: string, value: number, onChange: (id: number) => void, exclude: number) => (
    <label className="cmp-pick">
      <span><i style={{ background: color }} />{label}</span>
      <select className="input" value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {G.players.filter((p) => p.id !== exclude).map((p) => <option key={p.id} value={p.id}>{p.name} · {p.code}</option>)}
      </select>
    </label>
  );

  return (
    <div style={{ marginTop: 28 }}>
      <div className="controls">
        <div className="seg" role="group" aria-label="Position">
          {(["FW", "MF", "DF"] as G[]).map((g) => <button key={g} aria-pressed={grp === g} onClick={() => setGrp(g)}>{GRP_LABEL[g]}</button>)}
        </div>
        {picker("Player A", "var(--s1)", A.id, (id) => set(id, B.id), B.id)}
        {picker("Player B", "var(--s2)", B.id, (id) => set(A.id, id), A.id)}
      </div>

      <div className="fig" style={{ marginTop: 16 }}>
        <div className="cmp-head">
          {[[A, "var(--s1)"], [B, "var(--s2)"]].map(([p, c]) => { const q = p as CmpPlayer; return (
            <div key={q.id}>
              <div className="cmp-name"><i style={{ background: c as string }} /><Link href={`/players/${q.id}`}>{q.name}</Link></div>
              <div className="muted" style={{ fontSize: 13 }}>{q.team} · {q.min} minutes · #{q.rank} overall among {G.players.length}</div>
            </div>); })}
        </div>
        <p className="cmp-find">
          {SA} is ahead on {aLeads} of {rows.length} measures and {SB} on {bLeads}. Widest gap: <b>{widest.label.toLowerCase()}</b> ({lead(widest)} {ord(Math.max(widest.pa, widest.pb))} percentile, {lead(widest) === SA ? SB : SA} {ord(Math.min(widest.pa, widest.pb))}). Closest: <b>{closest.label.toLowerCase()}</b>.
        </p>

        <div className="cmp-axis" aria-hidden><span>Percentile</span><span>{SA}</span><span className="cmp-scale">{[0, 25, 50, 75, 100].map((n) => <em key={n} style={{ left: `${n}%` }}>{n}</em>)}</span><span>{SB}</span></div>
        {themes.map(({ t, rows: rs }) => (
          <section key={t} className="cmp-theme" aria-label={t}>
            <h4>{t}</h4>
            {rs.map((r) => {
              const lo = Math.min(r.pa, r.pb), hi = Math.max(r.pa, r.pb);
              const summary = `${r.label}: ${A.name} ${fmtV(r.k, r.va)} (${ord(r.pa)} percentile), ${B.name} ${fmtV(r.k, r.vb)} (${ord(r.pb)} percentile)`;
              return (
                <div className="cmp-row" key={r.k} role="group" aria-label={summary}>
                  <div className="cmp-lab">{r.label}</div>
                  <div className="cmp-val cmp-va"><b className="num">{fmtV(r.k, r.va)}</b><span>{ord(r.pa)}</span></div>
                  <div className="cmp-track" aria-hidden>
                    <b className="cmp-span" style={{ left: `${lo}%`, width: `${hi - lo}%` }} />
                    <i className="cmp-dot" style={{ left: `${r.pa}%`, background: "var(--s1)" }} title={`${A.name}: ${ord(r.pa)} percentile`} />
                    <i className="cmp-dot" style={{ left: `${r.pb}%`, background: "var(--s2)" }} title={`${B.name}: ${ord(r.pb)} percentile`} />
                  </div>
                  <div className="cmp-val cmp-vb"><b className="num">{fmtV(r.k, r.vb)}</b><span>{ord(r.pb)}</span></div>
                </div>
              );
            })}
          </section>
        ))}
        <p className="fig-note">
          Big numbers are per-90 figures{G.metrics.some((m) => m.k === "pass_pct") ? " (pass accuracy is a rate)" : ""}; the small number is the percentile among {G.players.length} {GRP_LABEL[grp].toLowerCase()} with {G.minMinutes}+ minutes. Higher means more of the thing, not necessarily better.
          {" "}{SA} played {A.min} minutes and {SB} {B.min}, so small samples can swing per-90 figures. The dot plot is on the percentile scale so measures with different units line up.
        </p>
      </div>
    </div>
  );
}
