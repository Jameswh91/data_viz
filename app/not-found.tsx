import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap" style={{ paddingTop: 80, maxWidth: 640 }}>
      <div className="eyebrow">404</div>
      <h1 style={{ margin: "14px 0 12px", fontSize: "clamp(2rem,4vw,3rem)" }}>No such page.</h1>
      <p className="lede">That match, team or player isn’t in the Euro 2024 data. Try the <Link href="/matches" style={{ textDecoration: "underline" }}>matches</Link>, <Link href="/teams" style={{ textDecoration: "underline" }}>teams</Link> or <Link href="/players" style={{ textDecoration: "underline" }}>players</Link> index.</p>
    </div>
  );
}
