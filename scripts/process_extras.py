#!/usr/bin/env python3
"""
Second-stage pipeline for Euro 2024: squads, pass networks, pressing grids, field tilt, PPDA,
corners and goalkeeper data. Reads data-raw/ (see scripts/fetch.sh), writes:

  data/squads.json          per-team minutes matrix, XI changes and utilisation metrics
  data/extras/{match}.json  per-match pass networks, press/ball-win grids, tilt, PPDA, corners
  data/gk.json              goalkeeper aggregates and on-target shots faced
"""
import json, math, os, collections, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data-raw")
OUT = os.path.join(ROOT, "data")
os.makedirs(os.path.join(OUT, "extras"), exist_ok=True)

GX, GY = 12, 8  # heatmap grid: 10 x 10 yard cells on a 120 x 80 pitch


def clock(s):
    if not s:
        return None
    m, sec = s.split(":")[:2]
    return int(m) + int(sec) / 60


def cell(loc):
    x = min(GX - 1, max(0, int(loc[0] // 10)))
    y = min(GY - 1, max(0, int(loc[1] // 10)))
    return y * GX + x


def pos_group(name):
    if name == "Goalkeeper":
        return "GK"
    if "Back" in name:
        return "DF"
    if "Midfield" in name:
        return "MF"
    return "FW"


matches = json.load(open(os.path.join(RAW, "matches.json")))
matches.sort(key=lambda m: (m["match_date"], m["kick_off"]))

squads = collections.defaultdict(lambda: {"players": {}, "matches": [], "xi": []})
gk_agg = collections.defaultdict(lambda: collections.Counter())
gk_meta = {}
gk_shots = collections.defaultdict(list)
names = {}

for m in matches:
    mid = m["match_id"]
    ev = json.load(open(os.path.join(RAW, "events", f"{mid}.json")))
    lu = json.load(open(os.path.join(RAW, "lineups", f"{mid}.json")))
    home, away = m["home_team"]["home_team_name"], m["away_team"]["away_team_name"]
    teams = (home, away)
    play = [e for e in ev if e["period"] <= 4]
    end_min = math.ceil(max(e["minute"] + e["second"] / 60 for e in play))

    # ---- lineups / squads
    pid_team, pid_num, pid_grp = {}, {}, {}
    start_gk = {}
    for t in lu:
        tn = t["team_name"]
        sq = squads[tn]
        starters = []
        for p in t["lineup"]:
            pid = p["player_id"]
            nm = p["player_nickname"] or p["player_name"]
            names[pid] = nm
            pid_team[pid] = tn
            pid_num[pid] = p["jersey_number"]
            mins, starter, best, bl = 0.0, False, None, -1
            for pp in p["positions"]:
                a = clock(pp["from"]) or 0
                b = clock(pp["to"]) if pp["to"] else end_min
                ln = max(0, b - a)
                mins += ln
                if pp["start_reason"] == "Starting XI":
                    starter = True
                if ln > bl:
                    bl, best = ln, pp["position"]
                if pp["position"] == "Goalkeeper" and pp["start_reason"] == "Starting XI":
                    start_gk[tn] = pid
            mins = min(mins, end_min)
            pid_grp[pid] = pos_group(best) if best else None
            rec = sq["players"].setdefault(pid, {"id": pid, "name": nm, "num": p["jersey_number"], "grp": pid_grp[pid], "log": {}})
            if pid_grp[pid] and not rec["grp"]:
                rec["grp"] = pid_grp[pid]
            rec["log"][mid] = {"min": round(mins), "starter": starter}
            if starter:
                starters.append(pid)
        sq["matches"].append({"id": mid, "end": end_min, "opp": away if tn == home else home, "date": m["match_date"],
                              "stage": m["competition_stage"]["name"]})
        prev = sq["xi"][-1] if sq["xi"] else None
        sq["xi"].append({"match": mid, "starters": starters,
                         "changes": (len(set(starters) - set(prev["starters"])) if prev else None)})

    # ---- first substitution index per team (pass network window)
    first_sub = {tn: None for tn in teams}
    sub_minutes = {tn: [] for tn in teams}
    for e in ev:
        if e["type"]["name"] == "Substitution" and e["period"] <= 4:
            tn = e["team"]["name"]
            sub_minutes[tn].append(e["minute"])
            if first_sub[tn] is None:
                first_sub[tn] = e["index"]
    for tn in teams:
        squads[tn]["xi"][-1]["subs"] = sorted(sub_minutes[tn])

    # ---- pass networks
    net = {}
    for tn in teams:
        limit = first_sub[tn] or 10**9
        loc_sum = collections.defaultdict(lambda: [0.0, 0.0, 0])
        npass = collections.Counter()
        edges = collections.Counter()
        for e in ev:
            if e["index"] >= limit or e["period"] > 4 or e["team"]["name"] != tn:
                continue
            t = e["type"]["name"]
            pid = e.get("player", {}).get("id")
            if pid is None:
                continue
            if t == "Pass":
                l = loc_sum[pid]
                l[0] += e["location"][0]; l[1] += e["location"][1]; l[2] += 1
                npass[pid] += 1
                p = e["pass"]
                if "outcome" not in p and p.get("recipient"):
                    a, b = sorted((pid, p["recipient"]["id"]))
                    edges[(a, b)] += 1
            elif t == "Ball Receipt*" and "outcome" not in e.get("ball_receipt", {}):
                l = loc_sum[pid]
                l[0] += e["location"][0]; l[1] += e["location"][1]; l[2] += 1
        nodes = []
        for pid, (sx, sy, n) in loc_sum.items():
            if n < 4:
                continue
            nodes.append({"id": pid, "name": names.get(pid, str(pid)), "num": pid_num.get(pid), "grp": pid_grp.get(pid),
                          "x": round(sx / n, 1), "y": round(sy / n, 1), "n": npass[pid]})
        ids = {n["id"] for n in nodes}
        el = [{"a": a, "b": b, "n": c} for (a, b), c in edges.items() if c >= 3 and a in ids and b in ids]
        out_nodes = [n for n in nodes if n["grp"] != "GK"]
        shape = None
        if len(out_nodes) >= 6:
            xs = sorted(n["x"] for n in out_nodes)
            shape = {"height": round(sum(xs) / len(xs), 1), "defline": round(sum(xs[:4]) / 4, 1),
                     "length": round(xs[-1] - xs[0], 1)}
        until = None
        if first_sub[tn] is not None:
            se = next(e for e in ev if e["index"] == first_sub[tn])
            until = se["minute"]
        net[tn] = {"nodes": sorted(nodes, key=lambda n: -n["n"]), "edges": sorted(el, key=lambda x: -x["n"]), "shape": shape, "until": until}

    # ---- pressing / ball wins / tilt / PPDA / corners
    press = {tn: [0] * (GX * GY) for tn in teams}
    wins = {tn: [0] * (GX * GY) for tn in teams}
    nb = end_min // 5 + 1
    tilt = {tn: [0] * nb for tn in teams}
    opp_passes_def60 = {tn: 0 for tn in teams}   # passes the team ALLOWED in the opponent's own 60%
    def_actions = {tn: 0 for tn in teams}
    corners = []
    shots_by_poss = collections.defaultdict(list)
    for e in ev:
        if e["period"] > 4:
            continue
        if e["type"]["name"] == "Shot":
            shots_by_poss[e["possession"]].append(e)
    for e in ev:
        if e["period"] > 4 or "location" not in e:
            continue
        t = e["type"]["name"]
        tn = e["team"]["name"]
        opp = away if tn == home else home
        loc = e["location"]
        if t == "Pressure":
            press[tn][cell(loc)] += 1
        elif t == "Ball Recovery" and not e.get("ball_recovery", {}).get("recovery_failure"):
            wins[tn][cell(loc)] += 1
        elif t == "Interception" and e["interception"]["outcome"]["name"] in ("Won", "Success In Play", "Success Out"):
            wins[tn][cell(loc)] += 1
        elif t == "Duel" and e["duel"]["type"]["name"] == "Tackle" and e["duel"]["outcome"]["name"] in ("Won", "Success In Play", "Success Out"):
            wins[tn][cell(loc)] += 1
        if t == "Pass":
            if loc[0] >= 80:
                tilt[tn][min(nb - 1, e["minute"] // 5)] += 1
            if loc[0] <= 72:
                opp_passes_def60[opp] += 1
            p = e["pass"]
            if p.get("type", {}).get("name") == "Corner":
                poss = [s for s in shots_by_poss.get(e["possession"], []) if s["index"] > e["index"] and s["play_pattern"]["name"] == "From Corner"]
                corners.append({
                    "team": tn, "min": e["minute"], "side": 0 if loc[1] < 40 else 1,
                    "ex": round(p["end_location"][0], 1), "ey": round(p["end_location"][1], 1),
                    "ok": "outcome" not in p, "short": p.get("length", 99) < 15,
                    "xg": round(sum(s["shot"].get("statsbomb_xg", 0) for s in poss), 3),
                    "shots": len(poss), "goal": any(s["shot"]["outcome"]["name"] == "Goal" for s in poss),
                })
        if (t == "Duel" and e["duel"]["type"]["name"] == "Tackle") or t in ("Interception", "Foul Committed", "Dribbled Past"):
            if loc[0] >= 48:
                def_actions[tn] += 1
    ppda = {tn: (round(opp_passes_def60[tn] / def_actions[tn], 2) if def_actions[tn] else None) for tn in teams}

    json.dump({"net": net, "press": press, "wins": wins, "tilt": tilt, "ppda": ppda, "corners": corners, "end": end_min},
              open(os.path.join(OUT, "extras", f"{mid}.json"), "w"), separators=(",", ":"))

    # ---- goalkeepers
    for e in ev:
        if e["period"] > 4:
            continue
        t = e["type"]["name"]
        if t == "Shot":
            s = e["shot"]
            tn = e["team"]["name"]
            opp = away if tn == home else home
            out = s["outcome"]["name"]
            gk = None
            for f in s.get("freeze_frame") or []:
                if f["position"]["name"] == "Goalkeeper" and not f["teammate"]:
                    gk = f["player"]["id"]
            gk = gk or start_gk.get(opp)
            if gk is None:
                continue
            gk_meta[gk] = opp
            a = gk_agg[gk]
            a["xg_all"] += s.get("statsbomb_xg", 0)
            a["shots_all"] += 1
            if out not in ("Goal", "Saved", "Saved to Post"):
                continue
            a["faced"] += 1
            a["xg"] += s.get("statsbomb_xg", 0)
            if out == "Goal":
                a["goals"] += 1
            else:
                a["saves"] += 1
            end = s["end_location"]
            gk_shots[gk].append([round(end[1], 2), round(end[2], 2) if len(end) > 2 else 0.9, 1 if out == "Goal" else 0,
                                 round(s.get("statsbomb_xg", 0), 3), mid, e["minute"]])
        elif t == "Goal Keeper" and "player" in e:
            gk = e["player"]["id"]
            ty = e["goalkeeper"]["type"]["name"]
            a = gk_agg[gk]
            gk_meta.setdefault(gk, e["team"]["name"])
            if ty in ("Collected", "Smother", "Punch", "Claim"):
                a["claims"] += 1
            elif ty == "Keeper Sweeper":
                a["sweeper"] += 1
        elif t == "Pass" and e.get("position", {}).get("name") == "Goalkeeper":
            gk = e["player"]["id"]
            gk_meta.setdefault(gk, e["team"]["name"])
            a = gk_agg[gk]
            a["passes"] += 1
            if "outcome" not in e["pass"]:
                a["passes_ok"] += 1
            if e["pass"]["length"] >= 32.8:
                a["long"] += 1
    print(mid, home, away, "ok", file=sys.stderr)

# ---- squads output
sq_out = {}
tot_minutes = {}
for tn, sq in squads.items():
    mids = [x["id"] for x in sq["matches"]]
    avail = sum(x["end"] for x in sq["matches"]) * 11
    players = []
    for p in sq["players"].values():
        mm = [p["log"].get(i, {"min": 0, "starter": False}) for i in mids]
        total = sum(x["min"] for x in mm)
        players.append({"id": p["id"], "name": p["name"], "num": p["num"], "grp": p["grp"] or "MF", "mins": [x["min"] for x in mm],
                        "starts": [1 if x["starter"] else 0 for x in mm], "total": total})
    players.sort(key=lambda x: (-x["total"], x["num"] or 99))
    top11 = sum(p["total"] for p in players[:11])
    used = sum(1 for p in players if p["total"] > 0)
    subs_all = [mn for x in sq["xi"] for mn in x.get("subs", [])]
    changes = [x["changes"] for x in sq["xi"] if x["changes"] is not None]
    sq_out[tn] = {
        "matches": sq["matches"], "players": players, "changes": [x["changes"] for x in sq["xi"]],
        "subs": [x.get("subs", []) for x in sq["xi"]],
        "metrics": {
            "squad": len(players), "used": used, "unused": len(players) - used,
            "top11_share": round(top11 / avail, 3) if avail else None,
            "avg_changes": round(sum(changes) / len(changes), 2) if changes else 0,
            "subs_pg": round(len(subs_all) / len(sq["matches"]), 2),
            "avg_sub_min": round(sum(subs_all) / len(subs_all), 1) if subs_all else None,
        },
    }
json.dump(sq_out, open(os.path.join(OUT, "squads.json"), "w"), separators=(",", ":"))

# ---- gk output
gks = []
for gk, a in gk_agg.items():
    team = gk_meta.get(gk)
    sh = gk_shots.get(gk, [])
    gks.append({
        "id": gk, "name": names.get(gk, str(gk)), "team": team,
        "faced": a["faced"], "saves": a["saves"], "goals": a["goals"], "xg_faced": round(a["xg"], 2),
        "shots_all": a["shots_all"], "xg_all": round(a["xg_all"], 2),
        "prevented": round(a["xg_all"] - a["goals"], 2),
        "save_pct": round(100 * a["saves"] / a["faced"], 1) if a["faced"] else None,
        "claims": a["claims"], "sweeper": a["sweeper"],
        "passes": a["passes"], "pass_pct": round(100 * a["passes_ok"] / a["passes"], 1) if a["passes"] else None,
        "long_pct": round(100 * a["long"] / a["passes"], 1) if a["passes"] else None,
        "shots": sh,
    })
gks.sort(key=lambda g: -g["faced"])
json.dump({"gks": gks}, open(os.path.join(OUT, "gk.json"), "w"), separators=(",", ":"))
print("squads", len(sq_out), "gks", len(gks), file=sys.stderr)
