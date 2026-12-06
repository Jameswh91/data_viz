export interface LabelItem { id: string; x: number; y: number; text: string; r?: number }
export interface Placed { x: number; y: number; anchor: "start" | "end" | "middle" }

/** Greedy label placement: try right, left, above, below; skip when nothing fits (hover still works). */
export function placeLabels(items: LabelItem[], fs: number, bounds: { w: number; h: number }) {
  const cw = fs * 0.6;
  const boxes: { x0: number; y0: number; x1: number; y1: number }[] = items.map((i) => {
    const r = (i.r ?? 4) + 1;
    return { x0: i.x - r, x1: i.x + r, y0: i.y - r, y1: i.y + r };
  });
  const out = new Map<string, Placed>();
  for (let self = 0; self < items.length; self++) {
    const it = items[self];
    const w = it.text.length * cw, r = (it.r ?? 4) + 3;
    const cands: { x: number; y: number; anchor: Placed["anchor"]; b: (typeof boxes)[number] }[] = [
      { x: it.x + r, y: it.y + fs * 0.35, anchor: "start", b: { x0: it.x + r, x1: it.x + r + w, y0: it.y - fs / 2, y1: it.y + fs / 2 } },
      { x: it.x - r, y: it.y + fs * 0.35, anchor: "end", b: { x0: it.x - r - w, x1: it.x - r, y0: it.y - fs / 2, y1: it.y + fs / 2 } },
      { x: it.x, y: it.y - r - 1, anchor: "middle", b: { x0: it.x - w / 2, x1: it.x + w / 2, y0: it.y - r - 1 - fs, y1: it.y - r } },
      { x: it.x, y: it.y + r + fs, anchor: "middle", b: { x0: it.x - w / 2, x1: it.x + w / 2, y0: it.y + r, y1: it.y + r + fs + 1 } },
    ];
    for (const c of cands) {
      if (c.b.x0 < 0 || c.b.x1 > bounds.w || c.b.y0 < 0 || c.b.y1 > bounds.h) continue;
      // boxes[0..n) are the points themselves (skip our own); later entries are labels already placed
      const hit = boxes.some((p, idx) => idx !== self && c.b.x0 < p.x1 && c.b.x1 > p.x0 && c.b.y0 < p.y1 && c.b.y1 > p.y0);
      if (!hit) { out.set(it.id, { x: c.x, y: c.y, anchor: c.anchor }); boxes.push(c.b); break; }
    }
  }
  return out;
}
