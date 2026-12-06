import { ReactNode } from "react";

/**
 * Attacking-end pitch, goal at the top. StatsBomb (x, y) on a 120x80 pitch maps to
 * svg (X = y, Y = 120 - x). Visible: x in [70, 120].
 */
export const VB = { x: -3, y: -5, w: 86, h: 56 };
export const px = (y: number) => y;
export const py = (x: number) => 120 - Math.max(x, 70);

const LINE = "#3d3f43";

export default function Pitch({ children, label, crop }: { children?: ReactNode; label: string; crop?: { h: number } }) {
  return (
    <svg viewBox={`${VB.x} ${VB.y} ${VB.w} ${crop?.h ?? VB.h}`} role="img" aria-label={label} style={{ width: "100%", height: "auto", display: "block", touchAction: "manipulation" }}>
      <g fill="none" stroke={LINE} strokeWidth={0.35}>
        <path d="M0 51 V0 H80 V51" />
        <path d="M18 0 V18 H62 V0" />
        <path d="M30 0 V6 H50 V0" />
        <path d="M33.09 18 A9.15 9.15 0 0 0 46.91 18" />
        <rect x={36} y={-2.4} width={8} height={2.4} strokeWidth={0.5} />
      </g>
      <circle cx={40} cy={12} r={0.45} fill={LINE} />
      {children}
    </svg>
  );
}
