#!/usr/bin/env bash
# Download the StatsBomb open-data files needed for Euro 2024 (competition 55, season 282) into data-raw/.
set -euo pipefail
cd "$(dirname "$0")/.."
B=https://raw.githubusercontent.com/statsbomb/open-data/master/data
mkdir -p data-raw/events data-raw/lineups
curl -fsS "$B/matches/55/282.json" -o data-raw/matches.json
python3 -c "import json;[print(m['match_id']) for m in json.load(open('data-raw/matches.json'))]" \
  | xargs -P 12 -I{} sh -c "curl -fsS --retry 3 $B/events/{}.json -o data-raw/events/{}.json && curl -fsS --retry 3 $B/lineups/{}.json -o data-raw/lineups/{}.json"
echo "Fetched $(ls data-raw/events | wc -l) matches. Now run: npm run data"
