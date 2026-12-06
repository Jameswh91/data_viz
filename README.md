# Euro 2024 — Data Stories

Match, team and player visualisations of UEFA Euro 2024, plus a scroll-through data story, built on
[StatsBomb Open Data](https://github.com/statsbomb/open-data).

**Stack:** Next.js (App Router, fully static) · TypeScript · D3 scales/shapes with hand-built SVG · Python data pipeline.

## Pages
- `/story` — scrollytelling: *Spain won everything. Should they have?*
- `/matches`, `/matches/[id]` — shot maps with freeze-frame defender positions, xG race, stat bars, line-ups
- `/teams`, `/teams/[slug]` — xG created vs conceded, finishing vs expectation, per-match chance quality
- `/players`, `/players/[id]` — goals vs xG, top creators, percentile radar, shot map, match log

## Run it
```bash
npm install
npm run fetch   # download raw StatsBomb JSON into data-raw/ (gitignored, ~150MB)
npm run data    # process into compact JSON in data/ (committed, ~3MB)
npm run dev
```
`data/` is committed so the site builds without the raw download.

## Notes
- Pitch coordinates are StatsBomb's 120×80; every team attacks towards x = 120.
- Shoot-outs are excluded from xG / shot stats. Progressive passes/carries (≥25% closer to goal, ending past x=40)
  and the radar percentiles (vs same-position players with 180+ minutes) are my own definitions.
- Colour: categorical palette validated for colour-vision deficiency on the dark chart surface; shot outcome is
  also encoded by fill style, never colour alone.

## Attribution
Data © StatsBomb, used under their open-data licence, which requires crediting StatsBomb as the source
(and using their logo when publishing). Check the [licence terms](https://github.com/statsbomb/open-data/blob/master/LICENSE.pdf)
before sharing publicly.
