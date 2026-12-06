export default function Loading() {
  return (
    <div className="wrap" style={{ paddingTop: 56 }} role="status" aria-live="polite">
      <div className="skel" style={{ width: 120, height: 12 }} />
      <div className="skel" style={{ width: "min(560px, 80%)", height: 56, marginTop: 20 }} />
      <div className="skel" style={{ width: "min(420px, 60%)", height: 16, marginTop: 18 }} />
      <div className="skel" style={{ width: "100%", height: 280, marginTop: 36, borderRadius: 12 }} />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
