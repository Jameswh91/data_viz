import fs from "node:fs";
import path from "node:path";
import { slug } from "./slug";
import type { MatchFull, PlayerDetail, PlayersFile, Tournament } from "./types";

const DIR = path.join(process.cwd(), "data");
const read = <T,>(...p: string[]): T => JSON.parse(fs.readFileSync(path.join(DIR, ...p), "utf8")) as T;

let _t: Tournament | undefined;
let _p: PlayersFile | undefined;

export const getTournament = () => (_t ??= read<Tournament>("tournament.json"));
export const getPlayersFile = () => (_p ??= read<PlayersFile>("players.json"));
export const getMatch = (id: string | number) => read<MatchFull>("matches", `${id}.json`);
export const getPlayerDetail = (id: string | number) => read<PlayerDetail>("players", `${id}.json`);


export const teamBySlug = (s: string) => getTournament().teams.find((t) => slug(t.name) === s);
