import fs from "node:fs";
import path from "node:path";
import { slug } from "./slug";
import type { GkRow, PositionsFile, SimilarFile, MatchExtras, MatchFull, PlayerDetail, PlayersFile, Squads, Tournament } from "./types";

const DIR = path.join(process.cwd(), "data");
const read = <T,>(...p: string[]): T => JSON.parse(fs.readFileSync(path.join(DIR, ...p), "utf8")) as T;

let _t: Tournament | undefined;
let _p: PlayersFile | undefined;

export const getTournament = () => (_t ??= read<Tournament>("tournament.json"));
export const getPlayersFile = () => (_p ??= read<PlayersFile>("players.json"));
export const getMatch = (id: string | number) => read<MatchFull>("matches", `${id}.json`);
export const getPlayerDetail = (id: string | number) => read<PlayerDetail>("players", `${id}.json`);


export const teamBySlug = (s: string) => getTournament().teams.find((t) => slug(t.name) === s);

let _sq: Squads | undefined;
let _gk: GkRow[] | undefined;
export const getSquads = () => (_sq ??= read<Squads>("squads.json"));
export const getGks = () => (_gk ??= read<{ gks: GkRow[] }>("gk.json").gks);
export const getExtras = (id: string | number) => read<MatchExtras>("extras", `${id}.json`);

let _sim: SimilarFile | undefined;
export const getSimilar = () => (_sim ??= read<SimilarFile>("similar.json"));

let _pos: PositionsFile | undefined;
export const getPositions = () => (_pos ??= read<PositionsFile>("positions.json"));
