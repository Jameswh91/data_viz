import { ReactNode } from "react";

/** Full horizontal pitch in StatsBomb coordinates (120 x 80); the team attacks left → right. */
const LINE = "#3d3f43";

export default function FullPitch({ children, label, arrow = true }: { children?: ReactNode; label: string; arrow?: boolean }) {
  return (
    <svg viewBox="-3 -3 126 86" role="img" aria-label={label} style={{ width: "100%", height: "auto", display: "block", touchAction: "manipulation" }}>
      <g fill="none" stroke={LINE} strokeWidth={0.35}>
        <rect x={0} y={0} width={120} height={80} />
        <path d="M60 0 V80" />
        <circle cx={60} cy={40} r={10} />
        <rect x={0} y={18} width={18} height={44} />
        <rect x={102} y={18} width={18} height={44} />
        <rect x={0} y={30} width={6} height={20} />
        <rect x={114} y={30} width={6} height={20} />
        <path d="M18 33.1 A10 10 0 0 1 18 46.9" />
        <path d="M102 33.1 A10 10 0 0 0 102 46.9" />
        <path d="M-2 36 V44 M122 36 V44" strokeWidth={0.5} />
      </g>
      <circle cx={60} cy={40} r={0.5} fill={LINE} />
      <circle cx={12} cy={40} r={0.45} fill={LINE} />
      <circle cx={108} cy={40} r={0.45} fill={LINE} />
      {arrow && (
        <g stroke="#55575b" strokeWidth={0.35} fill="none">
          <path d="M44 -1.4 H76 M73 -2.6 L76 -1.4 L73 -0.2" />
        </g>
      )}
      {children}
    </svg>
  );
}
