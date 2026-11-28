/**
 * The owner's decisions of 2026-11-27 (OPEN-QUESTIONS D1 and others):
 * chart size chosen per chart (20 pt down to 16 pt), print and tablet page
 * versions, end bars on Intro and Break, the cover Legend listing only the
 * marks used, and the last-saved date. Made-up charts; no lyrics.
 */
import { describe, expect, it } from "vitest";
import type { Chart, ChordLineItem, LineBlock, Section } from "../src/model/chart.js";
import { renderChart, withEndBar } from "../src/chart/render.js";
import { frameFor, scaleSteps } from "../src/chart/frame.js";
import { CHART } from "../src/chart/tokens.js";
import { legendUsed } from "../src/legend/used.js";
import { renderCover } from "../src/cover/render.js";
import { stampDate } from "../src/text-format/edit.js";

const bar: ChordLineItem = { t: "bar" };
const ch = (root: string): ChordLineItem => ({ t: "chord", chord: { root } });
const line = (above: LineBlock["above"], lyric = ""): LineBlock => ({ kind: "line", lyrics: lyric ? [{ text: lyric }] : [], above });
const section = (label: string, n: number, lyric = "la la la", type: Section["type"] = "verse"): Section => ({
  type, label, blocks: Array.from({ length: n }, () => line([{ at: 0, items: [bar, ch("G")] }], lyric)),
});
const chartOf = (sections: Section[]): Chart => ({ meta: { title: "Made Up", artist: "Nobody", key: "C" }, sections });

describe("chart size: 20 pt when it fits, down to 16 pt", () => {
  it("steps from 100% to 80%", () => {
    expect(scaleSteps()).toEqual([1, 0.95, 0.9, 0.85, 0.8]);
  });

  it("keeps a short chart at 20 pt, drawn without a scale group", () => {
    const r = renderChart(chartOf([section("V", 3)]));
    expect(r.scale).toBe(1);
    expect(r.pages[0]).not.toMatch(/<g transform="scale\(/);
    expect(r.pages[0]).toMatch(new RegExp(`font-size="${CHART.chord.rootSize}"`));
  });

  it("shrinks a chart that would run past 2 pages, never below 16 pt", () => {
    const long = renderChart(chartOf(Array.from({ length: 9 }, (_, i) => section(`S${i}`, 4))));
    expect(long.scale).toBeLessThan(1);
    expect(long.scale).toBeGreaterThanOrEqual(0.8);
    expect(long.pages[0]).toMatch(new RegExp(`<g transform="scale\\(${long.scale}\\)">`));
    expect(long.warnings.join()).toMatch(/chart size reduced to fit/);
    const huge = renderChart(chartOf(Array.from({ length: 30 }, (_, i) => section(`S${i}`, 4))));
    expect(huge.scale).toBe(0.8);
  });

  it("shrinks a line that is too wide before narrowing it", () => {
    const wide = "la ".repeat(28).trim(); // too wide at 20 pt, fits at 16 pt
    const r = renderChart(chartOf([section("V", 1, wide)]));
    const at20 = renderChart(chartOf([section("V", 1, wide)]), { scale: 1 });
    expect(r.scale).toBeLessThan(1);
    expect(at20.pages[0]).toMatch(/scale\(0\.\d+ 1\)/); // at 20 pt the line had to narrow
  });

  it("honors a fixed scale", () => {
    expect(renderChart(chartOf([section("V", 1)]), { scale: 0.8 }).scale).toBe(0.8);
  });
});

describe("page versions", () => {
  it("print keeps 0.25 in margins, tablet 0.1 in sides and no top or bottom margin", () => {
    const p = frameFor("print", 1), t = frameFor("tablet", 1);
    expect(p.headerLeft).toBe(18);
    expect(t.headerLeft).toBe(7.2);
    expect(p.contentLeft).toBe(18 + 36);
    expect(t.contentLeft).toBeCloseTo(43.2, 6); // the recent charts' 0.6 in
    expect(t.contentRight).toBeCloseTo(604.8, 6);
    expect(t.bottom).toBe(779); // the recent charts' lowest rule
    expect(p.bottom).toBe(792 - 18 - 13);
    expect(p.firstY - t.firstY).toBe(18);
    // Body units: page points / scale.
    expect(frameFor("tablet", 0.8).contentLeft).toBeCloseTo(43.2 / 0.8, 6);
  });

  it("renders both, the tablet version with more room", () => {
    const c = chartOf([section("V", 2)]);
    const print = renderChart(c, { profile: "print" }), tablet = renderChart(c, { profile: "tablet" });
    expect(print.profile).toBe("print");
    expect(tablet.profile).toBe("tablet");
    expect(print.pages[0]).not.toEqual(tablet.pages[0]);
  });
});

describe("end bars on Intro and Break", () => {
  it("closes the last bar of the line when it doesn't end with a bar line", () => {
    const b = line([{ at: 0, items: [bar, ch("E")] }, { at: 0, items: [{ t: "times", text: "4x" }] }]);
    const out = withEndBar(b);
    expect(out.above.map((a) => a.items.map((i) => i.t))).toEqual([["bar", "chord"], ["bar"], ["times"]]);
    expect(b.above).toHaveLength(2); // the chart data is unchanged
    const closed = line([{ at: 0, items: [bar, ch("E"), bar] }]);
    expect(withEndBar(closed)).toBe(closed);
    const stopped = line([{ at: 0, items: [bar, ch("E"), { t: "stop", kind: "abrupt" }] }]);
    expect(withEndBar(stopped)).toBe(stopped);
  });

  it("draws one more bar line on an Intro's last line, none on a Verse", () => {
    const bars = (c: Chart) => (renderChart(c).pages[0]!.match(/>\|</g) ?? []).length;
    const sec = (type: Section["type"]): Section => ({ type, label: type, blocks: [line([{ at: 0, items: [bar, ch("E")] }])] });
    expect(bars(chartOf([sec("intro")]))).toBe(bars(chartOf([sec("verse")])) + 1);
  });
});

describe("cover Legend: only the marks the chart uses", () => {
  it("collects marks and instruments from chord lines and lyrics", () => {
    const c = chartOf([{ type: "intro", label: "Intro", blocks: [
      line([{ at: 0, items: [bar, { t: "chord", chord: { root: "G" }, beats: "2", noBass: true }, { t: "instrument", op: "add", text: "Drm/Bss" }, { t: "direction", text: "Vamp" }] }]),
      { kind: "line", lyrics: [{ text: "ooh", style: "backup" }], above: [] },
    ] }]);
    const use = legendUsed(c);
    expect([...use.ids].sort()).toEqual(["add", "backup", "beat", "instrument", "noBass", "vamp"]);
    expect(use.instruments).toEqual(["Bss", "Drm"]); // the Legend's order
  });

  it("prints those entries and instruments, and leaves the rest out", () => {
    const c = chartOf([{ type: "intro", label: "Intro", blocks: [line([{ at: 0, items: [bar, ch("G"), { t: "instrument", op: "add", text: "Drm" }, { t: "direction", text: "Vamp" }] }])] }]);
    const svg = renderCover(c).pages.join("");
    expect(svg).toMatch(/>Vamp</);
    expect(svg).toMatch(/>Drm</);
    expect(svg).toMatch(/>drums</);
    expect(svg).not.toMatch(/>dstrn</);
    expect(svg).not.toMatch(/Gray colored chords/);
    expect(svg).toMatch(/>changes</); // the * footnote always prints (drawn word by word)
  });
});

describe("last-saved date", () => {
  it("sets or adds the Date line in the header", () => {
    expect(stampDate("Title: T\nDate: 2025-01-02\n\n# V\n", "2026-11-27")).toBe("Title: T\nDate: 2026-11-27\n\n# V\n");
    expect(stampDate("Title: T\nKey: G\n\n# V\n", "2026-11-27")).toBe("Title: T\nKey: G\nDate: 2026-11-27\n\n# V\n");
    const same = "Title: T\nDate: 2026-11-27\n";
    expect(stampDate(same, "2026-11-27")).toBe(same);
  });
});
