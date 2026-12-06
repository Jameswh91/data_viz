/** Tiny non-interactive radar: shape only, so you can scan a column of players for who is spiky where. */
export default function MiniRadar({ values, size = 52 }: { values: number[]; size?: number }) {
  const C = size / 2, R = size / 2 - 3, n = values.length;
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return `${(C + Math.cos(a) * R * (v / 100)).toFixed(1)},${(C + Math.sin(a) * R * (v / 100)).toFixed(1)}`;
  };
  const ring = (v: number) => values.map((_, i) => pt(i, v)).join(" ");
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden style={{ display: "block", flex: "none" }}>
      <polygon points={ring(100)} fill="none" stroke="var(--grid)" />
      <polygon points={ring(50)} fill="none" stroke="var(--grid)" strokeDasharray="2 2" />
      <polygon points={values.map((v, i) => pt(i, v)).join(" ")} fill="var(--s1)" fillOpacity={0.3} stroke="var(--s1)" strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  );
}
