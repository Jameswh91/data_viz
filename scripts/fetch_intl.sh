#!/usr/bin/env bash
# Download the international-tournament pool used for player similarity into data-raw-intl/.
# Format: name:competition_id:season_id
set -euo pipefail
cd "$(dirname "$0")/.."
B=https://raw.githubusercontent.com/statsbomb/open-data/master/data
for spec in euro20:55:43 wc18:43:3 wc22:43:106 copa24:223:282 afcon23:1267:107; do
  IFS=: read -r name comp season <<< "$spec"
  d=data-raw-intl/$name; mkdir -p "$d/events" "$d/lineups"
  curl -fsS "$B/matches/$comp/$season.json" -o "$d/matches.json"
  python3 -c "import json;[print(m['match_id']) for m in json.load(open('$d/matches.json'))]" \
    | xargs -P 10 -I{} sh -c "[ -s $d/events/{}.json ] || curl -fsS --retry 3 $B/events/{}.json -o $d/events/{}.json; [ -s $d/lineups/{}.json ] || curl -fsS --retry 3 $B/lineups/{}.json -o $d/lineups/{}.json"
  echo "$name: $(ls $d/events | wc -l) matches"
done
