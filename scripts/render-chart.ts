/**
 * Renders a chart JSON to SVG pages, one PNG per page, and a printable PDF
 * with the cover pages first (CLAUDE.md §9: cover and chart are one PDF).
 * Run: npx tsx scripts/render-chart.ts chart.json [outDir] [--no-cover]   (default outDir: preview/charts)
 * Notation images named in the chart are looked up next to the JSON.
 *
 * Writes both page versions (owner, 2026-11-27): <name>.pdf (print, 0.25 in
 * margins) and <name>-tablet.pdf (0.1 in). The printed date is the chart's
 * `date`, else the JSON file's last-modified date (last-saved, owner 2026-11-27).
 */
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { renderChart } from "../src/chart/render.js";
import { PROFILES } from "../src/chart/frame.js";
import { renderCover } from "../src/cover/render.js";
import type { Chart } from "../src/model/chart.js";
import { notationFrom, writePagePngs, writePdf } from "./lib/output.js";

const args = process.argv.slice(2);
const withCover = !args.includes("--no-cover");
const [file, outDir = "preview/charts"] = args.filter((a) => a !== "--no-cover");
if (!file) throw new Error("usage: render-chart <chart.json> [outDir] [--no-cover]");
const chart: Chart = JSON.parse(readFileSync(file, "utf8"));
if (!chart.meta.date) {
  const d = statSync(file).mtime;
  chart.meta.date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const imageDir = dirname(file);
const cover = withCover ? renderCover(chart) : { pages: [], warnings: [] };
mkdirSync(outDir, { recursive: true });
const name = basename(file, ".json");
cover.pages.forEach((svg, i) => writeFileSync(join(outDir, `${name}-cover-p${i + 1}.svg`), svg));
writePagePngs(cover.pages, imageDir, outDir, `${name}-cover`);
for (const w of cover.warnings) console.warn("warning:", w);
for (const profile of PROFILES) {
  const suffix = profile === "print" ? "" : `-${profile}`;
  const { pages, warnings, scale } = renderChart(chart, { notation: notationFrom(imageDir), profile });
  pages.forEach((svg, i) => writeFileSync(join(outDir, `${name}${suffix}-p${i + 1}.svg`), svg));
  writePagePngs(pages, imageDir, outDir, `${name}${suffix}`);
  writePdf([...cover.pages, ...pages], imageDir, join(outDir, `${name}${suffix}.pdf`));
  for (const w of warnings) console.warn(`warning (${profile}):`, w);
  console.log(`${profile}: ${pages.length} Song Chart page(s) at ${Math.round(scale * 100)}% (${name}${suffix}.pdf, ${name}${suffix}-p*.svg/png)`);
}
if (cover.pages.length) console.log(`${cover.pages.length} cover page(s) first in each PDF (${name}-cover-p*.svg/png)`);
