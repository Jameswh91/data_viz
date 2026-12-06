"use client";
import { useMemo, useState } from "react";

export function useSort<T>(rows: T[], init: { key: string; dir: 1 | -1 }, get: (r: T, k: string) => number | string) {
  const [s, setS] = useState(init);
  const sorted = useMemo(() => [...rows].sort((a, b) => {
    const x = get(a, s.key), y = get(b, s.key);
    const c = typeof x === "string" ? x.localeCompare(y as string) : (x as number) - (y as number);
    return c * s.dir;
  }), [rows, s, get]);
  const toggle = (key: string, firstDir: 1 | -1 = -1) => setS((p) => (p.key === key ? { key, dir: (p.dir * -1) as 1 | -1 } : { key, dir: firstDir }));
  const aria = (key: string) => (s.key === key ? (s.dir === 1 ? "ascending" : "descending") as "ascending" | "descending" : undefined);
  return { sorted, toggle, aria, state: s };
}
