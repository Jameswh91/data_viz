import Link from "next/link";

export default function Diverge({ rows, posLabel, negLabel, fmt = (v: number) => (v > 0 ? "+" : "−") + Math.abs(v).toFixed(1), href }: {
  rows: { label: string; v: number; id?: number }[]; posLabel: string; negLabel: string; fmt?: (v: number) => string; href?: (id: number) => string;
}) {
  const max = Math.max(...rows.map((r) => Math.abs(r.v)));
  return (
    <div role="list">
      {rows.map((r) => {
        const inner = (<>
          <span>{r.label}</span>
          <div style={{ position: "relative", height: 10 }} aria-hidden>
            <div style={{ position: "absolute", left: "50%", top: -3, bottom: -3, width: 1, background: "#4a4b4e" }} />
            <div style={{ position: "absolute", top: 0, height: 10, borderRadius: r.v > 0 ? "0 5px 5px 0" : "5px 0 0 5px", background: r.v > 0 ? "var(--s1)" : "var(--s2)", width: `${(Math.abs(r.v) / max) * 50}%`, [r.v > 0 ? "left" : "right"]: "50%" }} />
          </div>
          <span className="num" style={{ textAlign: "right", fontSize: 12 }}>{fmt(r.v)}</span>
        </>);
        const style = { display: "grid", gridTemplateColumns: "132px 1fr 44px", alignItems: "center", gap: 10, padding: "5px 0", fontSize: 13 } as const;
        return r.id != null && href
          ? <Link key={r.label} href={href(r.id)} role="listitem" aria-label={`${r.label} ${fmt(r.v)}`} style={style}>{inner}</Link>
          : <div key={r.label} role="listitem" aria-label={`${r.label} ${fmt(r.v)}`} style={style}>{inner}</div>;
      })}
      <div className="legend" style={{ marginTop: 12, marginBottom: 0 }}><span><i style={{ background: "var(--s1)" }} /> {posLabel}</span><span><i style={{ background: "var(--s2)" }} /> {negLabel}</span></div>
    </div>
  );
}
