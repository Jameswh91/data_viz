#!/usr/bin/env python3
"""
Turn raw StatsBomb open-data (Euro 2024) into compact JSON for the site.

Input : data-raw/{matches.json, events/*.json, lineups/*.json}
Output: data/tournament.json, data/players.json, data/matches/{id}.json, data/players/{id}.json

Pitch coords are StatsBomb's 120 x 80; every team attacks towards x = 120.
Penalty shoot-outs (period 5) are kept separate and never counted in xG / shot stats.
"""
import json, math, os, collections, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data-raw")
OUT = os.path.join(ROOT, "data")
os.makedirs(os.path.join(OUT, "matches"), exist_ok=True)
os.makedirs(os.path.join(OUT, "players"), exist_ok=True)

GROUPS = {
    "A": ["Germany", "Scotland", "Hungary", "Switzerland"],
    "B": ["Spain", "Croatia", "Italy", "Albania"],
    "C": ["Slovenia", "Denmark", "Serbia", "England"],
    "D": ["Poland", "Netherlands", "Austria", "France"],
    "E": ["Belgium", "Slovakia", "Romania", "Ukraine"],
    "F": ["Turkey", "Georgia", "Portugal", "Czech Republic"],
}
TEAM_GROUP = {t: g for g, ts in GROUPS.items() for t in ts}
CODES = {
    "Germany": "GER", "Scotland": "SCO", "Hungary": "HUN", "Switzerland": "SUI",
    "Spain": "ESP", "Croatia": "CRO", "Italy": "ITA", "Albania": "ALB",
    "Slovenia": "SVN", "Denmark": "DEN", "Serbia": "SRB", "England": "ENG",
    "Poland": "POL", "Netherlands": "NED", "Austria": "AUT", "France": "FRA",
    "Belgium": "BEL", "Slovakia": "SVK", "Romania": "ROU", "Ukraine": "UKR",
    "Turkey": "TUR", "Georgia": "GEO", "Portugal": "POR", "Czech Republic": "CZE",
}
STAGE_ORDER = {"Group Stage": 0, "Round of 16": 1, "Quarter-finals": 2, "Semi-finals": 3, "Final": 4}


def pos_group(name):
    if name == "Goalkeeper":
        return "GK"
    if "Back" in name:
        return "DF"
    if "Midfield" in name:
        return "MF"
    return "FW"


def r(x, n=2):
    return round(x, n)


def clock(s):
    """'89:31' -> minutes (float)."""
    if not s:
        return None
    m, sec = s.split(":")[:2]
    return int(m) + int(sec) / 60


def dist_goal(loc):
    return math.hypot(120 - loc[0], 40 - loc[1])


matches = json.load(open(os.path.join(RAW, "matches.json")))
matches.sort(key=lambda m: (m["match_date"], m["kick_off"]))

# player directory (id -> display name / team / shirt)
players_dir = {}
# aggregates
P = collections.defaultdict(lambda: collections.Counter())
P_pos_minutes = collections.defaultdict(lambda: collections.Counter())
P_shots = collections.defaultdict(list)
P_log = collections.defaultdict(list)
T = collections.defaultdict(lambda: collections.Counter())
match_summaries = []

for m in matches:
    mid = m["match_id"]
    ev = json.load(open(os.path.join(RAW, "events", f"{mid}.json")))
    lu = json.load(open(os.path.join(RAW, "lineups", f"{mid}.json")))
    home, away = m["home_team"]["home_team_name"], m["away_team"]["away_team_name"]
    home_id, away_id = m["home_team"]["home_team_id"], m["away_team"]["away_team_id"]
    team_by_id = {home_id: home, away_id: away}
    side = {home: "home", away: "away"}

    # ---- lineups & minutes
    play_ev = [e for e in ev if e["period"] <= 4]
    end_min = max(e["minute"] + e["second"] / 60 for e in play_ev)
    end_min = math.ceil(end_min)
    lineups = {}
    minutes = {}
    for t in lu:
        tn = t["team_name"]
        rows = []
        for p in t["lineup"]:
            pid = p["player_id"]
            nm = p["player_nickname"] or p["player_name"]
            players_dir[pid] = {"id": pid, "name": nm, "full": p["player_name"], "team": tn}
            mins = 0.0
            starter = False
            best_pos, best_len = None, -1
            for pp in p["positions"]:
                a = clock(pp["from"]) or 0
                b = clock(pp["to"]) if pp["to"] else end_min
                ln = max(0, b - a)
                mins += ln
                if pp["start_reason"] == "Starting XI":
                    starter = True
                if ln > best_len:
                    best_len, best_pos = ln, pp["position"]
                P_pos_minutes[pid][pos_group(pp["position"])] += ln
            mins = min(mins, end_min)
            minutes[pid] = mins
            if mins > 0:
                rows.append({
                    "id": pid, "name": nm, "num": p["jersey_number"], "pos": best_pos,
                    "grp": pos_group(best_pos) if best_pos else "MF",
                    "starter": starter, "min": round(mins),
                    "cards": [c["card_type"] for c in p["cards"]],
                })
        rows.sort(key=lambda x: (not x["starter"], {"GK": 0, "DF": 1, "MF": 2, "FW": 3}[x["grp"]], x["num"]))
        lineups[tn] = rows
        for row in rows:
            P[row["id"]]["min"] += minutes[row["id"]]
            P[row["id"]]["apps"] += 1
            P[row["id"]]["starts"] += 1 if row["starter"] else 0

    # ---- events
    by_id = {e["id"]: e for e in ev}
    shots, goals, cards, subs = [], [], [], []
    ts = {home: collections.Counter(), away: collections.Counter()}
    shootout = {home: 0, away: 0}
    shootout_seen = False
    og_for = {home: 0, away: 0}

    for e in ev:
        t = e["type"]["name"]
        tn = e["team"]["name"]
        per = e["period"]
        pid = e.get("player", {}).get("id")
        loc = e.get("location")
        minute = e["minute"] + e["second"] / 60

        if t == "Shot":
            s = e["shot"]
            if per == 5:
                shootout_seen = True
                if s["outcome"]["name"] == "Goal":
                    shootout[tn] += 1
                continue
            xg = s.get("statsbomb_xg", 0.0)
            is_pen = s["type"]["name"] == "Penalty"
            row = {
                "id": e["id"][:8], "min": e["minute"], "sec": e["second"], "per": per,
                "team": tn, "pid": pid, "player": players_dir.get(pid, {}).get("name", e["player"]["name"]),
                "x": r(loc[0], 1), "y": r(loc[1], 1), "xg": r(xg, 3),
                "out": s["outcome"]["name"], "body": s["body_part"]["name"],
                "type": s["type"]["name"], "tech": s["technique"]["name"],
                "pen": is_pen,
                "end": [r(v, 1) for v in s["end_location"][:3]],
            }
            ff = s.get("freeze_frame")
            if ff:
                row["ff"] = [[r(f["location"][0], 1), r(f["location"][1], 1), 1 if f["teammate"] else 0,
                              1 if f["position"]["name"] == "Goalkeeper" else 0] for f in ff]
            kp = s.get("key_pass_id")
            if kp and kp in by_id:
                kpe = by_id[kp]
                row["kp"] = kpe.get("player", {}).get("id")
                if kpe["pass"].get("goal_assist"):
                    row["ast"] = kpe["player"]["id"]
            shots.append(row)
            if row["out"] == "Goal":
                goals.append({"min": e["minute"], "sec": e["second"], "team": tn, "player": row["player"],
                              "pid": pid, "xg": row["xg"], "og": False, "pen": is_pen,
                              "ast": players_dir.get(row.get("ast"), {}).get("name") if row.get("ast") else None})
        elif t == "Own Goal For":
            og_for[tn] += 1
            goals.append({"min": e["minute"], "sec": e["second"], "team": tn, "player": "Own goal",
                          "pid": None, "xg": 0, "og": True, "pen": False, "ast": None})
        elif t == "Substitution":
            sub = e["substitution"]
            subs.append({"min": e["minute"], "team": tn, "off": pid,
                         "on": sub["replacement"]["id"]})
        elif t in ("Foul Committed", "Bad Behaviour"):
            key = "foul_committed" if t == "Foul Committed" else "bad_behaviour"
            c = e.get(key, {}).get("card")
            if c:
                cards.append({"min": e["minute"], "team": tn, "pid": pid, "card": c["name"]})

    # ---- team-level stats and player aggregates
    for e in ev:
        if e["period"] == 5:
            continue
        t = e["type"]["name"]
        tn = e["team"]["name"]
        pid = e.get("player", {}).get("id")
        loc = e.get("location")
        s = ts[tn]
        if t == "Pass":
            p = e["pass"]
            s["passes"] += 1
            ok = "outcome" not in p
            if ok:
                s["passes_ok"] += 1
            if p.get("type", {}).get("name") == "Corner":
                s["corners"] += 1
            end = p["end_location"]
            if ok and end[0] >= 80:
                s["final_third_passes"] += 1
            if pid:
                A = P[pid]
                A["passes"] += 1
                if ok:
                    A["passes_ok"] += 1
                    d0, d1 = dist_goal(loc), dist_goal(end)
                    if d0 - d1 >= 0.25 * d0 and end[0] >= 40 and p.get("type", {}).get("name") not in ("Corner", "Free Kick", "Throw-in", "Goal Kick", "Kick Off"):
                        A["prog_passes"] += 1
                if p.get("shot_assist") or p.get("goal_assist"):
                    A["key_passes"] += 1
                if p.get("goal_assist"):
                    A["assists"] += 1
        elif t == "Carry" and pid:
            end = e["carry"]["end_location"]
            d0, d1 = dist_goal(loc), dist_goal(end)
            if d0 - d1 >= 0.25 * d0 and end[0] >= 40:
                P[pid]["prog_carries"] += 1
        elif t == "Dribble" and pid:
            if e["dribble"]["outcome"]["name"] == "Complete":
                P[pid]["dribbles"] += 1
            P[pid]["dribbles_att"] += 1
        elif t == "Pressure":
            s["pressures"] += 1
            if pid:
                P[pid]["pressures"] += 1
        elif t == "Interception" and pid:
            if e["interception"]["outcome"]["name"] in ("Won", "Success In Play", "Success Out"):
                P[pid]["def_actions"] += 1
                P[pid]["interceptions"] += 1
        elif t == "Duel" and pid:
            d = e["duel"]
            if d["type"]["name"] == "Tackle" and d["outcome"]["name"] in ("Won", "Success In Play", "Success Out"):
                P[pid]["def_actions"] += 1
                P[pid]["tackles"] += 1
        elif t == "Block" and pid:
            P[pid]["def_actions"] += 1
        elif t == "Ball Recovery" and pid:
            P[pid]["recoveries"] += 1
        elif t == "Foul Committed":
            s["fouls"] += 1

    shots_np = [x for x in shots]
    for row in shots:
        s = ts[row["team"]]
        s["shots"] += 1
        s["xg"] += row["xg"]
        if row["out"] in ("Goal", "Saved", "Saved to Post"):
            s["sot"] += 1
        pid = row["pid"]
        if pid:
            A = P[pid]
            A["shots"] += 1
            A["xg"] += row["xg"]
            if not row["pen"]:
                A["npxg"] += row["xg"]
                A["np_shots"] += 1
            if row["out"] == "Goal":
                A["goals"] += 1
                if row["pen"]:
                    A["pen_goals"] += 1
            if row["out"] in ("Goal", "Saved", "Saved to Post"):
                A["sot"] += 1
            P_shots[pid].append({k: row[k] for k in ("min", "sec", "x", "y", "xg", "out", "body", "type", "pen")} | {"match": mid})
        if row.get("kp"):
            P[row["kp"]]["xa"] += row["xg"]
        if row.get("ast"):
            pass

    # score
    score = {home: m["home_score"], away: m["away_score"]}
    # possession proxy: share of passes
    tp = ts[home]["passes"] + ts[away]["passes"]
    for tn in (home, away):
        s = ts[tn]
        s["poss"] = 100 * s["passes"] / tp if tp else 50
        s["pass_pct"] = 100 * s["passes_ok"] / s["passes"] if s["passes"] else 0
    # cards by team
    for c in cards:
        ts[c["team"]]["yellow" if "Yellow" in c["card"] else "red"] += 1

    # aggregate to tournament team table (group stage + KO, no shootout)
    for tn, opp in ((home, away), (away, home)):
        a = T[tn]
        a["p"] += 1
        a["gf"] += score[tn]
        a["ga"] += score[opp]
        a["sgf"] += score[tn] - og_for[tn]      # goals scored from shots (own goals excluded) -> comparable with xG
        a["sga"] += score[opp] - og_for[opp]
        a["ogf"] += og_for[tn]
        a["xgf"] += ts[tn]["xg"]
        a["xga"] += ts[opp]["xg"]
        a["shots"] += ts[tn]["shots"]
        a["shots_against"] += ts[opp]["shots"]
        a["passes"] += ts[tn]["passes"]
        a["passes_ok"] += ts[tn]["passes_ok"]
        a["pressures"] += ts[tn]["pressures"]
        a["poss_sum"] += ts[tn]["poss"]
        if m["competition_stage"]["name"] == "Group Stage":
            gs = a
            gs["gp"] += 1
            if score[tn] > score[opp]:
                gs["gw"] += 1
            elif score[tn] == score[opp]:
                gs["gd"] += 1
            else:
                gs["gl"] += 1
            gs["ggf"] += score[tn]
            gs["gga"] += score[opp]

    # winner (incl. shoot-out)
    if score[home] != score[away]:
        winner = home if score[home] > score[away] else away
    elif shootout_seen:
        winner = home if shootout[home] > shootout[away] else away
    else:
        winner = None
    if shootout_seen and winner:
        T[winner]["_dummy"] += 0

    # xG timeline (cumulative by team)
    tl = {home: [[0, 0]], away: [[0, 0]]}
    cum = {home: 0.0, away: 0.0}
    for row in sorted(shots, key=lambda x: (x["per"], x["min"], x["sec"])):
        cum[row["team"]] += row["xg"]
        tl[row["team"]].append([row["min"] + row["sec"] / 60, r(cum[row["team"]], 3)])
    for tn in (home, away):
        tl[tn].append([end_min, r(cum[tn], 3)])

    # match file
    stage = m["competition_stage"]["name"]
    summary = {
        "id": mid, "date": m["match_date"], "kick": m["kick_off"][:5], "stage": stage,
        "week": m["match_week"], "group": TEAM_GROUP.get(home) if stage == "Group Stage" else None,
        "home": home, "away": away, "hc": CODES[home], "ac": CODES[away],
        "hs": score[home], "as": score[away],
        "pens": [shootout[home], shootout[away]] if shootout_seen else None,
        "hxg": r(ts[home]["xg"]), "axg": r(ts[away]["xg"]),
        "stadium": m["stadium"]["name"], "ref": m.get("referee", {}).get("name"),
        "winner": winner, "end": end_min,
    }
    match_summaries.append(summary)
    mf = dict(summary)
    mf["managers"] = {
        home: [x["name"] for x in m["home_team"].get("managers", [])],
        away: [x["name"] for x in m["away_team"].get("managers", [])],
    }
    mf["stats"] = {tn: {k: r(ts[tn][k], 2) for k in
                        ("shots", "sot", "xg", "passes", "passes_ok", "pass_pct", "poss", "corners", "fouls", "pressures", "final_third_passes", "yellow", "red")}
                   for tn in (home, away)}
    mf["shots"] = sorted(shots, key=lambda x: (x["per"], x["min"], x["sec"]))
    mf["goals"] = sorted(goals, key=lambda x: (x["min"], x["sec"]))
    mf["cards"] = cards
    mf["subs"] = subs
    mf["lineups"] = lineups
    mf["timeline"] = tl
    json.dump(mf, open(os.path.join(OUT, "matches", f"{mid}.json"), "w"), separators=(",", ":"))

    for tn in (home, away):
        for row in lineups[tn]:
            P_log[row["id"]].append({"match": mid, "opp": away if tn == home else home,
                                     "min": row["min"], "date": m["match_date"], "stage": stage})
    print(mid, home, score[home], "-", score[away], away, f"xG {ts[home]['xg']:.2f}-{ts[away]['xg']:.2f}", file=sys.stderr)

# ---- tournament file
teams = []
for tn, a in T.items():
    if tn.startswith("_"):
        continue
    pts = a["gw"] * 3 + a["gd"]
    teams.append({
        "name": tn, "code": CODES[tn], "group": TEAM_GROUP[tn],
        "p": a["p"], "gf": a["gf"], "ga": a["ga"], "sgf": a["sgf"], "sga": a["sga"], "ogf": a["ogf"], "xgf": r(a["xgf"]), "xga": r(a["xga"]),
        "shots": a["shots"], "shots_against": a["shots_against"],
        "pass_pct": r(100 * a["passes_ok"] / a["passes"], 1),
        "poss": r(a["poss_sum"] / a["p"], 1),
        "pressures_pg": r(a["pressures"] / a["p"], 1),
        "gp": a["gp"], "gw": a["gw"], "gdr": a["gd"], "gl": a["gl"], "ggf": a["ggf"], "gga": a["gga"], "pts": pts,
    })
# furthest stage reached
reach = {}
for s in match_summaries:
    for tn in (s["home"], s["away"]):
        reach[tn] = max(reach.get(tn, 0), STAGE_ORDER[s["stage"]])
final = [s for s in match_summaries if s["stage"] == "Final"][0]
for t in teams:
    t["reached"] = reach[t["name"]]
    t["champion"] = final["winner"] == t["name"]
teams.sort(key=lambda t: (t["group"], -t["pts"], -(t["ggf"] - t["gga"]), -t["ggf"]))
json.dump({"teams": teams, "matches": match_summaries,
           "groups": GROUPS, "codes": CODES},
          open(os.path.join(OUT, "tournament.json"), "w"), separators=(",", ":"))

# ---- players
rows = []
for pid, a in P.items():
    d = players_dir.get(pid)
    if not d or a["min"] <= 0:
        continue
    grp = max(P_pos_minutes[pid].items(), key=lambda kv: kv[1])[0]
    n90 = a["min"] / 90
    row = {
        "id": pid, "name": d["name"], "full": d["full"], "team": d["team"], "code": CODES[d["team"]],
        "grp": grp, "min": round(a["min"]), "apps": a["apps"], "starts": a["starts"],
        "goals": a["goals"], "assists": a["assists"], "shots": a["shots"], "sot": a["sot"],
        "xg": r(a["xg"]), "npxg": r(a["npxg"]), "xa": r(a["xa"]),
        "passes": a["passes"], "pass_pct": r(100 * a["passes_ok"] / a["passes"], 1) if a["passes"] else None,
        "key_passes": a["key_passes"],
        "prog_passes": a["prog_passes"], "prog_carries": a["prog_carries"], "dribbles": a["dribbles"],
        "pressures": a["pressures"], "def_actions": a["def_actions"],
        "tackles": a["tackles"], "interceptions": a["interceptions"], "recoveries": a["recoveries"],
    }
    # per 90
    row["per90"] = {
        "npxg": r(a["npxg"] / n90, 3), "shots": r(a["np_shots"] / n90, 3), "xa": r(a["xa"] / n90, 3),
        "prog_passes": r(a["prog_passes"] / n90, 3), "prog_carries": r(a["prog_carries"] / n90, 3),
        "dribbles": r(a["dribbles"] / n90, 3), "pressures": r(a["pressures"] / n90, 3),
        "def_actions": r(a["def_actions"] / n90, 3),
    }
    rows.append(row)

METRICS = ["npxg", "shots", "xa", "prog_passes", "prog_carries", "dribbles", "pressures", "def_actions"]
MIN_MINUTES = 180
for grp in ("DF", "MF", "FW"):
    pool = [x for x in rows if x["grp"] == grp and x["min"] >= MIN_MINUTES]
    for x in pool:
        x["pct"] = {}
    for k in METRICS:
        vals = sorted(x["per90"][k] for x in pool)
        for x in pool:
            v = x["per90"][k]
            below = sum(1 for y in vals if y < v)
            equal = sum(1 for y in vals if y == v)
            x["pct"][k] = round(100 * (below + 0.5 * equal) / len(vals))
    print(grp, "pool", len(pool), file=sys.stderr)

rows.sort(key=lambda x: (-x["goals"], -x["npxg"]))
json.dump({"players": rows, "metrics": METRICS, "min_minutes": MIN_MINUTES},
          open(os.path.join(OUT, "players.json"), "w"), separators=(",", ":"))

for x in rows:
    pid = x["id"]
    json.dump({"id": pid, "shots": P_shots.get(pid, []), "log": P_log.get(pid, [])},
              open(os.path.join(OUT, "players", f"{pid}.json"), "w"), separators=(",", ":"))

print("done:", len(rows), "players,", len(match_summaries), "matches", file=sys.stderr)
