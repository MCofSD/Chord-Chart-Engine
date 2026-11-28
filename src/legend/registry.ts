/**
 * Music Legend symbol registry (CLAUDE.md §5).
 *
 * One entry per mark that can appear in a chart. `confirmed` entries carry a
 * meaning from the Music Legend (samples/Music Legend.pdf, the full Legend,
 * owner 2026-11-27), the Lyric Format guide, or the owner. Unconfirmed
 * entries are display-only (owner decision, 2026-11-08): drawn as in today's
 * charts, meaning still open.
 *
 * `onCover` marks the entries the cover's printed Legend shows today (rules
 * cover.legend). The full Legend has many more; whether the cover should
 * print them all is an open look decision, so the cover stays as it is.
 *
 * Instrument abbreviations live in the rules file (legend.instruments).
 */
import { RULES } from "../rules/index.js";

/** Legend mark colors, from rules/chart-rules.json ("legend.colors"). */
export const LEGEND_COLORS = RULES.legend.colors;

export interface LegendEntry {
  id: string;
  /** How it looks, for documentation and the editor palette. */
  display: string;
  confirmed: boolean;
  /** Meaning from the Legend, the Lyric Format guide or the owner. Absent for display-only marks. */
  meaning?: string;
  /** Printed in the cover's Legend block today. */
  onCover?: boolean;
}

export const LEGEND: readonly LegendEntry[] = [
  // On today's cover Legend.
  { id: "beat", display: "[#] red, superscript", confirmed: true, onCover: true,
    meaning: "Beat at which a chord changes (optional). & = 8th-note intervals; [#,e,&,a] = 16th count; [#,te,ta] = triplet count, superscripted in square brackets. Lists allowed, e.g. [1&,2,3,4]; a bare subdivision inherits the previous beat." },
  { id: "repeatTime", display: "{#.}", confirmed: true, onCover: true, meaning: "On repeats, # says which time to play (1st, 2nd...)." },
  { id: "ref", display: "blue circled number, \"#/riff\"", confirmed: true, onCover: true,
    meaning: "A short repeatable idea (riff/pattern). Dark blue by default; light blue marks a second repeated riff, so the two are easy to tell apart (owner, 2026-11-08)." },
  { id: "halfTime", display: "½T red", confirmed: true, onCover: true,
    meaning: "Half time: with a backbeat on 2 and 4, the backbeats move twice as far apart (beat 3 of each bar)." },
  { id: "only", display: "circled plus, red", confirmed: true, onCover: true, meaning: "Only, e.g. (⊕Gtr) = guitar only." },
  { id: "except", display: "circled times, red", confirmed: true, onCover: true, meaning: "Exception, e.g. (⊗last two bars)." },
  { id: "stopAbrupt", display: "// red", confirmed: true, onCover: true,
    meaning: "Abrupt stop: before a beat, end before that beat; after a beat, end on that beat. Add [#,#] if more than one hit is required." },
  { id: "stopHold", display: "// green", confirmed: true, onCover: true, meaning: "Stop and hold; multiple beats shown means more than one hit." },
  { id: "repeat", display: ": : red", confirmed: true, onCover: true, meaning: "Repeat passage between the two colons." },
  { id: "dstrn", display: "dstrn red", confirmed: true, onCover: true, meaning: "Distortion." },
  { id: "vamp", display: "Vamp red", confirmed: true, onCover: true,
    meaning: "A passage of fixed length (usually short) played as many times as needed." },
  { id: "noBass", display: "gray chord", confirmed: true, onCover: true, meaning: "Do not play any bass guitar." },
  { id: "backup", display: "italic lyrics", confirmed: true, onCover: true, meaning: "Lyrics sung by backup vocalists." },

  // In the full Music Legend (2026-11-27), not on today's cover Legend.
  { id: "add", display: "(+Bnd) bold red plus", confirmed: true, meaning: "+inst: that instrument comes in." },
  { id: "remove", display: "(-Drm) bold red minus", confirmed: true, meaning: "-inst: that instrument is removed." },
  { id: "instrument", display: "red abbreviation, e.g. Gtr", confirmed: true, meaning: "An instrument; the list is in rules legend.instruments." },
  { id: "doubleTime", display: "2T red", confirmed: true,
    meaning: "Double time: with a backbeat on 2 and 4, the backbeats come twice as often (1&, 2&, 3&, 4&)." },
  { id: "aTempo", display: "(a tempo) red italic", confirmed: true, meaning: "Resume tempo." },
  { id: "accel", display: "(accel) red italic", confirmed: true, meaning: "Accelerando." },
  { id: "freely", display: "(freely) red italic", confirmed: true, meaning: "Play loosely." },
  { id: "ritard", display: "(ritard) red italic", confirmed: true, meaning: "Gradually become slower." },
  { id: "nthTime", display: "nth time red", confirmed: true, meaning: "On that nth passage." },
  { id: "times", display: "(2x) red count", confirmed: true, meaning: "#x: play # times." },
  { id: "meter", display: "#/# stacked red numbers", confirmed: true, meaning: "Change in time signature." },
  { id: "fermata", display: "red fermata", confirmed: true, meaning: "Fermata: hold or pause." },
  { id: "arrowUp", display: "up arrow", confirmed: true, meaning: "An octave higher." },
  { id: "arrowDown", display: "down arrow", confirmed: true, meaning: "An octave lower." },
  { id: "cresc", display: "(cresc) red italic", confirmed: true, meaning: "Crescendo." },
  { id: "nc", display: "(NC)", confirmed: true, meaning: "No chords." },
  { id: "oct", display: "(oct) red italic", confirmed: true, meaning: "Octave." },
  { id: "rasg", display: "(rasg) red italic", confirmed: true, meaning: "Rasgueado, guitar strumming associated with Flamenco." },
  { id: "simile", display: "(simile) red italic", confirmed: true,
    meaning: "Perform the indicated passage in a similar manner as the previous passage." },

  // From the Lyric Format guide (2020) and the owner; not in the printed Legend.
  { id: "bar", display: "|", confirmed: true, meaning: "Bar line: one for every bar/measure (Lyric Format guide)." },
  { id: "sameBar", display: "| - (dash after a bar line)", confirmed: true,
    meaning: "Same chord as the bar before; not used at the start of a new section (Lyric Format guide)." },
  { id: "bassChange", display: "/E (slash and bass note, no chord)", confirmed: true, meaning: "Same chord, new bass note (owner, 2026-11-09)." },
  { id: "instrumentBeat", display: "(+Drm)[4]", confirmed: true,
    meaning: "The instrument comes in (or drops out) on that beat, e.g. drums come in on beat 4 (owner, 2026-11-09)." },
  { id: "freeText", display: "(Use chords for Verse) red text in parentheses", confirmed: true,
    meaning: "A note or free-text instruction to the band, in parentheses, red (owner, 2026-11-09; Lyric Format guide)." },

  // Display-only: used in charts, meaning still open.
  { id: "adlib", display: "parentheses around lyrics", confirmed: false },
];

export function legendEntry(id: string): LegendEntry | undefined {
  return LEGEND.find((e) => e.id === id);
}
