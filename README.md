# Euro 2024 — Data Stories

Match, team and player visualisations of UEFA Euro 2024, plus a scroll-through data story, built on
[StatsBomb Open Data](https://github.com/statsbomb/open-data).

**Stack:** Next.js (App Router, fully static) · TypeScript · D3 scales/shapes with hand-built SVG · Python data pipeline.

## Product story (60-second version)

- **Question:** can open event data tell a better story about a tournament than the scoreline? The headline piece is `/story`: *Spain won everything. Should they have?*
- **Audience:** football fans and analysts who want to explore matches, teams and players, not just read a summary.
- **Approach:** one clear story up front, then self-serve exploration (matches, teams, players, comparisons, "players who play like…") for readers who want to dig in.
- **Choices I made:**
  - Shoot-outs are excluded from xG and shot stats.
  - The progressive pass/carry and percentile definitions are my own, and documented.
  - The colour palette is validated for colour-vision deficiency, and shot outcome is also encoded by fill style, never colour alone.
  - Player similarity describes *style*, not quality.
  - The site is fully static, with processed data committed, so it builds without the raw download.
- **Honest limits:** seven matches or fewer per team is a small sample, xG is one model's estimate, and event data has no off-ball tracking. Detail is on the site's `/about` page.
- **How AI was used:** built by directing an AI coding agent (Claude Code), with me setting the questions, the metric definitions and the quality bar.

## Pages
- `/story` — scrollytelling: *Spain won everything. Should they have?*
- `/matches`, `/matches/[id]` — shot maps with freeze-frame defender positions, xG race, stat bars, line-ups, pass networks, territory (field tilt, PPDA) and pressure heatmaps
- `/teams`, `/teams/[slug]` — xG created vs conceded, finishing vs expectation, squad utilisation (rotation, minutes, subs), pressing, corner delivery
- `/players/positions/[grp]` — defenders, midfielders, forwards, goalkeepers: ranked by an overall radar score or any single metric
- `/players/compare?a=…&b=…` — two same-position players on a percentile dot plot, with per-90 values
- `/players`, `/players/[id]` — a computed key finding with annotated ranking, goals vs xG, top creators, percentile radar, shot map, goalkeeper shot-stopping, player-style map and “players who play like…”

## Run it
```bash
npm install
npm run fetch   # download raw StatsBomb JSON into data-raw/ (gitignored, ~150MB)
npm run data    # process into compact JSON in data/ (committed)
python3 scripts/process_extras.py   # squads, pass networks, pressing, GK, corners
bash scripts/fetch_intl.sh          # international pool for similarity (Euro 2020, WC 2018/22, Copa 24, AFCON 23)
python3 scripts/positions.py        # position-specific radar metrics, percentiles and overall score
python3 scripts/similarity.py       # needs numpy + scikit-learn; writes data/similar.json
npm run dev
```
`data/` is committed so the site builds without the raw download.

## Tests
```bash
npm run build
npx playwright install chromium   # once
npm run test:e2e                  # 40 tests: desktop and phone
```
Smoke tests (every page loads, no console errors, no sideways scroll, navigation, 404, StatsBomb credit) and
axe accessibility checks. Known accessibility issues are listed as a baseline in `tests/e2e/a11y.spec.ts`; any new
serious or critical issue fails the build. CI runs the same on every pull request.

## Notes
- Pitch coordinates are StatsBomb's 120×80; every team attacks towards x = 120.
- Shoot-outs are excluded from xG / shot stats. Progressive passes/carries (≥25% closer to goal, ending past x=40)
  and the radar percentiles (vs same-position players with 180+ minutes) are my own definitions.
- Colour: categorical palette validated for colour-vision deficiency on the dark chart surface; shot outcome is
  also encoded by fill style, never colour alone.

- Similarity: 28 per-90 style features (passing, carrying, shooting, defending, average position), count features
  sqrt-transformed and z-scored, Euclidean distance within 579 outfield players with 360+ minutes. The score rescales
  distance so 100 is identical and 0 is the median pair. The map is a t-SNE projection of the same features. It describes
  *style*, not quality, and goalkeepers are excluded.

## Attribution
Data © Hudl StatsBomb, used under their open-data licence, which requires crediting StatsBomb as the source
(and using their logo when publishing). Check the [licence terms](https://github.com/statsbomb/open-data/blob/master/LICENSE.pdf)
before sharing publicly.

**Logo:** the Hudl StatsBomb logo lives at `public/statsbomb-logo.png` (from their [Media Pack](https://statsbomb.com/media-pack/)). The site footer shows it, linked to statsbomb.com. Swap the file (`.svg` or `.png`) to update it.
