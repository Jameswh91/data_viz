import Link from "next/link";
import { surname } from "@/lib/format";
import type { Insight } from "@/lib/insights";

/** Ranked bars for one measure, subject highlighted, with the gap to the neighbouring player bracketed and labelled. */
export default function InsightChart({ ins, title }: { ins: Insight; title: string }) {
  const max = Math.max(...ins.rows.map((r) => r.v));
  const f = (n: number) => n.toFixed(ins.dp);
  const subj = ins.rows.find((r) => r.subject)!;
  const gap = ins.ref ? Math.abs(subj.v - ins.ref.v) : 0;
  const lo = ins.ref ? Math.min(subj.v, ins.ref.v) / max * 100 : 0;
  const hi = ins.ref ? Math.max(subj.v, ins.ref.v) / max * 100 : 0;
  return (
    <div>
      <h3 className="fig-title">{title}</h3>
      <p className="fig-sub">Top {ins.rows.length} outfield players, tournament totals. Bracket = gap to the neighbouring player.</p>
      <ol className="ins-list" aria-label={`${ins.label}: ${ins.rows.map((r, i) => `${i + 1}. ${r.name} ${f(r.v)}`).join(", ")}`}>
        {ins.rows.map((r, i) => (
          <li key={r.id} className={r.subject ? "subject" : undefined}>
            <span className="ins-name"><Link href={`/players/${r.id}`}>{r.name}</Link> <span className="muted">{r.code}</span></span>
            <span className="ins-track" aria-hidden>
              <i style={{ width: `${(r.v / max) * 100}%`, background: r.subject ? "var(--s1)" : "var(--mute)" }} />
              {r.subject && ins.ref && gap > 0 && (<>
                <b className="ins-bracket" style={{ left: `${lo}%`, width: `${hi - lo}%` }} />
                <em className="ins-gap" style={{ right: `${100 - lo}%` }}>
                  {ins.ref.ahead ? `+${f(gap)} on ${surname(ins.ref.name)}` : `${f(gap)} behind ${surname(ins.ref.name)}`}
                </em>
              </>)}
            </span>
            <span className="num ins-val">{f(r.v)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
