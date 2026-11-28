/**
 * renderChart(chart) -> one SVG string per US Letter page.
 *
 * Pure and deterministic: font metrics are static tables, so the same chart
 * always produces the same SVG, with no DOM or browser (CLAUDE.md §6.5, §7).
 * Headless Chromium can print the pages to PDF later.
 */
import { beatOffset, resolveRepeats, type Block, type Chart, type ChartMeta, type Meter, type NotationBlock, type NoteBlock, type SectionRef, type SnippetBlock } from "../model/chart.js";
import { notationAxis, type NotationRender } from "../notation/axis.js";
import { groupRuns, itemRuns } from "./items.js";
import { fitLine, type LaidLine } from "./line.js";
import { DEFAULT_METER, lineTiming } from "./timing.js";
import { esc, fmt, runsToSvg, runsWidth, type Run } from "./runs.js";
import { CHART } from "./tokens.js";
import { textWidth } from "../text/metrics.js";

export interface RenderChartOptions {
  /** Lowest y a section rule may sit at before the section moves to the next page. */
  bottomLimit?: number;
  /**
   * Draws a notation block (see src/notation/render.ts; scripts pass one that
   * reads the MusicXML next to the chart). Without it, notation blocks show
   * their fallback image, or a placeholder.
   */
  notation?: (block: NotationBlock, width: number) => NotationRender;
  /**
   * For the editor: tag each lyric text piece with where it comes from,
   * `<g data-lyric="section:block:from">`, so a click on the page can find the
   * syllable, and mark the blank space left of each line's lyric,
   * `<rect data-line-start="section:block">`, and each divider between
   * sections in `<rect data-insert="N">` (N = index a section inserted there
   * would get; 0 = the rule under the title), each section label in
   * `<g data-section="N">` and each note line in `<g data-note="section:block">`.
   * Off for printing and export.
   */
  annotate?: boolean;
}

export interface RenderedChart {
  pages: string[];
  warnings: string[];
}

const P = CHART;

/** "1st Ver" -> "1" + superscript "st" + " Ver". */
function labelRuns(label: string, fill: string, bold: boolean): Run[] {
  const face = bold ? "arialBold" : "arial";
  const m = label.match(/^(\d+)(st|nd|rd|th)\b(.*)$/);
  if (!m) return [{ kind: "text", text: label, size: P.section.labelSize, face, fill }];
  return [
    { kind: "text", text: m[1]!, size: P.section.labelSize, face, fill },
    { kind: "text", text: m[2]!, size: P.section.ordinalSize, face, fill, dy: -P.section.ordinalRaise },
    { kind: "text", text: m[3]!, size: P.section.labelSize, face, fill },
  ];
}

/** Color of each repeated section, and which section each Repeat piece points to. */
interface RepeatColors { bySection: Map<number, string>; refs: Map<SectionRef, number> }

/**
 * Repeated sections are colored in priority order from the top of the chart:
 * blue, green, purple, brown, orange, violet red (owner, 2026-11-08 and 2026-11-15). A seventh reuses the last color.
 */
function repeatColors(chart: Chart, warnings: string[]): RepeatColors {
  const { targets, refs, unresolved } = resolveRepeats(chart);
  warnings.push(...unresolved);
  const palette = P.repeatColors;
  const bySection = new Map<number, string>();
  [...targets].sort((a, b) => a - b).forEach((index, rank) => {
    if (rank === palette.length) warnings.push(`more than ${palette.length} repeated sections; "${chart.sections[index]!.label}" and later reuse the last color`);
    bySection.set(index, palette[Math.min(rank, palette.length - 1)]!);
  });
  return { bySection, refs };
}

/** Colored (bold) only when a later "Repeat ..." points back here, so the reader can find it. */
function sectionStyle(index: number, colors: RepeatColors): { fill: string; bold: boolean } {
  const fill = colors.bySection.get(index);
  return fill ? { fill, bold: true } : { fill: P.colors.ink, bold: false };
}

/** A laid block; a line that wrapped has several rows, each a chord row and a lyric row. */
interface LaidBlock { block: Block; rows?: LaidLine[]; notation?: LaidNotation; /** "section:block" when annotating. */ source?: string }

/** A drawn notation block: the notation, and its chord-name row (if any). */
interface LaidNotation { render?: NotationRender; above: { x: number; runs: Run[] }[]; hasRow: boolean }

/**
 * Vertical spacing. Normally the measured values; tightened toward
 * render.squish when that keeps a chart within render.page.targetPages.
 */
interface Vertical { rowHeight: number; baseline: number; padTop: number; padBottom: number }

/** Vertical spacing squished by `s` (0 = the rules' max, used whenever there is room; 1 = the minimums). */
function vertical(s: number): Vertical {
  const Q = P.squish, lerp = (a: number, b: number) => a + (b - a) * s;
  const rowHeight = lerp(P.row.height, Q.minRowHeight);
  // The baseline keeps its distance from the row's bottom (room for descenders).
  return { rowHeight, baseline: rowHeight - (P.row.height - P.row.baseline), padTop: lerp(P.section.padTop, Q.minPadTop), padBottom: lerp(P.section.padBottom, Q.minPadBottom) };
}

function blockHeight(b: LaidBlock, V: Vertical): number {
  if (b.block.kind === "snippet") return b.block.height;
  if (b.block.kind === "notation") {
    const n = b.notation!;
    const body = n.render?.height ?? b.block.fallback?.height ?? P.notation.placeholderHeight;
    return (n.hasRow ? V.rowHeight : 0) + body + P.notation.gapBelow;
  }
  if (b.block.kind === "note") return V.rowHeight;
  return b.rows!.reduce((h, r) => h + rowCount(r), 0) * V.rowHeight;
}

const rowCount = (line: LaidLine) => Math.max((line.chords.length ? 1 : 0) + (line.lyrics.length ? 1 : 0), 1);

/** Time axis of a snippet's image (time in beats -> x), if it declares one. */
function snippetAxis(snippet: SnippetBlock, meter: Meter): ((t: number) => number) | undefined {
  const bars = snippet.timeline?.bars;
  if (!bars?.length) return undefined;
  return (t) => {
    const k = Math.min(Math.max(Math.floor(t / meter.top), 0), bars.length - 1);
    const bar = bars[k]!;
    return P.content.left + bar.x + (t - k * meter.top) * (bar.width / meter.top);
  };
}

/**
 * Draws a notation block and places its chord names on the real beats; the
 * group's beat point (a chord's weighted middle) sits on the beat, pushed
 * right only if it would collide with the one before.
 */
function layoutNotation(block: NotationBlock, draw: RenderChartOptions["notation"], warnings: string[]): LaidNotation {
  let render: NotationRender | undefined;
  if (draw) {
    try { render = draw(block, P.content.right - P.content.left); warnings.push(...render.warnings); }
    catch (e) { warnings.push(`notation ${block.src} could not be drawn (${e instanceof Error ? e.message : String(e)}); ${block.fallback ? "showing its fallback image" : "showing a placeholder"}`); }
  } else warnings.push(`notation ${block.src} not drawn (no notation renderer given); ${block.fallback ? "showing its fallback image" : "showing a placeholder"}`);

  const above: LaidNotation["above"] = [];
  let x = P.content.left;
  if (block.instrument) {
    const runs: Run[] = [{ kind: "text", text: block.instrument, size: P.notation.instrumentSize, face: "arialItalic", fill: P.colors.ink }];
    above.push({ x, runs });
    x += runsWidth(runs) + P.spacing.itemGap;
  }
  if (render && block.above?.length) {
    const axis = notationAxis(render);
    const barStart = (bar: number) => render!.bars.slice(0, bar - 1).reduce((s, b) => s + b.beats, 0);
    const anchors = [...block.above].sort((a, b) => a.bar - b.bar || (beatOffset(a.beat) ?? 0) - (beatOffset(b.beat) ?? 0));
    for (const a of anchors) {
      const off = beatOffset(a.beat);
      if (off === undefined) warnings.push(`notation ${block.src}: beat "${a.beat}" is not a single beat; placed on beat 1`);
      const at = P.content.left + axis(barStart(a.bar) + (off ?? 0));
      const { runs, beatPoint } = groupRuns(a.items);
      const gx = Math.max(at - (beatPoint ?? 0), x);
      above.push({ x: gx, runs });
      x = gx + runsWidth(runs) + P.spacing.groupGap;
    }
  } else if (!render && block.above?.length) warnings.push(`notation ${block.src}: chord names need the notation to be drawn; left out`);
  return { ...(render ? { render } : {}), above, hasRow: above.length > 0 };
}

/** Lays out a section's blocks; `meter` carries inline meter changes from line to line. */
function layoutBlocks(blocks: Block[], meter: { current: Meter }, draw: RenderChartOptions["notation"], warnings: string[], lyrics: { language?: string; syllables?: readonly string[] }): LaidBlock[] {
  const laid: LaidBlock[] = [];
  return blocks.map((block, i) => {
    if (block.kind === "notation") { const b = { block, notation: layoutNotation(block, draw, warnings) }; laid[i] = b; return b; }
    if (block.kind !== "line") { laid[i] = { block }; return laid[i]!; }
    const prev = blocks[i - 1];
    const prevRender = laid[i - 1]?.notation?.render;
    const axis = prev?.kind === "snippet" ? snippetAxis(prev, meter.current)
      : prevRender ? ((ax) => (t: number) => P.content.left + ax(t))(notationAxis(prevRender)) : undefined;
    const lang = lyrics;
    const rows = fitLine(block, axis ? { meter: meter.current, axis, ...lang } : { meter: meter.current, ...lang });
    meter.current = lineTiming(block, meter.current).endMeter;
    laid[i] = { block, rows };
    return laid[i]!;
  });
}

function sectionHeight(blocks: LaidBlock[], V: Vertical): number {
  return V.padTop + blocks.reduce((h, b) => h + blockHeight(b, V), 0) + V.padBottom;
}

function noteRuns(note: NoteBlock, colors: RepeatColors): Run[] {
  return note.pieces.map((p): Run => {
    if ("section" in p) {
      const target = colors.refs.get(p);
      const fill = (target !== undefined && colors.bySection.get(target)) || P.colors.ink;
      return { kind: "text", text: p.text, size: P.note.sectionSize, face: "arialBold", fill };
    }
    return { kind: "text", text: p.text, size: P.note.size, face: "arial", fill: P.colors.ink };
  });
}

function placedSvg(line: { x: number; runs: Run[] }[], baseline: number): string {
  return line.map((p) => runsToSvg(p.runs, p.x, baseline).svg).join("");
}

/** SVG for one block whose rows start at `top`. */
function blockSvg(b: LaidBlock, top: number, colors: RepeatColors, V: Vertical): string {
  const { block } = b;
  if (block.kind === "notation") {
    const n = b.notation!;
    let svg = n.above.map((p) => runsToSvg(p.runs, p.x, top + V.baseline).svg).join("");
    const y = top + (n.hasRow ? V.rowHeight : 0);
    if (n.render) svg += `<g transform="translate(${fmt(P.content.left)} ${fmt(y)})">${n.render.svg}</g>`;
    else if (block.fallback) svg += `<image href="${esc(block.fallback.src)}" x="${fmt(P.content.left)}" y="${fmt(y)}" width="${fmt(block.fallback.width)}" height="${fmt(block.fallback.height)}" preserveAspectRatio="none"/>`;
    else svg += `<rect x="${fmt(P.content.left)}" y="${fmt(y)}" width="${fmt(P.content.right - P.content.left)}" height="${fmt(P.notation.placeholderHeight)}" fill="none" stroke="${P.colors.rule}" stroke-dasharray="4 3"/>` +
      runsToSvg([{ kind: "text", text: `notation: ${block.src}`, size: P.marks.smallSize, face: "arialItalic", fill: P.colors.lyric }], P.content.left + 6, y + P.notation.placeholderHeight / 2 + 4).svg;
    return svg;
  }
  if (block.kind === "snippet") {
    let svg = `<image href="${esc(block.src)}" x="${fmt(P.content.left)}" y="${fmt(top)}" width="${fmt(block.width)}" height="${fmt(block.height)}" preserveAspectRatio="none"/>`;
    for (const o of block.overlay ?? []) {
      const runs = o.items.flatMap((item, i) => (i ? [{ kind: "space", width: P.spacing.itemGap } as Run, ...itemRuns(item)] : itemRuns(item)));
      const x = o.alignRight ? P.content.right - runsWidth(runs) : P.content.left + o.x;
      svg += runsToSvg(runs, x, top + P.section.labelBaselineOverSnippet).svg;
    }
    return svg;
  }
  if (block.kind === "note") {
    const svg = runsToSvg(noteRuns(block, colors), P.section.labelX, top + V.baseline).svg;
    return b.source === undefined ? svg : `<g data-note="${b.source}">${svg}</g>`;
  }

  let y = top;
  let out = "";
  for (const [ri, line] of b.rows!.entries()) {
    let svg = "";
    const rowTop = y;
    if (line.chords.length) { svg += placedSvg(line.chords, y + V.baseline); y += V.rowHeight; }
    if (line.lyrics.length) {
      const src = b.source;
      svg += src === undefined ? placedSvg(line.lyrics, y + V.baseline)
        : line.lyrics.map((p) => {
          const s = placedSvg([p], y + V.baseline);
          return p.chars ? `<g data-lyric="${src}:${p.chars[0]}">${s}</g>` : s;
        }).join("");
      y += V.rowHeight;
    }
    if (!line.chords.length && !line.lyrics.length) y += V.rowHeight;
    if (line.scaleX < 1) {
      const l = P.content.left;
      svg = `<g transform="translate(${fmt(l)} 0) scale(${line.scaleX.toFixed(4)} 1) translate(${fmt(-l)} 0)">${svg}</g>`;
    }
    // Editor: the blank space left of the line's lyric (from the page edge), where a
    // click sets the chord on beat 1 and the beat the lyric comes in on (lyricEntry).
    // Drawn first, so the line's own text stays on top.
    if (ri === 0 && b.source !== undefined && line.lyrics.length) {
      const l = P.content.left;
      const lyricX = l + (line.lyrics[0]!.x - l) * line.scaleX;
      svg = `<rect data-line-start="${b.source}" x="0" y="${fmt(rowTop)}" width="${fmt(Math.max(0, lyricX - 1))}" height="${fmt(y - rowTop)}" fill="transparent"/>` + svg;
    }
    out += svg;
  }
  return out;
}

/**
 * The right-hand header block without its parentheses, e.g. "Key of Eb [Bb
 * Mixolydian], Capo on 1, Swing, BPM=125". Fields, order and wording come
 * from rules render.header.info; unset fields are left out, and the meter
 * only prints when it is not the default (Lyric Format guide: "if not 4/4").
 */
export function headerInfo(m: ChartMeta): string {
  const I = P.header.info;
  const f = I.formats as Record<string, string>;
  const put = (field: string, value: string | number) => f[field]!.replace("{value}", String(value));
  const parts: string[] = [];
  for (const field of I.order) {
    if (field === "key") {
      if (m.key) parts.push(put("key", m.key) + (m.mode ? put("mode", m.mode) : ""));
    } else if (field === "meter") {
      const d = DEFAULT_METER;
      if (m.meter && (m.meter.top !== d.top || m.meter.bottom !== d.bottom)) parts.push(put("meter", `${m.meter.top}/${m.meter.bottom}`));
    } else {
      const v = (m as unknown as Record<string, string | number | undefined>)[field];
      if (v !== undefined && v !== "") parts.push(put(field, v));
    }
  }
  return parts.join(", ");
}

function headerSvg(chart: Chart): string {
  const H = P.header;
  const m = chart.meta;
  let svg = "";
  if (m.date) {
    const [y, mo, d] = m.date.split("-").map(Number);
    svg += runsToSvg([{ kind: "text", text: `${mo}/${d}/${y}`, size: H.dateSize, face: "calibri", fill: P.colors.ink }], H.left, H.baseline).svg;
  }
  const artist = ` (${m.artist}${m.year ? `, ${m.year}` : ""})`;
  const title: Run[] = [
    { kind: "text", text: m.title.toUpperCase(), size: H.titleSize, face: "calibriBold", fill: P.colors.ink },
    { kind: "text", text: artist, size: H.artistSize, face: "calibri", fill: P.colors.ink },
  ];
  svg += runsToSvg(title, H.titleCenter - runsWidth(title) / 2, H.baseline).svg;
  const info = headerInfo(m);
  const keyText = info ? `(${info})` : "";
  svg += runsToSvg([{ kind: "text", text: keyText, size: H.keySize, face: "calibri", fill: P.colors.ink }], H.right - textWidth(keyText, H.keySize, "calibri"), H.baseline).svg;
  return svg;
}

const rule = (y: number) =>
  `<rect x="${fmt(P.rule.x1)}" y="${fmt(y)}" width="${fmt(P.rule.x2 - P.rule.x1)}" height="${fmt(P.rule.thickness)}" fill="${P.colors.rule}"/>`;

export function renderChart(chart: Chart, options: RenderChartOptions = {}): RenderedChart {
  const bottom = options.bottomLimit ?? P.page.bottomLimit;
  const warnings: string[] = [];
  const colors = repeatColors(chart, warnings);
  const meter = { current: chart.meta.meter ?? DEFAULT_METER };
  const laid = chart.sections.map((section, si) => {
    const blocks = layoutBlocks(section.blocks, meter, options.notation, warnings, {
      ...(chart.meta.language !== undefined ? { language: chart.meta.language } : {}),
      ...(chart.meta.syllables?.length ? { syllables: chart.meta.syllables } : {}),
    });
    if (options.annotate) blocks.forEach((b, bi) => { if (b.rows || b.block.kind === "note") b.source = `${si}:${bi}`; });
    for (const b of blocks) for (const r of b.rows ?? []) for (const w of r.warnings) warnings.push(`${section.label || section.type}: ${w}`);
    return blocks;
  });

  // Owner (2026-11-09): keep each section whole on its page; if the chart would
  // run past the target page count, squish vertical spacing just enough to fit.
  const target = P.page.targetPages;
  const paginateAt = (s: number) => paginate(chart, laid, colors, vertical(s), bottom, options.annotate === true);
  let pages = paginateAt(0);
  // Squish only when that keeps the chart within the target; a longer chart keeps normal spacing.
  if (pages.length > target && paginateAt(1).length <= target) {
    let lo = 0, hi = 1; // smallest squish that fits
    for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (paginateAt(mid).length <= target) hi = mid; else lo = mid; }
    pages = paginateAt(hi);
    warnings.push(`vertical spacing tightened to fit ${target} page(s): rows ${vertical(hi).rowHeight.toFixed(2)} pt (max ${P.row.height}, min ${P.squish.minRowHeight})`);
  }
  return finish(chart, pages, warnings);
}

/** Lays sections onto pages. A section moves whole to the next page if it doesn't fit; it splits only if taller than a page. */
function paginate(chart: Chart, laid: LaidBlock[][], colors: RepeatColors, V: Vertical, bottom: number, annotate: boolean): string[][] {
  // Editor: a band along a divider, where a click inserts a section (index n) there.
  const band = (n: number, y: number) =>
    annotate ? `<rect data-insert="${n}" x="0" y="${fmt(y - P.editor.insertBand / 2)}" width="${fmt(P.page.width)}" height="${fmt(P.editor.insertBand)}" fill="transparent"/>` : "";
  const pages: string[][] = [[band(0, P.rule.firstY), headerSvg(chart), rule(P.rule.firstY)]];
  let y = P.rule.firstY;
  const newPage = () => {
    pages.push([rule(P.rule.firstY)]);
    y = P.rule.firstY;
  };
  for (const [index, section] of chart.sections.entries()) {
    let blocks = laid[index]!;
    // A section with no lines yet (just added in the editor) shows its label on one blank row.
    const empty = blocks.length === 0;
    const height = empty ? V.padTop + V.rowHeight + V.padBottom : sectionHeight(blocks, V);
    if (y + height > bottom && y > P.rule.firstY) newPage();

    let first = true;
    while (first || blocks.length) {
      let take = blocks.length;
      while (take > 1 && y + sectionHeight(blocks.slice(0, take), V) > bottom) take--;
      const part = blocks.slice(0, take);
      blocks = blocks.slice(take);

      const page = pages[pages.length - 1]!;
      const top = y + V.padTop;
      let label = "";
      if (first && section.label) {
        const { fill, bold } = sectionStyle(index, colors);
        const firstBlock = part[0]?.block;
        const labelBaseline = firstBlock?.kind === "snippet" ? y + P.section.labelBaselineOverSnippet : top + V.baseline;
        label = runsToSvg(labelRuns(section.label, fill, bold), P.section.labelX, labelBaseline).svg;
        if (!annotate) page.push(label);
      }
      let rowTop = top;
      for (const b of part) {
        page.push(blockSvg(b, rowTop, colors, V));
        rowTop += blockHeight(b, V);
      }
      // Editor: the label goes on top of the line-start band of the section's first line, so a click finds it.
      if (annotate && label) page.push(`<g data-section="${index}">${label}</g>`);
      label = "";
      if (empty) rowTop += V.rowHeight;
      y = rowTop + V.padBottom;
      page.push(rule(y));
      // Under everything else, so lyrics and line starts keep their clicks.
      if (!blocks.length && annotate) page.unshift(band(index + 1, y));
      first = false;
      if (blocks.length) newPage();
    }
  }
  return pages;
}

function finish(chart: Chart, pages: string[][], warnings: string[]): RenderedChart {
  const total = pages.length;
  if (total > P.page.targetPages) warnings.push(`chart is ${total} pages; the aim is ${P.page.targetPages} or fewer`);
  return {
    warnings,
    pages: pages.map((body, i) => {
      const footer = `Page ${i + 1} of ${total}`;
      const fx = (P.page.width - textWidth(footer, P.footer.size, "calibri")) / 2;
      const foot = runsToSvg([{ kind: "text", text: footer, size: P.footer.size, face: "calibri", fill: P.colors.ink }], fx, P.footer.baseline).svg;
      return (
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${P.page.width} ${P.page.height}" width="8.5in" height="11in">` +
        `<title>${esc(chart.meta.title)}, page ${i + 1} of ${total}</title>` +
        `<rect width="${P.page.width}" height="${P.page.height}" fill="#FFFFFF"/>` +
        body.join("") +
        foot +
        `</svg>`
      );
    }),
  };
}
