import type { Grp } from "./types";

export const POS_SLUG: Record<string, Grp> = { goalkeepers: "GK", defenders: "DF", midfielders: "MF", forwards: "FW" };
export const SLUG_OF: Record<string, string> = { GK: "goalkeepers", DF: "defenders", MF: "midfielders", FW: "forwards" };
export const POS_ORDER: Grp[] = ["GK", "DF", "MF", "FW"];
