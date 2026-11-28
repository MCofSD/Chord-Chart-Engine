/**
 * The house style documents in samples/ (Lyric Format, Music Legend; owner
 * 2026-11-27): header block fields, the full Legend's marks and instruments.
 * No lyrics here: header strings and marks only.
 */
import { describe, expect, it } from "vitest";
import type { ChartMeta, ChordLineItem } from "../src/model/chart.js";
import { headerInfo } from "../src/chart/render.js";
import { itemRuns } from "../src/chart/items.js";
import { readInfo, type ReviewItem } from "../src/importers/pdf-chart/index.js";
import { LEGEND } from "../src/legend/registry.js";
import { INSTRUMENTS, RULES } from "../src/rules/index.js";
import { parseChartText, writeChartText } from "../src/text-format/index.js";
import { itemText, parseGroup } from "../src/text-format/tokens.js";

const meta = (m: Partial<ChartMeta>): ChartMeta => ({ title: "T", artist: "A", key: "G", ...m });

describe("header block", () => {
  it("prints key, mode, tuning, capo, feel, meter and BPM in the rules' order", () => {
    // Transposed charts (originalKey differs) print the key; owner 2026-11-27.
    expect(headerInfo(meta({ key: "Eb", originalKey: "D", mode: "Bb Mixolydian", capo: 1, feel: "Swing", bpm: 125 }))).toBe("Key of Eb [Bb Mixolydian], Capo on 1, Swing, BPM=125");
    expect(headerInfo(meta({ key: "D", originalKey: "E", tuning: "Drop D Tuning", bpm: 72 }))).toBe("Key of D, Drop D Tuning, BPM=72");
    expect(headerInfo(meta({ key: "G", originalKey: "A", meter: { top: 6, bottom: 8 }, bpm: 90 }))).toBe("Key of G, 6/8 Time, BPM=90");
  });

  it("prints the key only when transposed", () => {
    expect(headerInfo(meta({ key: "Eb", mode: "Bb Mixolydian", capo: 1, bpm: 125 }))).toBe("Capo on 1, BPM=125");
    expect(headerInfo(meta({ key: "G", originalKey: "G", bpm: 90 }))).toBe("BPM=90");
    expect(headerInfo(meta({ key: "A", originalKey: "G", bpm: 90 }))).toBe("Key of A, BPM=90");
  });

  it("leaves out a 4/4 meter, unset fields and an empty key", () => {
    expect(headerInfo(meta({ key: "G", originalKey: "F", meter: { top: 4, bottom: 4 }, bpm: 131 }))).toBe("Key of G, BPM=131");
    expect(headerInfo(meta({ key: "", originalKey: "G", bpm: 80 }))).toBe("BPM=80");
  });

  it("reads the same fields back from an imported header", () => {
    const read = (text: string) => {
      const m: ChartMeta = { title: "", artist: "", key: "" };
      const review: ReviewItem[] = [];
      readInfo(text, m, review);
      return { m, review };
    };
    let r = read("6/1/2026 SONG (Band, 1999) (Key of Eb [Bb Mixolydian], Capo on 1, Swing, BPM=125)");
    expect(r.m).toMatchObject({ key: "Eb", mode: "Bb Mixolydian", capo: 1, feel: "Swing", bpm: 125 });
    expect(r.review).toEqual([]);
    r = read("SONG (Band, 2009) (Key of D, Drop D Tuning, BPM=72)");
    expect(r.m).toMatchObject({ key: "D", tuning: "Drop D Tuning", bpm: 72 });
    // A mismatched bracket, as typed in one sample.
    expect(read("SONG (Band, 2001) (Key of Eb (F Dorian], BPM=87)").m).toMatchObject({ key: "Eb", mode: "F Dorian", bpm: 87 });
    expect(read("SONG (Band, 1997) (Key of Db, BPM=64)").m).toMatchObject({ key: "Db", bpm: 64 });
    r = read("SONG (Band, 2015) (BPM=)");
    expect(r.m.key).toBe("");
    expect(r.review.map((x) => x.message)).toEqual(["no key in the header block"]);
  });

  it("reads and writes Mode, Capo and Feel in the chart text format", () => {
    const { chart, problems } = parseChartText("Title: T\nArtist: A\nKey: Eb\nMode: Bb Mixolydian\nCapo: 1\nFeel: Swing\nBPM: 125\n\n# Intro\n|G\n");
    expect(problems).toEqual([]);
    expect(chart.meta).toMatchObject({ mode: "Bb Mixolydian", capo: 1, feel: "Swing" });
    expect(writeChartText(chart)).toMatch(/Mode: Bb Mixolydian\nCapo: 1\nFeel: Swing\n/);
  });
});

describe("full Music Legend", () => {
  it("has every Legend instrument, plus the older spellings", () => {
    expect(Object.keys(RULES.legend.instruments)).toHaveLength(37);
    for (const name of ["AGtr", "BUVox", "MGtr", "Orgn", "Snth", "XStk", "Org", "Synth"]) expect(INSTRUMENTS).toContain(name);
  });

  it("flags an instrument that is not in the Legend", () => {
    const ok = parseChartText("Title: T\nKey: G\n\n# Intro\n(+Bss/Drm) (-AGtr)\n");
    expect(ok.problems).toEqual([]);
    const bad = parseChartText("Title: T\nKey: G\n\n# Intro\n(+Kazoo)\n");
    expect(bad.problems.map((p) => p.message)).toEqual([expect.stringContaining('"Kazoo" is not an instrument in the Music Legend')]);
  });

  it("confirms the marks the Legend defines, and has cover markup for each printable one", () => {
    const ids = new Set(LEGEND.filter((e) => e.confirmed).map((e) => e.id));
    const marks = ["add", "remove", "nc", "simile", "ritard", "times", "meter", "arrowUp", "arrowDown", "fermata", "doubleTime", "aTempo", "accel", "freely", "cresc", "oct", "rasg", "nthTime"];
    for (const id of marks) expect(ids).toContain(id);
    const printable = new Set([...RULES.cover.legend.footnotes, ...RULES.cover.legend.entries].map((e) => e.id));
    for (const id of printable) expect(ids).toContain(id);
    for (const id of marks) expect(printable).toContain(id);
  });

  it("reads and writes the new marks in the text format", () => {
    const cases: [string, ChordLineItem][] = [
      ["2T", { t: "direction", text: "2T" }],
      ["(a tempo)", { t: "direction", text: "a tempo" }],
      ["(accel)", { t: "direction", text: "accel" }],
      ["(cresc)", { t: "direction", text: "cresc" }],
      ["(rasg)", { t: "direction", text: "rasg" }],
      ["↑", { t: "arrowUp" }],
      ["𝄐", { t: "fermata" }],
    ];
    for (const [text, item] of cases) {
      expect(parseGroup(text)).toEqual({ items: [item] });
      expect(itemText(item).text).toBe(text);
    }
    expect(parseGroup("(fermata)")).toEqual({ items: [{ t: "fermata" }] });
    // 1/2T still reads as half time, not as "1/2" plus "T".
    expect(parseGroup("1/2T")).toEqual({ items: [{ t: "direction", text: "1/2T" }] });
  });

  it("draws the new marks: italic words in parentheses, the fermata as a red glyph", () => {
    const runs = itemRuns({ t: "direction", text: "a tempo" });
    expect(runs.map((r) => (r.kind === "text" ? r.text : r.kind))).toEqual(["(", "a tempo", ")"]);
    expect(runs[1]).toMatchObject({ face: "arialItalic", fill: RULES.legend.colors.red });
    const f = itemRuns({ t: "fermata" });
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ kind: "glyph", fill: RULES.legend.colors.red });
    expect(itemRuns({ t: "arrowUp" })[0]).toMatchObject({ kind: "text", text: "↑" });
  });
});
