"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Radar from "./Radar";
import XgRace from "./XgRace";
import type { MatchFull, PlayerRow } from "@/lib/types";

export interface SpainRow { id: number; opp: string; stage: string; gf: number; ga: number; xf: number; xa: number }
export interface RankRow { name: string; v: number; spain: boolean }

interface Props {
  spain: SpainRow[]; ranking: RankRow[]; finishing: RankRow[]; saved: RankRow[]; facts: Facts;
  yamal: PlayerRow; metrics: string[]; pool: number; final: MatchFull; codes: Record<string, string>;
}

export interface Facts {
  sgf: number; ogf: number; xgf: number; surplus: number; surplusRank: number; perGame: number; games: number;
  rateLeader: { name: string; perGame: number; games: number } | null; sga: number; xga: number; saved: number;
}

const f1 = (n: number) => n.toFixed(1);
const f2 = (n: number) => n.toFixed(2);

function stepsFor(p: Props) {
  const f = p.facts;
  const behind = p.spain.filter((r) => r.xf < r.xa);
  const gap = (opp: string) => { const r = p.spain.find((x) => x.opp === opp); return r ? r.xa - r.xf : 0; };
  const sp = p.ranking.findIndex((r) => r.spain);
  const rk = (n: number) => p.ranking[n];
  return [
    { eyebrow: "01 · The result", h: "Seven games. Seven wins.", p: <>Spain won all seven matches on the way to the title. Bars show goals scored by each side.</> },
    { eyebrow: "02 · The twist", h: `…but behind on xG in ${behind.length === 3 ? "three" : behind.length} of them.`, p: <>The white tick is expected goals: how many the chances were worth. Spain’s were rated lower than their opponents’ against {behind.map((r) => r.opp).join(", ").replace(/, ([^,]*)$/, " and $1")}. The gaps were modest.</>,
      more: <>Gaps in xG: {f2(gap("Croatia"))} against Croatia ({f2(gap("Croatia") - 0.78)} once a saved penalty worth 0.78 is set aside), {f2(gap("France"))} against France, and {f2(gap("Germany"))} against Germany, which is effectively level.</> },
    { eyebrow: "03 · The ranking", h: `Fourth on chance quality, in a tight pack.`, p: <>Rank teams by xG created minus xG conceded, per game: {rk(0).name} ({"+" + f2(rk(0).v)}) and {rk(1).name} ({"+" + f2(rk(1).v)}) lead, and Spain ({"+" + f2(p.ranking[sp].v)}) sit with {rk(2).name} ({"+" + f2(rk(2).v)}) and {rk(4).name} ({"+" + f2(rk(4).v)}). This ranks chance quality over three to seven matches against different opponents, not overall team quality.</> },
    { eyebrow: "04 · The gap", h: "What closed it: the biggest surplus of goals over xG.", p: <>Spain scored {f.sgf} goals from shots against {f1(f.xgf)} xG: {"+" + f1(f.surplus)}, the largest surplus of any team. At the other end they conceded {f.sga} from shots against {f1(f.xga)} xG against, {f1(f.saved)} fewer than expected. Part skill, part variance.</>,
      more: <>Per game the finishing surplus is {f2(f.perGame)}{f.rateLeader ? `, a rate ${f.rateLeader.name} beat (${f2(f.rateLeader.perGame)} over ${f.rateLeader.games} games)` : ""}.{f.ogf ? " Spain’s 15th goal was an own goal, which has no shot, so it is left out of the comparison." : ""}</> },
    { eyebrow: "05 · The engine", h: "Lamine Yamal made the chances.", p: <>Four assists and 2.15 expected assists, the most of anyone at the tournament, and a profile in the top 10% among forwards for progressive passing and carrying.</> },
    { eyebrow: "06 · The counter-argument", h: "In the Final, they were simply better.", p: <>Against England, Spain created 1.79 xG to 0.73 and led the race for most of the game. One match settles nothing on its own, but it fits: not dominant throughout, and better when it mattered most.</> },
  ];
}

export default function StoryScroller(p: Props) {
  const STEPS = stepsFor(p);
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i)); });
    }, { rootMargin: "-45% 0px -45% 0px" });
    refs.current.forEach((r) => r && io.observe(r));
    return () => io.disconnect();
  }, []);

  const panel = (i: number) => (<>
            {i <= 1 && <MatchRows rows={p.spain} reveal={i === 1} />}
            {i === 2 && <RankBars title="xG difference per game" sub="xG created minus xG conceded, top 8 teams" rows={p.ranking} fmt={(v) => (v > 0 ? "+" : "") + v.toFixed(2)} />}
            {i === 3 && (<>
              <RankBars title="Goals from shots minus xG" sub="Top 6 totals: goals scored from shots (own goals excluded) minus xG" rows={p.finishing} fmt={(v) => "+" + v.toFixed(1)} />
              <div style={{ height: 22 }} />
              <RankBars title="xG conceded minus goals conceded from shots" sub="Top 6 totals: how many fewer than the chances against them predicted" rows={p.saved} fmt={(v) => "+" + v.toFixed(1)} />
            </>)}
            {i === 4 && (<>
              <h3 className="fig-title">{p.yamal.name}: percentile profile</h3>
              <p className="fig-sub">Versus {p.pool} forwards with 180+ minutes, per 90.</p>
              <Radar metrics={p.metrics} pct={p.yamal.pct!} per90={p.yamal.per90} group="forwards" n={p.pool} />
              <p className="fig-note"><Link href={`/players/${p.yamal.id}`} style={{ textDecoration: "underline" }}>Open full player page →</Link></p>
            </>)}
            {i === 5 && (<>
              <h3 className="fig-title">Spain 2–1 England · xG race</h3>
              <p className="fig-sub">Cumulative expected goals, Final, Berlin.</p>
              <XgRace home={p.final.home} away={p.final.away} timeline={p.final.timeline} goals={p.final.goals} end={p.final.end} codes={p.codes} />
              <p className="fig-note"><Link href={`/matches/${p.final.id}`} style={{ textDecoration: "underline" }}>Open the full match page →</Link></p>
            </>)}
  </>);

  return (
    <div className="story-grid">
      <div>
        {STEPS.map((s, i) => (
          <section key={i} className={"story-step" + (active === i ? " active" : "")} data-i={i} ref={(el) => { refs.current[i] = el; }} aria-label={s.h}>
            <div>
              <div className="eyebrow" style={{ marginBottom: 12 }}>{s.eyebrow}</div>
              <h3>{s.h}</h3>
              <p className="muted" style={{ marginBottom: 0 }}>{s.p}</p>
              {"more" in s && s.more && <details className="more"><summary>The detail</summary><p>{s.more}</p></details>}
            </div>
            <div className="story-inline fig">{panel(i)}</div>
          </section>
        ))}
      </div>
      <div className="story-sticky">
        <div className="fig" style={{ minHeight: 440 }} aria-live="polite">
          <div key={active} className="fadein">
            {panel(active)}
          </div>
        </div>
      </div>
    </div>
  );
}

function MatchRows({ rows, reveal }: { rows: SpainRow[]; reveal: boolean }) {
  const max = 4.5;
  return (
    <div>
      <h3 className="fig-title">Spain, match by match</h3>
      <p className="fig-sub">Bar = goals scored{reveal ? ". Tick = xG" : ""}.</p>
      <div className="legend">
        <span><i className="line" style={{ background: "var(--s1)" }} />Spain</span>
        <span><i className="line" style={{ background: "var(--s2)" }} />Opponent</span>
        {reveal && <span><i className="line" style={{ background: "var(--text)", width: 3, height: 12 }} />xG</span>}
      </div>
      {rows.map((r, i) => {
        const loss = reveal && r.xf < r.xa;
        return (
          <Link key={r.id} href={`/matches/${r.id}`} style={{ display: "block", padding: "9px 0", borderBottom: "1px solid var(--line)" }} aria-label={`Spain ${r.gf}, ${r.opp} ${r.ga}${reveal ? `. xG ${r.xf.toFixed(2)} to ${r.xa.toFixed(2)}` : ""}`}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, fontSize: 13 }}>
              <span><b>{r.opp}</b> <span className="muted" style={{ fontSize: 11 }}>{r.stage}</span></span>
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {loss && <span className="xgloss" title="Spain’s chances were rated lower than the opponent’s">Lower xG</span>}
                <b className="num" style={{ fontSize: 15 }}>{r.gf}–{r.ga}</b>
              </span>
            </div>
            <div style={{ display: "grid", gap: 5 }} aria-hidden>
              {[[r.gf, r.xf, "var(--s1)"], [r.ga, r.xa, "var(--s2)"]].map(([g, x, c], k) => (
                <div className="track" key={k}>
                  {Number(g) > 0 && <div className="bar grow" style={{ width: `${(Number(g) / max) * 100}%`, background: c as string, animationDelay: `${i * 60}ms` }} />}
                  {reveal && <div className="tick fadein" style={{ left: `${(Number(x) / max) * 100}%`, animationDelay: `${300 + i * 60}ms` }} />}
                </div>
              ))}
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function RankBars({ title, sub, rows, fmt }: { title: string; sub: string; rows: RankRow[]; fmt: (v: number) => string }) {
  const max = Math.max(...rows.map((r) => Math.abs(r.v)));
  return (
    <div>
      <h3 className="fig-title">{title}</h3>
      <p className="fig-sub">{sub}</p>
      <div role="list">
        {rows.map((r, i) => (
          <div key={r.name} role="listitem" aria-label={`${i + 1}. ${r.name} ${fmt(r.v)}`} style={{ display: "grid", gridTemplateColumns: "26px 104px 1fr 52px", gap: 8, alignItems: "center", padding: "6px 0", fontSize: 13 }}>
            <span className="num muted" style={{ fontSize: 11 }}>{i + 1}</span>
            <span style={{ fontWeight: r.spain ? 700 : 400, color: r.spain ? "var(--text)" : "var(--text-2)" }}>{r.name}</span>
            <span aria-hidden style={{ display: "block", height: 10 }}>
              <i className="grow" style={{ display: "block", height: 10, width: `${(Math.abs(r.v) / max) * 100}%`, borderRadius: "0 5px 5px 0", background: r.spain ? "var(--s1)" : "var(--mute)", animationDelay: `${i * 50}ms` }} />
            </span>
            <span className="num" style={{ textAlign: "right", fontSize: 12, fontWeight: r.spain ? 700 : 400 }}>{fmt(r.v)}</span>
          </div>
        ))}
      </div>
      <div className="legend" style={{ marginTop: 10, marginBottom: 0 }}><span><i style={{ background: "var(--s1)" }} /> Spain</span><span><i style={{ background: "var(--mute)" }} /> Other teams</span></div>
    </div>
  );
}
