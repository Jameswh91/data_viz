#!/usr/bin/env python3
"""
Position-specific radar metrics, percentiles and an overall score for Euro 2024 outfield players.

Each position group (DF / MF / FW) gets its own set of 8 metrics that suit the role. A player's percentile on a
metric is measured against same-position players with >= MIN_MINUTES; the overall score is the mean percentile.
Goalkeepers are handled separately (data/gk.json).

Output: data/positions.json
"""
import json, os, sys
from features import collect

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MIN_MINUTES = 180

# key, label, unit ("p90" per-90 count, "pct" a rate in %, "avg" per-90 float shown with 2dp)
METRICS = {
    "DF": [
        ("tackles", "Tackles won"), ("interceptions", "Interceptions"), ("clearances", "Clearances"), ("blocks", "Blocks"),
        ("aerials_won", "Aerial duels won"), ("prog_passes", "Progressive passes"), ("prog_carries", "Progressive carries"),
        ("pass_pct", "Pass accuracy"),
    ],
    "MF": [
        ("prog_passes", "Progressive passes"), ("prog_carries", "Progressive carries"), ("xa", "Expected assists"),
        ("passes_into_box", "Passes into the box"), ("dribbles", "Dribbles won"), ("pressures", "Pressures"),
        ("recoveries", "Ball recoveries"), ("pass_pct", "Pass accuracy"),
    ],
    "FW": [
        ("npxg", "Non-penalty xG"), ("shots", "Shots"), ("xa", "Expected assists"), ("key_passes", "Key passes"),
        ("dribbles", "Dribbles won"), ("prog_carries", "Progressive carries"), ("receipts_box", "Receptions in the box"),
        ("pressures", "Pressures"),
    ],
}
RATES = {"pass_pct"}
KEYS = sorted({k for ms in METRICS.values() for k, _ in ms} | {"passes_ok", "passes"})

pf = json.load(open(os.path.join(ROOT, "data", "players.json")))
S, POSMIN, TEAMMIN, COMPS, NAME, total = collect([("EURO 24", os.path.join(ROOT, "data-raw"))])
print("euro 24 matches:", total, file=sys.stderr)


def per90(pid):
    a = S[pid]
    n90 = a["min"] / 90 if a["min"] else 0
    out = {}
    for k, _ in {m for ms in METRICS.values() for m in ms}:
        if k == "pass_pct":
            out[k] = 100 * a["passes_ok"] / a["passes"] if a["passes"] else 0.0
        else:
            out[k] = a[k] / n90 if n90 else 0.0
    return out


players = {}
for p in pf["players"]:
    if p["grp"] == "GK":
        continue
    players[p["id"]] = {"grp": p["grp"], "min": p["min"], "per90": per90(p["id"])}

result = {}
for grp, ms in METRICS.items():
    pool = [pid for pid, x in players.items() if x["grp"] == grp and x["min"] >= MIN_MINUTES]
    for pid in pool:
        players[pid]["pct"] = {}
    for k, _ in ms:
        vals = sorted(players[pid]["per90"][k] for pid in pool)
        for pid in pool:
            v = players[pid]["per90"][k]
            below = sum(1 for y in vals if y < v)
            equal = sum(1 for y in vals if y == v)
            players[pid]["pct"][k] = round(100 * (below + 0.5 * equal) / len(vals))
    for pid in pool:
        pc = players[pid]["pct"]
        players[pid]["score"] = round(sum(pc[k] for k, _ in ms) / len(ms), 1)
    ranked = sorted(pool, key=lambda i: -players[i]["score"])
    for r, pid in enumerate(ranked, 1):
        players[pid]["rank"] = r
    print(grp, "pool", len(pool), "top:", [(next(q["name"] for q in pf["players"] if q["id"] == i), players[i]["score"]) for i in ranked[:5]], file=sys.stderr)

out = {
    "min_minutes": MIN_MINUTES,
    "metrics": {g: [{"k": k, "label": l, "rate": k in RATES} for k, l in ms] for g, ms in METRICS.items()},
    "players": {
        str(pid): {"per90": {k: round(v, 3) for k, v in x["per90"].items()}, **({"pct": x["pct"], "score": x["score"], "rank": x["rank"]} if "pct" in x else {})}
        for pid, x in players.items()
    },
}
json.dump(out, open(os.path.join(ROOT, "data", "positions.json"), "w"), separators=(",", ":"))
print("wrote data/positions.json", len(out["players"]), file=sys.stderr)
