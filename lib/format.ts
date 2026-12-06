export const STAGES = ["Group Stage", "Round of 16", "Quarter-finals", "Semi-finals", "Final"];
export const fmt1 = (n: number) => n.toFixed(1);
export const fmt2 = (n: number) => n.toFixed(2);
export const signed = (n: number, d = 1) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(d);
export const dateLabel = (iso: string) =>
  new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
export const clockLabel = (m: number, s = 0) => `${m}'`;
export const surname = (n: string) => {
  const parts = n.split(" ");
  return parts.length > 1 ? parts.slice(1).join(" ") : n;
};
export const GRP_LABEL: Record<string, string> = { GK: "Goalkeepers", DF: "Defenders", MF: "Midfielders", FW: "Forwards" };
export const METRIC_LABEL: Record<string, string> = {
  npxg: "Non-pen xG", shots: "Shots", xa: "xA", prog_passes: "Prog. passes", prog_carries: "Prog. carries",
  dribbles: "Dribbles won", pressures: "Pressures", def_actions: "Def. actions",
  tackles: "Tackles won", interceptions: "Interceptions", clearances: "Clearances", blocks: "Blocks", aerials_won: "Aerial duels won",
  pass_pct: "Pass accuracy", passes_into_box: "Passes into box", recoveries: "Ball recoveries", key_passes: "Key passes", receipts_box: "Box receptions",
};
