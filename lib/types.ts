export type Grp = "GK" | "DF" | "MF" | "FW";

export interface MatchSummary {
  id: number; date: string; kick: string; stage: string; week: number; group: string | null;
  home: string; away: string; hc: string; ac: string; hs: number; as: number;
  pens: [number, number] | null; hxg: number; axg: number; stadium: string; ref: string | null;
  winner: string | null; end: number;
}

export interface TeamRow {
  name: string; code: string; group: string; p: number; gf: number; ga: number; sgf: number; sga: number; ogf: number; xgf: number; xga: number;
  shots: number; shots_against: number; pass_pct: number; poss: number; pressures_pg: number;
  gp: number; gw: number; gdr: number; gl: number; ggf: number; gga: number; pts: number;
  reached: number; champion: boolean;
}

export interface Tournament {
  teams: TeamRow[]; matches: MatchSummary[]; groups: Record<string, string[]>; codes: Record<string, string>;
}

export interface Shot {
  id: string; min: number; sec: number; per: number; team: string; pid: number | null; player: string;
  x: number; y: number; xg: number; out: string; body: string; type: string; tech: string; pen: boolean;
  end: number[]; ff?: [number, number, 0 | 1, 0 | 1][]; kp?: number; ast?: number;
}

export interface GoalEvt {
  min: number; sec: number; team: string; player: string; pid: number | null; xg: number;
  og: boolean; pen: boolean; ast: string | null;
}

export interface LineupRow {
  id: number; name: string; num: number; pos: string; grp: Grp; starter: boolean; min: number; cards: string[];
}

export interface TeamStats {
  shots: number; sot: number; xg: number; passes: number; passes_ok: number; pass_pct: number; poss: number;
  corners: number; fouls: number; pressures: number; final_third_passes: number; yellow: number; red: number;
}

export interface MatchFull extends MatchSummary {
  managers: Record<string, string[]>;
  stats: Record<string, TeamStats>;
  shots: Shot[];
  goals: GoalEvt[];
  cards: { min: number; team: string; pid: number; card: string }[];
  subs: { min: number; team: string; off: number; on: number }[];
  lineups: Record<string, LineupRow[]>;
  timeline: Record<string, [number, number][]>;
}

export interface PlayerRow {
  id: number; name: string; full: string; team: string; code: string; grp: Grp; min: number; apps: number;
  starts: number; goals: number; assists: number; shots: number; sot: number; xg: number; npxg: number; xa: number;
  passes: number; pass_pct: number | null; key_passes: number; prog_passes: number; prog_carries: number;
  dribbles: number; pressures: number; def_actions: number; tackles: number; interceptions: number; recoveries: number;
  per90: Record<string, number>; pct?: Record<string, number>;
}

export interface PlayersFile { players: PlayerRow[]; metrics: string[]; min_minutes: number }

export interface PlayerShot { min: number; sec: number; x: number; y: number; xg: number; out: string; body: string; type: string; pen: boolean; match: number }

export interface PlayerDetail {
  id: number; shots: PlayerShot[]; log: { match: number; opp: string; min: number; date: string; stage: string }[];
}

/* ---------- extras ---------- */
export interface SquadPlayer { id: number; name: string; num: number; grp: Grp; mins: number[]; starts: number[]; total: number }
export interface SquadTeam {
  matches: { id: number; end: number; opp: string; date: string; stage: string }[];
  players: SquadPlayer[]; changes: (number | null)[]; subs: number[][];
  metrics: { squad: number; used: number; unused: number; top11_share: number | null; avg_changes: number; subs_pg: number; avg_sub_min: number | null };
}
export type Squads = Record<string, SquadTeam>;

export interface NetNode { id: number; name: string; num: number | null; grp: Grp | null; x: number; y: number; n: number }
export interface NetEdge { a: number; b: number; n: number }
export interface TeamNet { nodes: NetNode[]; edges: NetEdge[]; shape: { height: number; defline: number; length: number } | null; until: number | null }
export interface Corner { team: string; min: number; side: 0 | 1; ex: number; ey: number; ok: boolean; short: boolean; xg: number; shots: number; goal: boolean }
export interface MatchExtras {
  net: Record<string, TeamNet>; press: Record<string, number[]>; wins: Record<string, number[]>;
  tilt: Record<string, number[]>; ppda: Record<string, number | null>; corners: Corner[]; end: number;
}

export interface GkRow {
  id: number; name: string; team: string; faced: number; saves: number; goals: number; xg_faced: number;
  shots_all: number; xg_all: number; prevented: number; save_pct: number | null; claims: number; sweeper: number;
  passes: number; pass_pct: number | null; long_pct: number | null;
  shots: [number, number, 0 | 1, number, number, number][]; // [y, z, goal, xg, match, minute]
}

/* ---------- similarity (international pool) ---------- */
export interface Trait { k: string; label: string; z: number }
export interface SimPlayer {
  id: number; name: string; grp: Grp; team: string; comps: string[]; min: number; x: number; y: number;
  traits: Trait[]; weak: Trait[]; nn: [number, number][];
}
export interface SimilarFile { features: { k: string; label: string }[]; players: SimPlayer[]; min_minutes: number; matches: number; pool: string[] }

/* ---------- position pages ---------- */
export interface PosMetric { k: string; label: string; rate: boolean }
export interface PosPlayer { per90: Record<string, number>; pct?: Record<string, number>; score?: number; rank?: number }
export interface PositionsFile { min_minutes: number; metrics: Record<"DF" | "MF" | "FW", PosMetric[]>; players: Record<string, PosPlayer> }
