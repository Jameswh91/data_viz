import type { Metadata } from "next";
import Link from "next/link";
import { getSimilar, getTournament } from "@/lib/data";
import { AUTHOR } from "@/lib/site";

export const metadata: Metadata = { title: "About this project" };

const H = ({ children }: { children: React.ReactNode }) => <h2 style={{ fontSize: "1.5rem", margin: "44px 0 12px" }}>{children}</h2>;

export default function About() {
  const t = getTournament();
  const sim = getSimilar();
  const goals = t.teams.reduce((a, x) => a + x.gf, 0);
  const og = t.teams.reduce((a, x) => a + x.ogf, 0);
  return (
    <div className="wrap" style={{ paddingTop: 56, maxWidth: 780 }}>
      <div className="eyebrow">About this project</div>
      <h1 style={{ margin: "14px 0 18px", fontSize: "clamp(2.2rem,5vw,3.6rem)" }}>Turning match data into something you can explore.</h1>
      <p className="lede">
        Spain won all seven games at Euro 2024. Did the chances say the same? This site started as that question and grew into an explorer for every match, team and player of the tournament.
      </p>

      <p className="byline">
        By <b>{AUTHOR.name ?? "the author"}</b>, {AUTHOR.role}
        {AUTHOR.linkedin && <>{" · "}<a href={AUTHOR.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></>}
        {" · "}<a href={AUTHOR.github} target="_blank" rel="noreferrer">GitHub</a>
      </p>

      <H>Who built it</H>
      <p>
        I’m {AUTHOR.name ?? "the author"}, a Senior Product Manager with a background in data analytics and engineering delivery. I turn complex information into products that help people understand what’s happening, ask better questions and make informed decisions.
      </p>
      <p>
        This project brings together two longstanding interests: football and data visualisation. I wanted to explore the stories behind Euro 2024’s results, then give readers the tools to investigate those stories themselves—from tournament-wide patterns to the defenders surrounding an individual shot.
      </p>
      <p>
        I took it from an initial question to a live product, shaping the analysis, defining the metrics, directing the visual experience and validating the results. It reflects how I approach product development: find a worthwhile problem, make complex data understandable, and refine the experience through evidence and feedback.
      </p>
      <p>
        I used Claude Code to accelerate implementation, with responsibility for the product direction, analytical choices and quality of the finished experience remaining mine.
      </p>
      <p className="muted">
        <a href={AUTHOR.repo} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>Source code</a>
        {" · "}<a href={AUTHOR.github} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>GitHub</a>
        {AUTHOR.linkedin && <>{" · "}<a href={AUTHOR.linkedin} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>LinkedIn</a></>}
      </p>

      <H>The data</H>
      <p>
        Event data from <a href="https://github.com/statsbomb/open-data" target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>Hudl StatsBomb’s open data</a>: every pass, shot, carry and defensive action, with an xG value and the positions of nearby players for each shot.
        Euro 2024 covers {t.matches.length} matches. The player-similarity feature adds Euro 2020, the 2018 and 2022 World Cups, Copa América 2024 and AFCON 2023 ({sim.matches} matches in all).
        Penalty shoot-outs are excluded from every shot and xG figure.
      </p>

      <H>How it works</H>
      <p>
        Python scripts turn the raw event files into compact JSON (committed to the repo, so the site builds without the 150&nbsp;MB download). A statically generated Next.js site reads that JSON and draws every chart as hand-built SVG, using D3 only for scales and shapes. Hosting is Vercel, with an automatic deploy on each push.
      </p>

      <H>Metrics I defined</H>
      <ul className="about-list">
        <li><b>Goals vs xG.</b> Compares goals scored from shots with xG, so own goals (which have no shot) are left out. Euro 2024 had {goals} goals, {og} of them own goals.</li>
        <li><b>Progressive passes and carries.</b> Moves the ball at least 25% closer to goal and ends beyond the 40-yard-line mark (x ≥ 40 of 120), so only moves into the attacking two-thirds count. Set-piece passes are excluded.</li>
        <li><b>Field tilt.</b> Share of each side’s final-third passes, in 5-minute windows, smoothed over 15.</li>
        <li><b>PPDA.</b> Passes the opposition makes in their own 60% of the pitch, divided by the team’s defensive actions in that same area (lower = more aggressive pressing).</li>
        <li><b>Goalkeeper “xG faced minus goals conceded”.</b> Counts every shot the opposition took while the keeper was on the pitch, not only shots on target.</li>
        <li><b>Position radars and overall score.</b> Eight metrics per position, each a percentile among same-position players with 180+ minutes; the overall score is their average. The sets are my choice and are volume-based, so they describe activity and style, not who was best.</li>
        <li><b>Key finding on player pages.</b> Computed, not hand-written: of {14} tournament totals (goals, expected assists, key passes, progressive carries and so on), the page leads with the one where the player ranks highest, if that is top three among outfield players. Totals reward minutes, so the page says how many minutes were played.</li>
        <li><b>Player comparison.</b> Two players in the same position, on that position’s eight measures: percentile among same-position players with 180+ minutes, with the per-90 figure alongside. The gap summary is calculated from those percentiles.</li>
        <li><b>Player similarity.</b> 28 per-90 style features, standardised and compared by Euclidean distance among {sim.players.length} outfield players with 360+ minutes; the 0–100 score rescales that distance (100 identical, 0 a typical pair). The map is a t-SNE projection. It measures style, not quality.</li>
      </ul>

      <H>Design decisions</H>
      <ul className="about-list">
        <li>One dark editorial look, with a categorical colour palette checked for colour-blind legibility on the chart background. Shot outcome is also encoded by fill style, not colour alone.</li>
        <li>Every chart has hover and keyboard-focus tooltips, direct labels where space allows, and a plain-language note on how to read it.</li>
        <li>Charts that would be unreadable on a phone are laid out under their text instead of beside it.</li>
      </ul>

      <H>Checks, and one correction</H>
      <ul className="about-list">
        <li>For all {t.matches.length} matches, goals from shots plus own goals equal the final score, and player goals sum to team goals from shots (107).</li>
        <li>Similarity lists were sanity-checked against football knowledge (for example Kroos’s nearest matches are Modrić and Valverde; Van Dijk’s are Lovren and Glik) and a position filter was added where roles are hybrid.</li>
        <li><b>Correction.</b> An early version said Spain scored 4.4 more goals than their xG. A reviewer pointed out that Spain’s 15 goals included one own goal. On comparable goals from shots the figure is +3.4, still the largest surplus of any team, but not the highest rate per game (Switzerland’s was higher). The story, charts and post now say so.</li>
      </ul>

      <H>Limitations</H>
      <ul className="about-list">
        <li>Seven matches or fewer per team is a small sample. A lot of finishing and goalkeeping “skill” is also variance.</li>
        <li>xG is one model’s estimate. Rankings of chance quality are not rankings of team quality: opponents, extra time and match state all differ.</li>
        <li>Event data has no off-ball tracking, so pressing, shape and defensive measures are approximations.</li>
        <li>Per-90 volume metrics favour players on teams that have more of the ball or more defending to do.</li>
      </ul>

      <p className="muted" style={{ marginTop: 40 }}>
        Data © Hudl StatsBomb, used under their open-data licence. An independent project, not affiliated with or endorsed by Hudl StatsBomb, UEFA, FIFA, CONMEBOL or CAF.{" "}
        <Link href="/story" style={{ textDecoration: "underline" }}>Read the Spain story →</Link>
      </p>
    </div>
  );
}
