/**
 * Chart model: a song as structured data (CLAUDE.md §1, §9). Layout and
 * styling live in src/chart; nothing here knows about positions or fonts,
 * except that chord-line items are pinned to characters of the lyric.
 */
import { chordLabel, type ChordName, type Voicing } from "./voicing.js";

export type SectionType =
  | "intro" | "verse" | "prechorus" | "refrain" | "chorus" | "bridge"
  | "break" | "solo" | "interlude" | "outro" | "ending" | "other";

export interface Chart {
  meta: ChartMeta;
  sections: Section[];
  /** Cover page choices (CLAUDE.md §4.3). Omitted: one diagram per chord, in order of first use. */
  cover?: CoverSpec;
}

/**
 * What the cover shows. The layout (columns, scale, pages) is chosen by the
 * solver in src/cover from the number of diagrams.
 */
export interface CoverSpec {
  /**
   * Diagrams in order. Omitted: the chart's chords in order of first use
   * (chartChords), each with the library's default voicing.
   */
  diagrams?: CoverDiagram[];
  /** Label of the alternate group, printed "Alternate (for Acoustic):". Default "for Acoustic". */
  alternateLabel?: string;
}

export interface CoverDiagram {
  /** Chord as written, e.g. "Bbm7/C". */
  chord: string;
  /** A voicing id from the shared library (src/voicings), or a custom shape. Default: the library's first voicing for the chord. */
  voicing?: string | Voicing;
  /** Note under the diagram, e.g. "for Bridge only". */
  note?: string;
  /** "alternate": listed after the main diagrams, under "Alternate (for ...):". */
  group?: "alternate";
}

export interface ChartMeta {
  title: string;
  artist: string;
  year?: number;
  /** Key as printed, e.g. "G", "Em", "F#", "Eb". Empty: no key printed (e.g. the "No Key" sample). */
  key: string;
  /** Mode printed in brackets after the key, e.g. "Bb Mixolydian" in "Key of Eb [Bb Mixolydian]". */
  mode?: string;
  /** Guitar capo fret, printed "Capo on 1". */
  capo?: number;
  /** Feel printed in the header, e.g. "Swing". */
  feel?: string;
  bpm?: number;
  /** ISO date printed top left (last-saved vs revision date is open question §10.5). */
  date?: string;
  /** Time signature. Default 4/4; inline `meter` items change it from their bar on. */
  meter?: Meter;
  /** Language of the lyrics ("en", "es", "tl"...), for sung syllables. Default: rules lyrics.defaultLanguage. */
  language?: string;
  /** The song's original key, when the chart is transposed. The cover prints "Original" unless this differs from `key`. */
  originalKey?: string;
  /** Tuning label for the cover and the chart header, e.g. "Eb Standard Tuning", "Drop D Tuning". */
  tuning?: string;
  /**
   * How this song splits words into sung syllables where it differs from the
   * automatic split, written with hyphens ("ded-i-cat-ed"; "fire" = one
   * syllable). Overrides rules lyrics.exceptions for this chart.
   */
  syllables?: string[];
}

export interface Meter { top: number; bottom: number }

export interface Section {
  type: SectionType;
  /** Label as printed in the left column, e.g. "Intro", "1st Ver", "Ref 1". Ordinals are superscripted. */
  label: string;
  blocks: Block[];
}

export type Block = LineBlock | SnippetBlock | NotationBlock | NoteBlock;

/** One chord line over one lyric line. Either part may be empty. */
export interface LineBlock {
  kind: "line";
  lyrics: LyricPiece[];
  /** Chord-line groups, each pinned to a character of the concatenated lyric text. */
  above: Anchor[];
  /**
   * Beat of the line's first bar on which the lyric enters, in beat-tag
   * syntax ("2", "1&", "2e", "3"...). Omitted: the lyric starts with the bar.
   * Groups anchored at character 0 stay on beat 1 at the left edge and the
   * lyric starts later, so the gap shows the reader the lyric comes in after
   * the downbeat chord (owner, 2026-11-09).
   */
  lyricEntry?: string;
  /**
   * Optional lyric timing marks (owner, 2026-11-09: sparse, only where the
   * natural spacing would mislead). Each pins lyric character `at` to a beat
   * of bar `bar` (1-based within the line, default 1), so the layout spaces
   * the syllable at its place in time.
   */
  rhythm?: RhythmMark[];
}

export interface RhythmMark { at: number; beat: string; bar?: number }

const SUBDIVISIONS: Record<string, number> = { "": 0, e: 1 / 4, "&": 1 / 2, a: 3 / 4, te: 1 / 3, ta: 2 / 3 };

/**
 * Position of a single beat tag as beats after beat 1: "1" = 0, "1&" = 0.5,
 * "2" = 1, "2a" = 1.75, "3te" = 2.33. Returns undefined for anything else
 * (lists, bare subdivisions, malformed tags).
 */
export function beatOffset(tag: string): number | undefined {
  const m = /^([1-9]\d?)(e|&|a|te|ta)?$/.exec(tag.trim());
  if (!m) return undefined;
  return Number(m[1]) - 1 + SUBDIVISIONS[m[2] ?? ""]!;
}

export type LyricPiece =
  | { text: string; style?: LyricStyle }
  /** A mark printed inline in the lyric line, e.g. the "{2." of a repeat ending. */
  | { item: ChordLineItem };

export type LyricStyle =
  /** Italic: sung by backup vocalists (Legend ***). */
  | "backup"
  /** Smaller aside such as "(thanks to you)", italic. (verify) */
  | "aside"
  /** Smaller aside, upright. (verify) */
  | "asideUpright";

export interface Anchor {
  /**
   * Index into the lyric text (all text pieces joined). The first chord in
   * the group is drawn over this character; bar lines before it hang to the
   * left. An index at or past the end of the lyric places the group after it.
   */
  at: number;
  items: ChordLineItem[];
  /**
   * Timing relative to the lyric (owner, 2026-11-08), shown through spacing:
   * - "on" (default): the chord's root is drawn right over character `at`.
   * - "before": played just before the syllable starting at `at`. The lyric
   *   opens a gap before `at` and the chord sits close to that syllable.
   * - "after": played just after the syllable that ends before `at`. Same gap,
   *   but the chord sits close to the previous syllable.
   * "on" groups at or past the end of the lyric go on the 0.5" tab grid.
   */
  place?: "on" | "before" | "after";
  /** Push the group to the right margin instead (e.g. "(simile)" at line end). */
  alignRight?: boolean;
}

/** Direction words of the Legend (rules symbols.directions). */
export type Direction =
  | "simile" | "ritard" | "NC" | "dstrn" | "Vamp" | "1/2T"
  | "2T" | "a tempo" | "accel" | "freely" | "cresc" | "oct" | "rasg";

export type ChordLineItem =
  | { t: "bar" }
  /** The "-" of "| -" (display-only; meaning not in the Legend). */
  | { t: "same" }
  | { t: "chord"; chord: ChordName; beats?: string; noBass?: boolean; paren?: boolean }
  /**
   * "/E": a bass change with no chord, meaning the same chord over a new bass
   * note (owner, 2026-11-09). Timed like a chord change.
   */
  | { t: "bass"; bass: string; beats?: string }
  /**
   * "(+Drm)". `beats` says when the instrument comes in or drops out:
   * "(+Drm)[4]" = drums come in on beat 4 (owner, 2026-11-09).
   */
  | { t: "instrument"; op: "add" | "remove" | "only" | "except"; text: string; beats?: string }
  /**
   * A free-text instruction, e.g. "(Use chords for Verse)" (owner,
   * 2026-11-09). Drawn in parentheses unless `paren` is false; a ⊕ or ⊗ in
   * the text is drawn as the Legend symbol.
   */
  | { t: "text"; text: string; paren?: boolean }
  | { t: "stop"; kind: "abrupt" | "hold"; beats?: string; beatsFirst?: boolean }
  /** Legend words (rules symbols.directions); 2T to rasg added from the full Legend (2026-11-27). */
  | { t: "direction"; text: Direction }
  /** "(2x)": play this many times (Legend "#x"). */
  | { t: "times"; text: string }
  /**
   * Circled riff reference, printed number `n`. `riff` says which repeated
   * riff it points to: 1 (default) prints dark blue, 2 light blue (owner,
   * 2026-11-08). Light is only needed when a chart repeats more than one riff.
   */
  | { t: "ref"; n: number; riff?: number }
  | { t: "meter"; top: number; bottom: number }
  /** Legend: an octave lower. */
  | { t: "arrowDown" }
  /** Legend: an octave higher. */
  | { t: "arrowUp" }
  /** Legend: fermata, hold or pause. */
  | { t: "fermata" }
  /** "{" plus the repeat number, e.g. "{2." */
  | { t: "endingOpen"; n: string }
  | { t: "endingClose" };

/** A notation PNG placed as a flow block (CLAUDE.md §8). Chord symbols are baked into the image. */
export interface SnippetBlock {
  kind: "snippet";
  /** Path or URL of the PNG. */
  src: string;
  /** Size on the page, in points. */
  width: number;
  height: number;
  /** Text printed over the top band of the image, e.g. "(⊕RGtr)" or "(simile)". */
  overlay?: { x: number; items: ChordLineItem[]; alignRight?: boolean }[];
  /**
   * Where the image's bars sit: for each bar, x of beat 1 (pt from the content
   * edge) and the bar's width (beat 1 to the next bar's beat 1). The line
   * directly under the snippet spaces its timed syllables on this axis, so
   * they line up under the notes.
   */
  timeline?: { bars: { x: number; width: number }[] };
}

/**
 * Native notation (owner, 2026-11-09): a riff or intro stored as MusicXML and
 * drawn by the program, instead of a PNG with the chord names baked in.
 * Chord names above it come from `above`, placed on the real beat positions;
 * a lyric line right after it is spaced on the same beats.
 */
export interface NotationBlock {
  kind: "notation";
  /** MusicXML file, next to the chart JSON. */
  src: string;
  /** Tab, standard notation, or both. Default: rules notation.defaultStaves. */
  staves?: "tab" | "standard" | "both";
  /** First and last measure of the file to show (1-based, inclusive). Default: all. */
  bars?: [number, number];
  /** Chord names and marks over the notation, each at a bar (1-based within the shown bars) and beat. */
  above?: NotationAnchor[];
  /** Small label before the first chord name, e.g. "Lead". */
  instrument?: string;
  /** Image to show if the notation can't be drawn (e.g. the original snippet). */
  fallback?: { src: string; width: number; height: number };
}

export interface NotationAnchor { bar: number; beat: string; items: ChordLineItem[] }

/**
 * A full-width text line such as "Repeat Chorus". A `section` piece refers
 * back to an earlier section: on paper the reader's eye goes back to it (its
 * label is colored so it is easy to find); a future web/tablet view can copy
 * that section in instead.
 */
export interface NoteBlock {
  kind: "note";
  pieces: ({ text: string } | SectionRef)[];
}

export interface SectionRef {
  section: SectionType;
  text: string;
  /** Label of the exact section meant (e.g. "1st Ver"). Default: the latest earlier section of that type. */
  label?: string;
}

/**
 * Resolves every "Repeat ..." reference to the index of the section it means:
 * the latest earlier section with that label, or else of that type.
 * Returns the referenced section indices and any references that match nothing.
 */
export function resolveRepeats(chart: Chart): { targets: Set<number>; refs: Map<SectionRef, number>; unresolved: string[] } {
  const targets = new Set<number>();
  const refs = new Map<SectionRef, number>();
  const unresolved: string[] = [];
  chart.sections.forEach((section, i) => {
    for (const block of section.blocks) {
      if (block.kind !== "note") continue;
      for (const piece of block.pieces) {
        if (!("section" in piece)) continue;
        let found = -1;
        for (let j = i - 1; j >= 0; j--) {
          const s = chart.sections[j]!;
          if (piece.label !== undefined ? s.label === piece.label : s.type === piece.section) { found = j; break; }
        }
        if (found >= 0) { targets.add(found); refs.set(piece, found); }
        else unresolved.push(`"${piece.text}" (${piece.label ?? piece.section}) does not match an earlier section`);
      }
    }
  });
  return { targets, refs, unresolved };
}

/**
 * The chart's chords in order of first use, one per printed name: chord-line
 * groups, inline lyric items, snippet overlays and notation chord names. A
 * bass change with no chord ("/E") counts as the chord before it over the new
 * bass, e.g. "C/E" (verify with the owner).
 */
export function chartChords(chart: Chart): ChordName[] {
  const seen = new Map<string, ChordName>();
  let current: ChordName | undefined;
  const visit = (items: ChordLineItem[]) => {
    for (const item of items) {
      let chord: ChordName | undefined;
      if (item.t === "chord") chord = item.chord;
      else if (item.t === "bass" && current) chord = { ...current, bass: item.bass };
      if (!chord) continue;
      if (item.t === "chord") current = chord;
      const label = chordLabel(chord);
      if (!seen.has(label)) seen.set(label, chord);
    }
  };
  for (const section of chart.sections) {
    for (const block of section.blocks) {
      if (block.kind === "line") {
        // Lyric items and chord groups, in left-to-right order.
        const items: { at: number; items: ChordLineItem[] }[] = block.above.map((a) => ({ at: a.at, items: a.items }));
        let at = 0;
        for (const piece of block.lyrics) {
          if ("item" in piece) items.push({ at, items: [piece.item] });
          else at += piece.text.length;
        }
        items.sort((a, b) => a.at - b.at);
        for (const g of items) visit(g.items);
      } else if (block.kind === "snippet") {
        for (const o of [...(block.overlay ?? [])].sort((a, b) => a.x - b.x)) visit(o.items);
      } else if (block.kind === "notation") {
        const order = (a: NotationAnchor) => a.bar * 1000 + (beatOffset(a.beat) ?? 0);
        for (const a of [...(block.above ?? [])].sort((a, b) => order(a) - order(b))) visit(a.items);
      }
    }
  }
  return [...seen.values()];
}
