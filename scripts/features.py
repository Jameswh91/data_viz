"""Shared event-data feature extraction for the Python pipelines (similarity.py, positions.py)."""
import json, math, os, sys, collections

WON = ("Won", "Success In Play", "Success Out")


def clock(s):
    if not s:
        return None
    m, sec = s.split(":")[:2]
    return int(m) + int(sec) / 60


def pos_group(name):
    if name == "Goalkeeper":
        return "GK"
    if "Back" in name:
        return "DF"
    if "Midfield" in name:
        return "MF"
    return "FW"


def in_box(x, y):
    return x >= 102 and 18 <= y <= 62


def dgoal(l):
    return math.hypot(120 - l[0], 40 - l[1])



def collect(pools):
    """Accumulate per-player counting stats across [(label, base_dir), ...] StatsBomb dumps.
    Returns (S, POSMIN, TEAMMIN, COMPS, NAME, total_matches)."""
    S = collections.defaultdict(collections.Counter)          # per player counting stats
    POSMIN = collections.defaultdict(collections.Counter)     # minutes by position group
    TEAMMIN = collections.defaultdict(collections.Counter)    # minutes by team
    COMPS = collections.defaultdict(set)
    NAME = {}

    total_matches = 0
    for comp, base in pools:
        mpath = os.path.join(base, "matches.json")
        if not os.path.exists(mpath):
            print("skip (missing):", comp, file=sys.stderr)
            continue
        matches = json.load(open(mpath))
        for m in matches:
            mid = m["match_id"]
            ep, lp = os.path.join(base, "events", f"{mid}.json"), os.path.join(base, "lineups", f"{mid}.json")
            if not (os.path.exists(ep) and os.path.exists(lp)):
                continue
            try:
                ev = json.load(open(ep)); lu = json.load(open(lp))
            except Exception as ex:  # a partial download should not sink the run
                print("bad file", comp, mid, ex, file=sys.stderr); continue
            total_matches += 1
            play = [e for e in ev if e["period"] <= 4]
            end_min = math.ceil(max(e["minute"] + e["second"] / 60 for e in play))
            by_id = {e["id"]: e for e in ev}
            for t in lu:
                for p in t["lineup"]:
                    pid = p["player_id"]
                    NAME[pid] = p["player_nickname"] or p["player_name"]
                    mins = 0.0
                    for pp in p["positions"]:
                        a = clock(pp["from"]) or 0
                        b = clock(pp["to"]) if pp["to"] else end_min
                        ln = max(0, b - a)
                        mins += ln
                        POSMIN[pid][pos_group(pp["position"])] += ln
                    mins = min(mins, end_min)
                    if mins > 0:
                        S[pid]["min"] += mins
                        TEAMMIN[pid][t["team_name"]] += mins
                        COMPS[pid].add(comp)
            for e in ev:
                if e["period"] > 4:
                    continue
                pl = e.get("player")
                if not pl:
                    continue
                pid = pl["id"]
                a = S[pid]
                ty = e["type"]["name"]
                loc = e.get("location")
                if loc and ty in ("Pass", "Carry", "Shot", "Dribble", "Ball Receipt*", "Duel", "Pressure", "Interception", "Clearance", "Block", "Ball Recovery"):
                    a["sx"] += loc[0]; a["sy"] += abs(loc[1] - 40); a["sn"] += 1
                if ty == "Pass":
                    p = e.get("pass", {})
                    if "end_location" not in p or not loc:
                        continue
                    a["passes"] += 1
                    ok = "outcome" not in p
                    end = p["end_location"]
                    a["pass_len"] += p.get("length", 0)
                    if ok:
                        a["passes_ok"] += 1
                        d0, d1 = dgoal(loc), dgoal(end)
                        pt = p.get("type", {}).get("name")
                        if d0 - d1 >= 0.25 * d0 and end[0] >= 40 and pt not in ("Corner", "Free Kick", "Throw-in", "Goal Kick", "Kick Off"):
                            a["prog_passes"] += 1
                        if in_box(end[0], end[1]) and not in_box(loc[0], loc[1]):
                            a["passes_into_box"] += 1
                    if p.get("length", 0) >= 32.8:
                        a["long"] += 1
                    if p.get("cross"):
                        a["crosses"] += 1
                    if p.get("through_ball"):
                        a["through_balls"] += 1
                    if p.get("shot_assist") or p.get("goal_assist"):
                        a["key_passes"] += 1
                    if p.get("aerial_won"):
                        a["aerials_won"] += 1
                elif ty == "Ball Receipt*":
                    if "outcome" not in e.get("ball_receipt", {}):
                        if loc[0] >= 80:
                            a["receipts_f3"] += 1
                        if in_box(loc[0], loc[1]):
                            a["receipts_box"] += 1
                elif ty == "Carry":
                    end = e.get("carry", {}).get("end_location")
                    if not end or not loc:
                        continue
                    a["carry_dist"] += math.hypot(end[0] - loc[0], end[1] - loc[1])
                    d0, d1 = dgoal(loc), dgoal(end)
                    if d0 - d1 >= 0.25 * d0 and end[0] >= 40:
                        a["prog_carries"] += 1
                elif ty == "Dribble":
                    if e.get("dribble", {}).get("outcome", {}).get("name") == "Complete":
                        a["dribbles"] += 1
                elif ty == "Shot":
                    s = e.get("shot", {})
                    if s.get("type", {}).get("name") != "Penalty":
                        a["shots"] += 1
                        a["npxg"] += s.get("statsbomb_xg", 0)
                    kp = s.get("key_pass_id")
                    if kp and kp in by_id:
                        kpe = by_id[kp]
                        if kpe.get("player"):
                            S[kpe["player"]["id"]]["xa"] += s.get("statsbomb_xg", 0)
                    if s.get("aerial_won"):
                        a["aerials_won"] += 1
                elif ty == "Pressure":
                    a["pressures"] += 1
                elif ty == "Interception":
                    if e.get("interception", {}).get("outcome", {}).get("name") in WON:
                        a["interceptions"] += 1
                elif ty == "Duel":
                    d = e.get("duel", {})
                    if d.get("type", {}).get("name") == "Tackle" and d.get("outcome", {}).get("name") in WON:
                        a["tackles"] += 1
                elif ty == "Block":
                    a["blocks"] += 1
                elif ty == "Clearance":
                    a["clearances"] += 1
                    if e.get("clearance", {}).get("aerial_won"):
                        a["aerials_won"] += 1
                elif ty == "Ball Recovery":
                    if not e.get("ball_recovery", {}).get("recovery_failure"):
                        a["recoveries"] += 1
                elif ty == "Foul Committed":
                    a["fouls"] += 1
                elif ty in ("Dispossessed", "Miscontrol"):
                    a["turnovers"] += 1
        print(comp, "processed; running total matches:", total_matches, file=sys.stderr)

    return S, POSMIN, TEAMMIN, COMPS, NAME, total_matches
