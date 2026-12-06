import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/inter-tight";
import "./globals.css";
import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import Nav from "@/components/Nav";

// StatsBomb's open-data terms ask for their logo from the Media Pack. Drop it in public/ as
// statsbomb-logo.svg (or .png) and it appears in the footer automatically.
const logo = ["svg", "png"].map((e) => `statsbomb-logo.${e}`).find((f) => fs.existsSync(path.join(process.cwd(), "public", f)));

export const metadata: Metadata = {
  title: { default: "Euro 2024 — Data Stories", template: "%s · Euro 2024 Data" },
  description: "Match, player and team visualisations of UEFA Euro 2024, built on StatsBomb open data.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main>{children}</main>
        <footer className="footer">
          <div className="wrap" style={{ display: "flex", gap: 24, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
            <div style={{ maxWidth: 760 }}>
              Data provided by <a href="https://statsbomb.com" target="_blank" rel="noreferrer">Hudl StatsBomb</a> via its{" "}
              <a href="https://github.com/statsbomb/open-data" target="_blank" rel="noreferrer">open data</a> (event data incl. xG and freeze-frames: UEFA Euro 2024, plus Euro 2020, World Cups 2018 and 2022, Copa América 2024 and AFCON 2023 for the player-similarity pool).
              Progressive-action and percentile definitions are my own. An independent project (<Link href="/about" style={{ textDecoration: "underline" }}>about this project</Link>), not affiliated with or endorsed by Hudl StatsBomb, UEFA, FIFA, CONMEBOL or CAF.
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {logo && (
              <a href="https://statsbomb.com" target="_blank" rel="noreferrer" style={{ textDecoration: "none", display: "inline-flex" }}>
                <img src={`/${logo}`} alt="Hudl StatsBomb" height={28} style={{ height: 28, width: "auto" }} />
              </a>
            )}
          </div>
        </footer>
      </body>
    </html>
  );
}
