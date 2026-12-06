"use client";
import { ReactNode, useCallback, useRef, useState } from "react";

interface TipState { x: number; y: number; content: ReactNode }

/** Tooltip anchored to a relatively-positioned container. Works for pointer and keyboard focus. */
export function useTip() {
  const ref = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<TipState | null>(null);

  const show = useCallback((e: { clientX: number; clientY: number }, content: ReactNode) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    setTip({ x: e.clientX - r.left, y: e.clientY - r.top, content });
  }, []);

  const showEl = useCallback((el: Element, content: ReactNode) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const b = el.getBoundingClientRect();
    setTip({ x: b.left + b.width / 2 - r.left, y: b.top - r.top, content });
  }, []);

  const hide = useCallback(() => setTip(null), []);

  const width = ref.current?.clientWidth ?? 600;
  const el = tip ? (
    <div className="tip" role="status" style={{ left: Math.min(Math.max(tip.x, 130), width - 130), top: tip.y }}>
      {tip.content}
    </div>
  ) : null;

  return { ref, show, showEl, hide, el };
}
