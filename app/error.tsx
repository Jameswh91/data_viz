"use client";
import { useEffect } from "react";

/** Shown if a page fails to load or render. A stale-deployment chunk error gets one automatic reload. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    const stale = /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported|Importing a module script failed/i.test(`${error.name} ${error.message}`);
    if (stale && !sessionStorage.getItem("reloaded-once")) {
      sessionStorage.setItem("reloaded-once", "1");
      window.location.reload();
    }
  }, [error]);
  return (
    <div className="wrap" style={{ paddingTop: 80, maxWidth: 640 }} role="alert">
      <div className="eyebrow">Something went wrong</div>
      <h1 style={{ margin: "14px 0 12px", fontSize: "clamp(2rem,4vw,3rem)" }}>This page didn’t load.</h1>
      <p className="lede">It is usually a one-off, such as a connection blip or a new version of the site arriving while you browsed. Trying again normally fixes it.</p>
      <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
        <button className="btn-primary" onClick={() => reset()}>Try again</button>
        <button className="btn-ghost" onClick={() => window.location.reload()}>Reload the page</button>
      </div>
    </div>
  );
}
