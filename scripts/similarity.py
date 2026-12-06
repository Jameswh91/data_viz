#!/usr/bin/env python3
"""
Player similarity across an international-tournament pool.

Pool (all StatsBomb open data): Euro 2024 (data-raw/), then data-raw-intl/{euro20,wc18,wc22,copa24,afcon23}.
Each outfield player with >= MIN_MINUTES in the pool becomes a vector of per-90 style features; features are
standardised, weighted, and compared with Euclidean distance. A t-SNE map is also produced.

Output: data/similar.json
"""
import json, math, os, sys, collections
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
POOLS = [
    ("EURO 24", os.path.join(ROOT, "data-raw")),
    ("EURO 20", os.path.join(ROOT, "data-raw-intl", "euro20")),
    ("WC 22", os.path.join(ROOT, "data-raw-intl", "wc22")),
    ("WC 18", os.path.join(ROOT, "data-raw-intl", "wc18")),
    ("COPA 24", os.path.join(ROOT, "data-raw-intl", "copa24")),
    ("AFCON 23", os.path.join(ROOT, "data-raw-intl", "afcon23")),
]
MIN_MINUTES = 360
K_NEIGHBOURS = 30

# key, label, weight, kind ("count" -> sqrt per-90, "rate" -> as is, "pos" -> as is)
FEATURES = [
    ("avg_x", "Average position (depth)", 1.5, "pos"),
    ("width", "Width (wide vs central)", 1.5, "pos"),
    ("npxg", "Non-penalty xG", 1, "count"),
    ("shots", "Shots", 1, "count"),
    ("xa", "Expected assists", 1, "count"),
    ("key_passes", "Key passes", 1, "count"),
    ("passes_into_box", "Passes into the box", 1, "count"),
    ("crosses", "Crosses", 1, "count"),
    ("dribbles", "Dribbles won", 1, "count"),
    ("receipts_box", "Receptions in the box", 1, "count"),
    ("receipts_f3", "Receptions in the final third", 1, "count"),
    ("passes", "Passes attempted", 1, "count"),
    ("pass_pct", "Pass accuracy", 1, "rate"),
    ("prog_passes", "Progressive passes", 1, "count"),
    ("prog_carries", "Progressive carries", 1, "count"),
    ("carry_dist", "Carrying distance", 1, "count"),
    ("long_pct", "Long-pass share", 1, "rate"),
    ("through_balls", "Through balls", 1, "count"),
    ("pass_len", "Average pass length", 1, "rate"),
    ("pressures", "Pressures", 1, "count"),
    ("tackles", "Tackles won", 1, "count"),
    ("interceptions", "Interceptions", 1, "count"),
    ("recoveries", "Ball recoveries", 1, "count"),
    ("blocks", "Blocks", 1, "count"),
    ("clearances", "Clearances", 1, "count"),
    ("aerials_won", "Aerial duels won", 1, "count"),
    ("fouls", "Fouls committed", 1, "count"),
    ("turnovers", "Dispossessed / miscontrols", 1, "count"),
]
FKEYS = [f[0] for f in FEATURES]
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


S = collections.defaultdict(collections.Counter)          # per player counting stats
POSMIN = collections.defaultdict(collections.Counter)     # minutes by position group
TEAMMIN = collections.defaultdict(collections.Counter)    # minutes by team
COMPS = collections.defaultdict(set)
NAME = {}

total_matches = 0
for comp, base in POOLS:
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

# ---- build feature matrix
rows, raws = [], []
for pid, a in S.items():
    if a["min"] < MIN_MINUTES or a["sn"] == 0:
        continue
    grp = max(POSMIN[pid].items(), key=lambda kv: kv[1])[0]
    if grp == "GK":
        continue
    n90 = a["min"] / 90
    raw = {
        "avg_x": a["sx"] / a["sn"], "width": a["sy"] / a["sn"],
        "pass_pct": 100 * a["passes_ok"] / a["passes"] if a["passes"] else 0,
        "long_pct": 100 * a["long"] / a["passes"] if a["passes"] else 0,
        "pass_len": a["pass_len"] / a["passes"] if a["passes"] else 0,
    }
    for k, _, _, kind in FEATURES:
        if k not in raw:
            raw[k] = a[k] / n90
    rows.append((pid, grp, a["min"]))
    raws.append(raw)

X = np.array([[r[k] for k in FKEYS] for r in raws], dtype=float)
Xt = X.copy()
for j, (k, _, _, kind) in enumerate(FEATURES):
    if kind == "count":
        Xt[:, j] = np.sqrt(np.maximum(Xt[:, j], 0))
mu, sd = Xt.mean(0), Xt.std(0)
sd[sd == 0] = 1
Z = (Xt - mu) / sd
W = np.array([f[2] for f in FEATURES])
Zw = Z * W
n = len(rows)
print("players in pool:", n, "matches:", total_matches, file=sys.stderr)

# pairwise Euclidean distance
D = np.sqrt(((Zw[:, None, :] - Zw[None, :, :]) ** 2).sum(-1))
iu = np.triu_indices(n, 1)
dmed = float(np.median(D[iu]))
def sim(d):
    """100 = identical profile; 0 = as different as a typical random pair (median pairwise distance)."""
    return float(np.clip(100 * (1 - d / dmed), 0, 100))

# t-SNE map
from sklearn.manifold import TSNE
emb = TSNE(n_components=2, perplexity=30, init="pca", random_state=7, learning_rate="auto").fit_transform(Zw)
emb = (emb - emb.min(0)) / (emb.max(0) - emb.min(0)) * 100

labels = {f[0]: f[1] for f in FEATURES}
out = []
for i, (pid, grp, mins) in enumerate(rows):
    order = np.argsort(D[i])
    nn = [[int(rows[j][0]), round(sim(D[i][j]), 1)] for j in order[1:K_NEIGHBOURS + 1]]
    z = Z[i]
    skip = ("avg_x", "width")
    order_z = [j for j in np.argsort(-z) if FKEYS[j] not in skip]
    highs = [j for j in order_z if z[j] >= 0.8][:3]
    lows = [j for j in order_z[::-1] if z[j] <= -0.8][:2]
    traits = [{"k": FKEYS[j], "label": labels[FKEYS[j]], "z": round(float(z[j]), 2)} for j in highs]
    weak = [{"k": FKEYS[j], "label": labels[FKEYS[j]], "z": round(float(z[j]), 2)} for j in lows]
    team = max(TEAMMIN[pid].items(), key=lambda kv: kv[1])[0]
    out.append({
        "id": int(pid), "name": NAME[pid], "grp": grp, "team": team, "comps": sorted(COMPS[pid]), "min": round(mins),
        "x": round(float(emb[i][0]), 2), "y": round(float(emb[i][1]), 2),
        "traits": traits, "weak": weak, "nn": nn,
        "raw": {k: round(float(raws[i][k]), 2) for k in FKEYS},
    })
out.sort(key=lambda p: -p["min"])
json.dump({"features": [{"k": f[0], "label": f[1]} for f in FEATURES], "players": out, "min_minutes": MIN_MINUTES,
           "matches": total_matches, "pool": [c for c, b in POOLS if os.path.exists(os.path.join(b, "matches.json"))]},
          open(os.path.join(ROOT, "data", "similar.json"), "w"), separators=(",", ":"))
print("wrote data/similar.json", len(out), "players", file=sys.stderr)
