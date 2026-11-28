# Chord Diagram generator: notes

Open items (bugs, questions, values to verify) are collected in [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md); the "Open questions" sections below are kept for context.

Status of CLAUDE.md §6 as of 2026-11-08. Run everything with `npm test`; build the preview with `npm run preview` and open `preview/index.html`.

## What was measured

All four samples agree with the §6.3 tokens after normalizing by R (one fret row). Values are in [src/diagram/tokens.ts](src/diagram/tokens.ts). Where files disagreed:

| Token | Measured | Used |
|---|---|---|
| Fret number baseline below row center | Eb 0.341 R, Bb 0.360 R, Ab 0.360 R | 0.36 R |
| Grid left edge in the box | Eb, Bb 0.8985 R; Ab 0.935 R | 0.8985 R |
| Finger number baseline below dot center | 0.227 to 0.231 R | 0.23 R |

New tokens not in §6.3:
- **Name block is 0.058 R right of grid center** in all four files (advance-box center). Kept as `name.offsetX`.
- **Superscript position**: Fm's `m` is 0.643 R above the root baseline before `baseline-shift`; Corel sized the viewBox for exactly that position. Used as an explicit y.

## Could not be reproduced exactly, or deliberately not copied

- **Hand-placed dots** are snapped to string/row centers (e.g. Fm string 1 is 0.07 R off; Ab's "1" dot 0.07 R). This is most of the remaining pixel difference.
- **Padded `x` text** (Eb): the original marks sit up to 0.42 R off their strings. We snap with an ordered best fit (strings 0, 4, 5) and flag it. Chrome collapses the padding in the original, so Eb.svg already shows all three marks bunched on the left there.
- **Fm.svg's `m`** is missing in Chrome too (pushed out of the viewBox by `baseline-shift`), not only in LibreOffice.
- **Box size**: every diagram uses one box (1.39" x 1.57" at 100%). That is the Eb/Bb box plus **0.2 R (0.05") of headroom** at the top, so tall superscripts such as `7` or `(b9)` are not clipped. Fm.svg (1.25" wide, taller) is not reproduced at its own size. Headroom confirmed by the owner, 2026-11-08.
- **Barre overrun**: Corel barres sometimes run 0.03 R past the last string (hidden under the end X). Ours end exactly on the string.
- **Fonts**: comparisons use bundled Arimo for both sides (Corel files ask for Arial). Glyphs are metric-identical but not pixel-identical to Arial.
- **Kerning** inside a quality string (e.g. `m7`) is not modeled; widths use Arial advances without kerning. Effect is a fraction of a point on centering.

## Visual check

resvg 2.6, 60 px per R, pixelmatch threshold 0.1, both images aligned on the grid frame. Tolerance: **at most 4% of inked pixels differ** (one missing dot adds about 5.5%).

| Sample | Differing pixels | Share of ink | Share of window |
|---|---|---|---|
| Fm | 819 | 3.24% | 0.70% |
| Eb | 491 | 2.62% | 0.42% |
| Bb | 121 | 0.47% | 0.10% |
| Ab | 694 | 2.58% | 0.59% |

Superscripts checked in resvg (test) and headless Chrome 
(preview screenshot). LibreOffice was not tested.

## Flat and sharp symbols (owner request, 2026-11-08)

- Printed as ♭/♯ everywhere: after the root, in the slash bass, and in extensions. In extensions only a `b`/`#` directly before a digit changes (`7(b9b13)` -> `7(♭9♭13)`), so words like `sus` or `add` are untouched.
- Arimo has no ♭ (and no ⊕/⊗), so the symbols are drawn as **vector outlines** taken from Noto Music (SIL OFL, in `assets/fonts/`). They look the same in every renderer and need no font. Regenerate with `npx tsx scripts/gen-accidentals.ts assets/fonts/NotoMusic_400Regular.ttf`.
- Size: the symbol's natural size at the font size of the run it sits in (scale 1.0), on that run's baseline. This is smaller than the old letter "b" (the flat's top is at 0.615 em, the letter's at 0.716 em) and saves space, by owner decision 2026-11-08. A scale of 1.164 would match the letter's height.
- Vertical position: flats sit on the baseline as designed (a slight descent of 0.055 em). **Sharps are lifted so their ink bottom sits on the baseline**, bottom-aligned with the root letter (owner, 2026-11-08). In a superscript the sharp sits on the superscript's baseline the same way, not on the root's.
- The data still stores `b`/`#`. `renderDiagram(v, { accidentals: "letter" })` prints letters like the Corel files; the visual test uses it to compare against the originals.

## Model changes from the §6.2 proposal

- Dropped `sounding: true` on fretted strings (always true, so redundant).
- `muted` requires `fret` (the samples only use gray X on a fret row; above-nut x is `mutedOpen`).
- Added `review: string[]` for importer flags.
- `open` strings: nothing is drawn (owner decision, 2026-11-08). The importer reads a string with no mark as open, without a flag.
- Slash bass (owner, 2026-11-08): `/` and bass letter at 20 pt, two steps down Word's size list from the 24 pt root; a bass flat/sharp at 16.7 pt (same 20:24 ratio as the root's flat). All on the root baseline. When a superscript comes right before the slash (`Bbm7/C`), the slash is pulled 0.2 R (3.7 pt) left so it tucks under the superscript; without it the slanted slash left a visible gap (owner report, 2026-11-08). After a closing parenthesis (`G7(b9)/F`) the shift is 0.1 R instead, because ")" dips below the superscript baseline and 0.2 R was too tight (owner, 2026-11-08); both cases leave about 0.16 R of clearance. `npx tsx scripts/zoom-names.ts out.html` renders enlarged slash chords for checking spacing. All measured sizes are whole points at 100%: root 24, root flat 20, quality 12, fret number 18, `x` marks 14.

## Assumptions flagged for review

- No fret number printed means the top row is fret 1 (owner rule, 2026-11-08), as in Fm. The importer applies this without a flag, and the validator rejects a voicing that starts above fret 1 without a fret number.
- White hairlines at row centers (Eb, Ab) and the white circle (Eb) are Corel "snap to middle" helpers (owner, 2026-11-08). They are ignored without a flag; the same shapes in Fm and Bb are invisible. Any other white shape is still flagged. The circle is assumed to be a snap helper like the lines.

## Housekeeping

- `samples/` is flat, not in the subfolders listed in CLAUDE.md §3. Missing: the 24K Magic cover image, the Legend image, `A Dios Le Pido.docx`. Extra: `All I Wanted - Paramore (2009).docx`.
- `diagram-generator.html` is generated (`npm run diagram-generator`): the real renderer bundled into one page with the four samples and a voicing editor. The earlier hand-written prototype had its own renderer, which drifted (letter "b" for flats, clipped superscript "m"); rebuild the page after renderer changes.
- `src/diagram/metrics.ts` is generated: `npx tsx scripts/gen-metrics.ts`. Fixtures are regenerated with `npx tsx scripts/import-samples.ts --write` (check the diff by hand).

# Song Chart renderer (phase 1): notes

Started 2026-11-08 (CLAUDE.md §2 item 3; the cover layout solver, item 2, is still to do). Code: `src/model/chart.ts` (data), `src/chart/` (layout and SVG), `src/legend/registry.ts` (symbols). Output: one SVG per US Letter page, deterministic, no browser.

## Decisions (owner, 2026-11-08)

- Flats and sharps print as symbols (♭ ♯), same rules as the diagrams.
- **Chord timing is shown through spacing.** Each chord group is pinned to a lyric character and placed one of three ways (`Anchor.place`):
  - `on` (default): the root sits right over the syllable.
  - `before`: played just before the syllable. The lyric opens a gap and the chord sits close to that syllable (2 pt) and well clear of the previous one (12 pt).
  - `after`: played just after the previous syllable. Same gap, mirrored.
  The 2 / 12 pt values are first guesses. (verify)
- Chords past the end of the lyric, and chord-only lines, go on Word's 0.5" tab grid (stops every 36 pt from the 0.1" margin), as today.
- **Riff references:** dark blue `#0000FF` by default; light blue `#00B0F0` marks a second repeated riff, so the reader knows which riff to look at. Set per reference with `riff: 2`. Only two colors are defined so far; a third riff reuses light blue until a color is chosen.
- **Section colors mean "repeated".** A label is colored (bold) only when a later "Repeat ..." line points back to that section, so the eye can find it. Other labels print black. Colors go by **priority from the top of the chart**, not by section type: the first repeated section is blue `#0000FF` (owner, 2026-11-14; was `#0070C0`), the second green `#00B050`, the third purple `#7030A0` (the font colors in "Awitin Mo At Isasayaw Ko"). A section repeated more than once keeps one color; the Repeat line prints each name in its section's color. The fourth is brown `#A52A2A` (RGB 165, 42, 42), the fifth burnt orange `#CC6600` (RGB 204, 102, 0; owner, 2026-11-15; picked from the largest free hue gap, away from red, gray, the riff light blue and the Legend green), the sixth medium violet red `#C71585` (RGB 199, 21, 133; next-largest hue gap). A seventh repeated section reuses violet red, with a warning. A Repeat names a section by type (the latest earlier one) or by exact label (`"label": "1st Ver"`); references that match nothing produce a warning.
- The slash is tucked under a superscript, as on the cover diagrams (`B♭m7/C`), to save space: 2.45 pt after a superscript, 1.0 pt after one ending in ")". Both leave about 2 pt of clearance, computed from the glyph outlines at chart sizes. The beat tag comes after the bass (`C7/E[2a]`), as in the files.
- Marks not defined in the Legend (`| -`, `(+Bnd)`/`(-Drm)`, `(NC)`, `(simile)`, `(ritard)`, ↓, stacked meter) are **display-only**: drawn as today, no meaning attached. They are listed in the registry with `confirmed: false`.
- A 4-line excerpt of one real chart is kept as a test fixture (`test/fixtures/charts/subg-chorus.json`). It is **local-only** (gitignored, the repo is public), like the sample chart PDFs; the chart visual test and the preview's comparison section skip when it is missing.
- **Lyric entering after the downbeat** (owner, 2026-11-09): a line can say the lyric comes in on a later beat than the bar's first chord (`lyricEntry: "2"`, beat-tag syntax, subdivisions allowed). The chord stays at the left edge on beat 1 and the lyric starts 25.2 pt (0.35") further right per beat, so the gap is a feature, not loose spacing. Measured from the PDFs: beat 2 about 26 pt, beat 3 50.4 pt, beat 4 79 pt, beat 1& 11.6-16 pt (Since U Been Gone); 21.6 / 43.2 pt in American Boy and So Easy, which use tab stops. (verify)
- **Rhythm spacing** (owner, 2026-11-09). Chords and lyrics are spaced in proportion to time so the reader sees the rhythm; chords still sit over their syllables. Rules in [src/chart/timing.ts](src/chart/timing.ts) and [src/chart/line.ts](src/chart/line.ts):
  - Times come from the chord line: each bar line starts a bar (meter top number of beats, default 4/4, `meta.meter`, inline meter marks carry forward). Untagged, the bar's first chord (or "-") is on beat 1 and one other chord on the middle beat (beat 3 in 4/4; odd meters have none). Any other chord must carry a beat tag, else it is untimed and the line warns. Content before the first bar line is untimed.
  - Lyrics: optional, sparse `rhythm` marks (character + bar + beat) where natural spacing would mislead; `lyricEntry` is the shorthand for the first syllable.
  - **What sits on the beat** (owner, 2026-11-09): the *middle* of a syllable, and the *weighted middle* of a chord. A syllable runs from its character to the end of the word or the next anchored/marked character. A chord's core (root letter, flat/sharp, minor "m") weighs 1 per symbol, so C# centers between C and #; the extension (everything else in the quality) counts as one unit of weight `chord.extensionWeight` (0.25, owner 2026-11-15; was 0.5) at its own middle, so C#m7(#11) centers a little right of C#m. A slash bass is one more unit, lighter than an extension but not nothing (owner): `chord.bassWeight` 0.125 (owner 2026-11-15; was 0.25). A chord "on" a syllable has its weighted middle over the syllable's middle.
  - Beat 1 sits just right of the opening bar line; each beat is `beatWidth` (25.2 pt) further, measured from the first timed point. Text that doesn't fit its time pushes things right, and everything after keeps at least its proportional distance, so bar lengths still read correctly. A gap that splits a word always gets its hyphen ("start - ed").
  - Under a notation snippet with a `timeline` (beat-1 x and width of each bar in the image, measured once), the next line uses the image's axis, absolutely, so syllables line up under the notes.
  - Fit order: full spacing; less rhythm spacing (down to text-only); compression to Arial Narrow width (82%); then wrapping onto more rows at bar lines with the bars spread evenly (an odd extra bar goes to the earlier row) and one shared beat width so the rows' bars line up. Font sizes never shrink. A chart longer than 2 pages warns.
  - Since U Been Gone verse lines 1-2: line 1's rhythm is the owner's (2, 2&, 3, 4& | 1, 1&, 2, 3). Line 2's is the owner's too (2, 2&, 3, 3&, 4, 4& | 1, 2, 2&); read from the original by syllable middles it had landed on clean eighths, which supports the middle-of-syllable rule.

## Future: web/tablet view

On paper the reader's eye goes back to a repeated section, which keeps charts to two pages. A web/tablet view could instead copy the referenced section in place. The model already supports this: `resolveRepeats()` in `src/model/chart.ts` finds the exact section each Repeat line means.

## Measured (from the sample PDFs)

All values are in [src/chart/tokens.ts](src/chart/tokens.ts). Highlights:
- Header in **Calibri** (Carlito used): date 10, title bold 18 uppercase + artist 14, key 12 right-aligned. The title block is centered on **x = 295.3 pt in all five PDFs** (a center tab, not the page center).
- Chord root Arial 16; quality and beat tags 10.6 pt raised 5.5 pt; root flat 12 pt; slash bass 14 pt, its accidental 11 pt. Beat tags: black brackets, red `#FF0000` digits.
- Lyrics Arial 16 `#808080`; backup italic; asides 12 pt.
- Rows every 18.4 pt; first baseline 16.6 pt below a section rule; rule 10.3 pt below the last baseline. Rules 0.5 pt `#A6A6A6`, 5.8–606.4 pt.
- Labels Arial 9 at 0.1"; repeated sections bold in their priority color; ordinals 6 pt raised 3 pt. Music starts at 0.6".
- Arial Narrow ≈ 0.82 × Arial width (measured 0.81–0.82), so "narrow" is Arimo compressed horizontally; there is no separate narrow font. Lines too wide for the page are compressed this way, with a warning below 0.82.

## Visual check against the original

`test/chart-visual.test.ts` compares the excerpt with page 1 of the Since U Been Gone PDF:
- header positions: title within 0.4 pt, key within 0.14 pt
- all 8 row baselines and the closing rule within 0.3 pt of the original's spacing
- header strip pixels: 8.35% of ink differs (Carlito vs Calibri glyph shapes); tolerance 10%

Side-by-side images: `test/output/chart-chorus-*.png`, and in `preview/index.html`.

## Differences from today's Song Charts

- Inconsistencies in the files were unified: label size 9 pt (Awitin uses 11), rules gray `#A6A6A6` (Awitin's are black), superscript raise 5.5 pt (some Arial Narrow runs use 3.9).
- The slash in `C7/E` is tucked under the superscript (matching the covers), so slash chords are a little narrower than in the files.
- Fonts: Carlito for Calibri, Arimo for Arial. ⊕ ⊗ come from Noto Sans Math, ❶–❿ from Carlito, ♭ ♯ from Noto Music, all drawn as outlines.

## Open questions

1. A color for a third repeated riff, if one is ever needed (light blue is reused for now).
2. Gray "no bass" chord color: not isolated in the PDFs; using the lyric gray `#808080`.
3. Meanings of the display-only marks (CLAUDE.md §10.4).
4. Bottom limit for page breaks set to 779 pt (sections that don't fit move to the next page; a section is split only if taller than a page). (verify)
5. The `before`/`after` spacing (2 pt near, 12 pt far) is a first guess; check it on a real chart.

# Formatting rules file and PDF Song Chart importer

## Rules file (owner, 2026-11-09)

All formatting rules live in [rules/chart-rules.json](rules/chart-rules.json), read by both the renderer and the importer, so changing a rule needs no code change in either tool. Keys starting with `_` are notes. Sections:
- `legend`: Legend mark colors. `render`: everything the renderer draws with (was `src/chart/tokens.ts`, now a typed view of this). `timing`: default meter.
- `sections`: label -> section type patterns (also used for "Repeat ..." lines). `symbols`: the chord-line vocabulary (instruments, directions, stops by color, riff glyphs, minor pattern...).
- `import`: how the legacy Word PDFs encode things (lyric grays, label column, superscript raise, the legacy beat width...). These describe the old files, so they stay put when the drawing rules change.

Moving the values into JSON changed no output: the demo, the chorus fixture and the local Since U Been Gone chart render byte-for-byte the same.

## PDF Song Chart importer

`npm run import-chart -- "<chart.pdf>" [outDir]` writes the chart JSON, its notation images, a PDF and page PNGs of our rendering, `review.txt` and a side-by-side `compare-p<N>.png` (original left, our render right) to `local/imports/<name>/` (gitignored). Re-running replaces that folder's outputs (owner, 2026-11-09). Code: [src/importers/pdf-chart/](src/importers/pdf-chart/).

**PDF export (interim):** pages are rasterized at 300 dpi with resvg and wrapped in a US Letter PDF by mupdf ([scripts/lib/output.ts](scripts/lib/output.ts)), since this mupdf build can't read SVG. Sharp in print; text is not selectable. CLAUDE.md §7 still leaves the final PDF stack open (headless Chromium, vector text).

How it reads a page: characters (with font, size, color, baseline), images and section rules come from the PDF; rules split sections; the label column gives the label (type via `sections`); text is grouped into rows by baseline (superscripts join the row below; spaces only separate words); a row is lyric (mostly gray, no superscripts or bar lines), chord, or "Repeat ..." note. A chord row is tokenized with the `symbols` vocabulary; a chord row and the lyric row under it form one line. Each chord group is pinned to the syllable under its weighted middle (same weights as the renderer); a chord in the gap between syllables gets `before`/`after` and a flag. Tiny images inside parentheses are the circled plus/times (told apart by their pixels). Wide images are notation snippets: split at blank bands where a lyric line sits inside them, bars measured from the staff (bar lines and note columns), text over their top band becomes the overlay.

Guesses, all flagged in `review.txt`:
- `lyricEntry`: distance from the opening bar line to the lyric start / `import.legacyBeatWidth` (25.2), rounded to eighths. Matches every entry the owner confirmed on Since U Been Gone.
- Rhythm marks for a lyric line under a notation image: each syllable's middle against the image's bars, rounded to eighths. On SUBG verse line 2 this got 8 of 9 syllables of the owner's rhythm; line 1 differs on 4 syllables because the original's hand spacing does.
- Snippet timelines: measured automatically (matched a hand measurement within 0.2 pt).

Checked on all five sample PDFs: every section, chord, beat tag, stop, ending, aside, riff number and instrument mark of Since U Been Gone is read (its chorus matches the hand-made fixture exactly; local test). Remaining flags on the other charts are things the model can't hold yet or free text: see open questions below.

## Decisions (owner, 2026-11-09)

- **Pagination:** keep each section whole on one page (it moves to the next page if it doesn't fit; it splits only if taller than a page). Row height has a **max of 20 pt and a min of 17 pt** (owner; the originals measure 18.4). Every chart uses the max when it has room. If the chart would run past 2 pages, vertical spacing is squished just enough to stay on 2: row height and section padding shrink toward `render.squish`. Font sizes and notation images never shrink. If even the tightest spacing can't reach 2 pages, the max spacing is kept and the chart warns. With the 20 pt max: Awitin and So Easy fit at 20 pt, A Dios Le Pido needs a hair less, Since U Been Gone 18.5 pt; American Boy needs 3 pages even at 17, so it stays at 20 and warns. Both limits are (verify).
- **Bass change without a chord** (`/E[4&]`): same chord, new bass. New chord-line item `{ t: "bass", bass, beats? }`, drawn like a slash bass and timed like a chord change.
- **Beat tag on an instrument mark** (`(+Drm)[4]`): the instrument comes in (or drops out) on that beat. `instrument.beats`; drawn after the mark; gives the mark a time without using up the bar's beat-1/middle defaults.
- **Free-text instructions** (`(Use chords for Verse, Refrain, then Chorus ⊕last two bars)`): new item `{ t: "text", text, paren? }`, red text in black parentheses; a ⊕ or ⊗ inside is drawn as the Legend symbol. The importer reads any parenthesized or red text it doesn't recognize as free text and flags it for a check.

## Notes (importer)

- Notation images placed off the content edge in the originals (x 21-57 pt) are drawn at the edge; their timelines and overlays are measured from the image itself, so lyrics still line up.
- Still flagged by design: a label letter right of the label column (Awitin "End Ch" + "o" at x 44, past the content edge), and text over the middle of a notation image (dropped; it is part of the drawing).

# Native notation (owner, 2026-11-09)

Notation is data: a `notation` block in the chart points to a **MusicXML** file next to the chart JSON and says which staves to show (`tab`, `standard`, `both`) and which bars. MIDI is an input and an export; MusicXML is what's stored, because it keeps strings and frets, ties and beaming, and every notation tool reads it.

## Phase 1: drawing (done)

- [src/notation/render.ts](src/notation/render.ts): alphaTab 1.8.4 (MPL-2.0) lays the MusicXML out as SVG in Node, synchronously, in one row justified to the content width. Titles, tuning, track names, alphaTab's chord names and bar numbers are hidden (the chart supplies those). alphaTab's "rendered by alphaTab" footer is left out of the page; alphaTab is credited in the README.
- Music symbols come out of alphaTab as Bravura font characters; they are converted to **outlines** with opentype.js (MIT), so pages look the same in any viewer, in resvg and in the PDF, like our other symbols. Bravura (OFL) is bundled in `assets/fonts/`.
- Beat positions come from alphaTab's bounds lookup. [src/notation/axis.ts](src/notation/axis.ts) turns them into a time axis: chord names (`above`, each at a bar and beat) put their weighted middle on the beat, and a lyric line directly under the notation is spaced on the same beats (rhythm marks).
- Rules: `notation` in the rules file. Scale 0.57 puts tab lines about 7.4 pt apart, like today's Cubase snippets (verify on paper).
- If a notation can't be drawn: its `fallback` image (e.g. the original PNG snippet), else a dashed placeholder, with a warning.
- Demo: `test/fixtures/charts/notation-demo.json` with a made-up riff (`test/fixtures/notation/riff.musicxml`); shown in `npm run preview`.

## Next phases (plan)

2. **MIDI in**: @tonejs/midi; timing snapped to the rules' grid (16ths, triplets); meter/tempo; fret assignment for tab (playable positions in the tuning, least hand movement); MusicXML writer; flags for anything uncertain. MIDI out via alphaTab.
3. **Picture in**: tab pictures by our own reader (staff/bar/column detection already in the PDF importer, fret digits by template matching, rhythm from stems/beams/flags/rests); standard notation via the Audiveris CLI (Java). Audiveris skips tab staves, so the tab reader is ours.
4. **Importer**: snippet images become notation blocks (PNG kept as fallback), baked chord names become `above`; prefer Cubase MusicXML exports when supplied.

Open: what Cubase's MusicXML export contains (does tab string/fret survive?). Waiting on one export from the owner.

# Sung syllables (owner, 2026-11-09)

"Walking is a two-syllable word": a beat sits on the middle of its **sung syllable**, so a mark or chord on "Walking" centers "Walk", not the whole word. [src/text/syllables.ts](src/text/syllables.ts):
- Hyphenation patterns for the chart's language (`hyphen` package, ISC; en, es, pt, fr, it, de mapped in `lyrics.patterns`).
- Patterns avoid short edge splits (to-night, a-way, ev-er), which singing needs, so pieces with several vowel groups are split by a sung-syllable rule: before one consonant, between two, digraphs kept together per language (`lyrics.digraphs`: English sing|er and fa|ther; default/Tagalog pa|nga|rap), silent final e kept in the syllable before (breathe, you've), "y" before a vowel is a consonant (sa|yaw, be|yond). Languages without patterns (Tagalog) use the rule alone.
- `lyrics.exceptions` overrides any word ("fi-re" or "fire").
- **Per chart** (owner, 2026-11-10): `meta.syllables`, the `Syllables: de-di-cat-ed, fire` header line in the chart text, overrides both for that song (a singer may split a word differently in one song). Matching ignores case. The editor's click menu has a Syllables box for the clicked word; `setSyllables` (`src/text-format/edit.ts`) adds or replaces the word's entry, drops it when it matches the automatic split, and removes the line when it's empty. The layout, hover and clicks use the chart's list; the PDF importer doesn't (an imported chart has none yet).
- Charts carry `meta.language` (default `lyrics.defaultLanguage`, "en"); the importer takes `--language`.
- Effect: a chord "on" a long word now centers over that word's first syllable (riv|er, mov|ing), across all charts. Checked: Walk lands on the second note (beat 1&) in the notation demo.

# Cover pages (CLAUDE.md §2 item 2; owner, 2026-11-09)

## How it was measured

The four Word cover templates in `samples/` were exported to PDF with Word (read-only, outside the repo) and their text, shapes and images read with mupdf. Every value is in the `cover` section of the rules file. The filled covers (24K Magic, Mad World), the Legend image and the 4, 5 and 7 column templates are still to come from the owner; values not backed by a template are marked (verify) there.

- Page: light blue background `#BDD6EE`; logo 177.5 x 86.5 pt, centered, with Word's soft shadow; two dark blue rules (`#203580`, 1.4 pt); title in Courier New 36 (upper case); "Artist, Year " in Courier New 24 and "(Key of X, Original)" in 20.
- Panels: dark blue header bar (`#203580`, light blue `#5B9BD5` outline) with "CHORDS:" / "LEGEND:" in Courier New Bold 18, white; body outlined in light blue, 0.5 pt, no fill.
- Chords panel: tuning label Calibri Bold Italic 13, red; notes under diagrams Calibri Italic 11, red, centered; "Alternate (for Acoustic):" Calibri Italic 13 after a double rule; "Continued at back of page" Calibri Bold Italic 13, red.
- Legend: footnotes Arial Bold 10, justified, hanging indent; entries Arial 9 beside their symbols. Wording copied from the template into the rules file.
- Footer: "Musiciansclub.com" (Calibri Italic 11, link blue, underlined) and the date (Calibri 11).

## Decisions

- **Diagram count -> columns** (owner): the fewest columns that fit, default 5, minimum 4, even use of the white space. Implemented as: 5 if it fits, else 6, 7, 8; 4 instead of 5 when the last row is fuller and the diagrams stay at 4 columns' full size. Each count takes the largest scale (5% steps) that fits both the width (5 pt minimum gap) and the rows. This reproduces the templates (6x7 = 42 at 60%, 8x7 = 56 at 65%, page 2 4x5 = 20) and gives 90% at 4 columns, 70% at 5, 75% (or 65% when needed) at 7.
- 4 to 6 columns sit beside the Legend (6-column template); 7 and 8 use the full width (8-column template) and the Legend gets page 2 (Legend-only template). Past 56, page 2 is "CHORDS (con't.)" beside the Legend. Past 56 + 20: a warning (open question §10.3).
- Columns are spread evenly over the panel width; rows are spaced evenly, never wider apart than the columns. The last row is left-aligned, like images pasted inline in Word (verify).
- Page 1 keeps the two templates' own header positions (the 8-column one sits 4.6 pt higher and starts its panel 20.8 pt higher, which it needs for 7 rows at 65%). Page 2 keeps its 0.5 in side margins. One header bar height (28 pt) is used everywhere; the templates vary from 24 to 34 pt.
- "Original" prints unless `meta.originalKey` differs from `meta.key` (§10.8 still open).
- The single divider line after the first diagram row in the templates is not drawn (its meaning is open question §10.2).
- Fonts: Courier New -> TeX Gyre Cursor (same widths; thin strokes like Courier New, unlike Cousine, which was tried first and looked too heavy); Calibri Italic and Bold Italic -> Carlito.
- The "60% scale (6x7=42 chords)" lines in the templates are notes to the author and are not printed.

## Voicing library

- `src/voicings/library.json`, written once by `scripts/gen-voicings.ts`: the four Corel diagrams (defaults for Fm, Eb, Bb, Ab), open chords, and E-shape / A-shape barre chords for every root in the qualities the five sample charts use (Maj7, m7, 5, sus, 7sus2, dim, dim7, m7b5 and others). Aliases map other spellings (maj7, sus4, (m)5).
- Like the Corel diagrams, a shape starts one fret above its lowest fret when it has room, with the fret number beside the lowest fret. Only one-digit fret numbers fit beside the grid, so positions from fret 10 up are left out of the library.
- Every starter shape carries a review flag; covers list the unapproved shapes they use. Missing so far: G and G#/Ab sus2 and 7sus2; G#/Ab 6; G#/Ab, A and A#/Bb 9. Charts with those get an empty diagram and a warning.

## Open questions (cover)

- Courier/Calibri look-alikes, logo shadow, header bar height, last-row alignment, Legend rule color: check against the filled covers when they arrive.
- Do "(m)5" and "5(m)" mean a power chord? (aliased to "5" for now.)
- Does a bass change ("/E" with no chord) need its own diagram? Each one gets one now ("C/E").

# Song Chart text format

Started 2026-11-09 (CLAUDE.md §2 item 4). What authors type in the editor; parsed by `src/text-format/parse.ts`, written by `src/text-format/write.ts` (so imported charts open as text). Owner decision (2026-11-09): **chords over lyrics**, as on the printed chart. Every symbol below is a proposal until the owner signs off. (verify)

## Lines

- **Header** (before the first section): `Title:`, `Artist:`, `Year:`, `Key:`, `Original key:`, `BPM:`, `Meter:` (`4/4`), `Tuning:`, `Language:`, `Date:`.
- **Section**: `# label`. The type comes from the label via `rules.sections.types`; `# label =bridge` sets it. `#` alone is an unlabeled section.
- **Chord line** over a **lyric line**, optionally followed by a **rhythm line**. A chord-only line is a chord line with no lyric under it.
- **Repeat line**: a line starting with `Repeat` (or `> ` for any other full-width note). `{Chorus}` links to a section: the latest earlier section labelled "Chorus", else by type. `{1st Verse|1st Ver}` prints "1st Verse" and links the section labelled "1st Ver"; `=type` overrides the type. A Repeat line right after a blank line starts its own unlabeled section, like the importer's output.
- **Fenced JSON** (` ```json `): a block the text can't express yet (notation images, notation blocks with chord names), or `{"cover": ...}` / `{"meta": ...}`. The writer falls back to this for any block that would not read back identically, so text <-> JSON never loses anything.

## Placing chords

- A group is a run of characters with no spaces (outside `()`, `[]`, `""`); it becomes one anchor. The column of its **first chord's root letter** is matched to the lyric character under it; bar lines and other marks before the chord hang to the left, as printed. A group without a chord is placed by its first character.
- Lyric padding: `~` and extra spaces after a space are not printed; a chord over padding belongs to the next character. In a run of spaces the first is the real one. This lets authors make room for long chord names and for several groups on one syllable.
- Groups past the end of the lyric keep their order (the renderer puts them on the tab grid or at their time).
- `<G` = just before the syllable (`place: "before"`), `>G` = just after the previous one, `>>(simile)` = right margin.
- `@2 ` at the start of a lyric line: the lyric comes in on beat 2 (`lyricEntry`); a bare `@ ` (owner, 2026-11-20): it comes in after the chord in the space before it, beat not given (`lyricEntry: ""`). A rhythm line holds beat tags (`2`, `3&`, `2:1` = bar 2 beat 1) under the syllables they time (`rhythm` marks).
- Lyric styles: `_backup_` (italic), `^aside^`, `^^upright aside^^`. Inline marks in a lyric: `{2.`, `}`, or one mark in braces such as `{(2x)}`. Escape `\ { } _ ^ ~` with a backslash.
- A line that looks like a chord line but is a lyric ("A girl"): start it with `. `. A chord line with only free text: start it with `! `.

## Marks

`|` bar, `|-` same chord another bar, chord names as in `parseChordName` (`Bbm7/C`, `G7(b9)/F`, `E(m)5`, `♭`/`♯` accepted), `F_b5` for a quality starting with b/# (F with ♭5, not F♭ 5), `*G` gray chord (no bass), `(G)` chord in parentheses, `[2&]` beat tag after a chord or mark, `/E` new bass only, `(+Drm)` `(-Gtr)` `(⊕Gtr)` `(⊗Snr)` instruments, `//` abrupt stop and `!!` stop and hold (beats after, or before as `[4]//`), `@1` riff reference (`@1'` second riff colour; ① also accepted), `3/4` meter, `↓`, `{2.` and `}` repeat endings, `(2x)`, `Vamp`, `dstrn`, `1/2T`, `(NC)`, `(simile)`, `(ritard)`, `"text"` unparenthesized text, any other `(words)` free text. `;` separates two marks that would otherwise run together (e.g. a chord and a `/E` bass change).

## Checks

- `test/text-format.test.ts`: syntax cases with made-up lyrics; the demo and notation-demo charts round-trip exactly (canonical form, `src/text-format/canonical.ts`) and the parsed demo renders the same SVG pages; the local imported charts round-trip too (skipped without them). On "Since U Been Gone", only the 6 notation-image blocks stay as JSON.
- Canonical form drops what the renderer can't see: merged lyric pieces, collapsed double spaces, `place: "on"`, `bar: 1`, `riff: 1`, and exact positions of groups past the lyric's end.

## Editor (phase 1)

- `song-editor.html`, built by `npm run editor` (`scripts/build-editor.ts`, entry `scripts/lib/editor-entry.ts`): one self-contained page, no server. Fonts (Arimo, Carlito, TeX Gyre Cursor) are embedded because Chrome blocks fonts from `file://`; about 7 MB, so it is gitignored.
- The renderer runs unchanged in the browser: the bundle swaps `node:fs` (cover logo, Bravura) and `node:module` (hyphenation patterns) for stand-ins in `scripts/lib/browser/`. German patterns (730 KB) are left out of the page; German lyrics fall back to the built-in syllable rule there.
- The preview redraws 250 ms after typing stops (about 30-40 ms for the demo); if drawing fails, the last good pages stay up.
- PDF: the browser's Print to PDF (`@page` Letter, no margins), cover first. Text stays text (selectable), unlike the 300 dpi images of `scripts/render-chart.ts`.

## Click a syllable; chords follow their syllables (owner, 2026-11-10)

- **Clicking:** the editor renders with `annotate: true`, which wraps each lyric text piece in `<g data-lyric="section:block:from">` (off for print and export, so those pages are unchanged). A click finds the character under the pointer, then its sung syllable (`syllableAt` in `src/text/syllables.ts`). The menu edits the chart through `setChordAt` (`src/text-format/edit.ts`): "On" and "Before" pin the chord to the syllable's first character, "After" pins it to the next syllable's first character with `place: "after"`. Only that line's chord, lyric and rhythm lines are rewritten (with the writer), and the result is read back and checked before the text changes. The box edits the whole group as typed (bar line, beat tag), and Remove removes the whole group.
- **Following:** `relink` (`src/text-format/link.ts`) compares the text before and after each keystroke. For a lyric line it shifts every chord and rhythm mark with its character (a chord on deleted text goes to where the deletion was); for a chord line, the group being typed binds where it is and the others keep their characters. The caret decides where an edit happened when the text alone is ambiguous ("We " typed before "Walking"). It first re-spaces only the chord and rhythm lines; if chords would collide it lets the writer lay the line out again, padding the lyric. A half-typed chord waits until it reads; pastes and Enter are left alone. Each re-spacing is its own undo step.
- **Chord beat and rhythm mark agree** (owner, 2026-11-15): when a chord is put **on** a syllable that has a rhythm mark, `setChordAt` makes the two say the same beat. A beat tag typed on the chord wins and rewrites the mark (its first beat for a list; `bar:beat` when the chord is in a later bar of the line). With no tag, the chord takes the mark's beat as its tag when its default (beat 1 or the middle beat, in the meter in force) would put it elsewhere; if the mark's beat is outside the chord's bar, or before the chord ahead of it, the edit is refused with a message. "Before" and "after" chords sit off the syllable's beat on purpose and are left alone.
- Limits: only lyric syllables are clickable (chord-only lines and notation are typed); applying from the menu re-spaces that line in the standard way, so hand padding on it may change.
- Checked in headless Chrome: click opens the menu on the right syllable with its chord, Apply rewrites one line, Ctrl+Z restores, typing a word before chorded syllables and lengthening a chord name keep every chord on its syllable.

## Insert a section or a Repeat line at a divider (owner, 2026-11-14)

- With `annotate: true`, the renderer puts a transparent `<rect data-insert="N">` along each divider rule (height `render.editor.insertBand` in the rules), drawn under everything else on the page so lyrics and line starts keep their clicks. `N` is the index the inserted section gets: 0 for the rule under the title, `i + 1` for the rule after section `i` (only after its last part when it splits across pages). Hidden in print.
- **New section** asks for the label only, plus an optional type (owner choice). `insertSection` (`src/text-format/edit.ts`) writes `# Label` (`=type` only when the label doesn't give it). If the next section is a heading-less Repeat section, it would join the new empty section, so that section gets a `#` heading of its own.
- **Repeat section**: `insertRepeat` writes `Repeat {A}`, `Repeat {A} and {B}`, or `Repeat {A}, {B} and {C}` plus optional text, as a section of its own. When the type alone would point to a later section of the same type, it writes `{1st Ver|1st Ver}` to name the exact one. The list (`repeatChoices`) shows earlier labeled sections, the latest of each label.
- Both read the result back and check that every other section is unchanged and that the Repeat points where it was asked to; otherwise they refuse with an error. The parser now reports `sectionLines` (where each section starts) for this.
- A section with no lines yet is drawn as one blank row with its label. Before this change it drew nothing; imported and demo charts never have empty sections, so their output is unchanged.
- Checked in headless Chrome: hover shows the +, the band is under the pointer, New section and Repeat both edit the text and redraw (the repeated label turns green), Ctrl+Z undoes each, lyric clicks still open the chord menu, print hides the bands.
- **Edit, move, delete** (owner, 2026-11-14): with `annotate`, each section label is in `<g data-section="N">` (drawn after the section's lines, so it sits above the line-start band) and each note line in `<g data-note="section:block">`. Clicking one opens the same menu in an edit mode. A label: rename, change type, move one place, delete with all its lines (`editSection`, `moveSection`, `deleteSection`). Renaming rewrites the Repeat names that point to the section; deleting one that a Repeat points to asks first. A Repeat line: change its sections and extra text (`setRepeat`), move or delete it (`deleteNote`); `repeatInfo` reads a plain Repeat line ("Repeat " + names joined by ", " / " and " + text), and other note lines can only be moved (when they are a section by themselves) or deleted. The edits cut the text into one chunk per section (`sectionChunks`), change the chunks, and check the result reads back as the expected sections (`writeChunks`); the parser reports `noteLines` for this. Moving a Repeat above the section it points to is allowed; Problems then shows it points nowhere.

## Open questions (editor)

- Watermark for PDF export (text, placement, who sees which version): not specified, so not added.
- Symbol choices above (`<`/`>`, `!!`, `@1'`, `*`, `_`, `^`): proposals to confirm.
- Notation blocks are kept as JSON in the text for now; a short directive syntax (`!notation riff.musicxml bars=1-2 ...`) could come next.
- **Chord before the lyric** (owner, 2026-11-13): clicking the blank space left of a line's lyric (the label column, or the gap of a late entry) opens a "Start of line" menu: the chord in the space and, optionally, the beat the lyric comes in on (`lyricEntry`, `@2`). Revised 2026-11-20 (owner): a chord in the space always means the lyric is late, with or without a beat (`@ ` when none is given); it is pinned to character 0 ahead of the first syllable’s own chord and never replaces it. Without an entry the lyric is on the bar and the space has no chord. With an annotate render, each line's first row carries a transparent `<rect data-line-start="section:block">` for this; `setLineStart`/`lineStartAt` in `src/text-format/edit.ts`. Chord and label text on the page ignore the pointer in the editor, so they don't block the click.
- **Chord on the first syllable after a late entry** (owner, 2026-11-20): with a lyric entry (`@2` or a bare `@`), the first group at character 0 is the chord in the space, at the edge; a later group at character 0 belongs to the first syllable (written `|G   D` over `@ ...`). Neither needs a beat: untagged, the syllable’s chord is the bar’s second chord (beat 3). With an entry beat given, an untagged chord put on the first syllable takes that beat, and a typed tag moves the entry. Layout: with a bare `@` the lyric starts after the space chord, or where the syllable’s chord puts it; with a beat, only character-0 groups before the entry stay at the edge. Before the first bar line (no bar lines on the line) a chord put on a syllable with a rhythm mark in bar 1 still takes the mark’s beat as its tag (beat 1: no tag), and a typed tag rewrites the mark, so the beat shows on the chord.

# Before / on / after: the chord touches its syllable (owner, 2026-11-10)

- **On**: the chord's weighted middle on the middle of the syllable (unchanged).
- **Before**: its weighted middle on the syllable's **start**, so the chord touches the syllable and is read first. Inside a word the word splits with a hyphen and the whole chord keeps `placePad` (2 pt) from the previous syllable; between words the chord's core letter may reach `beforeWordOverlap` (4 pt) back over the previous word, as in the originals. At the start of a line the lyric starts later to make room.
- **After**: mirrored: its weighted middle on the **end** of the syllable's last letter, hanging off its right side. The next syllable moves right to clear the chord: the whole chord inside a word (with a hyphen), only its core letters between words (an extension like "Maj7" may hang over the next word).
- A timed chord still sits on its beat; for "before" the syllable moves to it.
- Measured in the originals (16 pt): SUBG `|G` before "You": weighted middle 1.2 pt before the start; `E(m)5[4&]` before "gone": E overlaps "been" by 4 pt; So Easy `Adim7[2a]` before "gree": 7.6 pt into it (the A is centered on the start), "a" 6 pt clear with the hyphen between; `|EbMaj7` after "dreams": 2.1 pt before its end. Rules: `render.spacing.beforeOffset`, `afterOffset`, `placePad`, `beforeWordOverlap`.
- **Importer**: a chord is "before" a syllable when its core letters (root, flat/sharp, minor m) straddle the syllable's start by at least `import.straddleMin` (1.5 pt) and its weighted middle is nearer the start than the middle; "after" likewise for the end; otherwise "on". A core covering a short word from edge to edge stays "on". Each before/after read is flagged in review.txt. A word the author hyphenated in the PDF ("a - gree") keeps only the author's split; the automatic split ("ag|ree") is not added on top.

# House style documents (owner, 2026-11-27)

The owner added the club's style documents and new themed samples to `samples/`. All were readable as they are.

## What each document says

- **Lyric Format.pdf** (revision 6/2/2020). Word defaults: 0.25" margins, 0.2" default tabs, single spacing, 6 pt after, 1" hanging indent, top and bottom borders; Arial 16 pt (alternates Arial Narrow, Georgia Pro), black chords, gray lyrics; a "Musicians Club" watermark; "Page X of Y" footer; section colors blue, green, purple, brown. An annotated page gives sizes per element. Notes: hyphenate when a chord depends on a syllable; equal bar spacing when possible; `| -` for a repeated chord except at a section start; a downbeat chord that lands on the previous section's lyric may print in parentheses, gray; "use chords of" references print the section name bold, no color; `//` green holds a strum; fit to 2 pages by cutting paragraph spacing, then font size down to 16 pt, then line spacing; keep sections on one page; the title may move off center. File and properties naming, and two PDFs per chart (with and without the watermark).
- **Lyric Sheet Checklist.pdf** (started 5/26/2020). Checks: matching title, file name and properties; watermark; page numbers; borders on all sections; fonts (lyrics and superscripts 20 pt, notes and backup-only vocals 16 pt, sections 14 pt; chords 20 pt, bass 18 pt, flats and sharps 16 pt); verify chords by playing; syllable splits; proportional bar spacing; gray lyrics; italic backup vocals.
- **Music Legend.pdf**: the full Legend: 37 instruments, time marks (½T, 2T, a tempo, accel, freely, ritard, nth time, beat counts, #x, {#.}, #/#), others (arrows for octaves, cresc, dstrn, NC, oct, ⊕, ⊗, #/riff, rasg, simile, Vamp, //, fermata, colons) and the three footnotes.
- **Themed samples** (chart .docx with lyrics, local only): three "Chord spacing" charts, "Repeats, x time around", "Swing, Triplets, Time Signature Changes and Guitar Capo", "Sample No Key" (chords as numbers: vi, I, V, IV; header with no key), and the Mad World chart and its filled cover.

## Adopted now

- **Legend registry** (`src/legend/registry.ts`): every mark the Legend, the guide or the owner defines is confirmed with its meaning. `onCover` marks the 13 entries today's cover Legend prints; the cover is unchanged.
- **Instruments**: the Legend's 37 abbreviations are data in `rules legend.instruments`; the older spellings Org, Synth and E. Piano are still read (`symbols.instrumentsLegacy`). The importer and the text format flag any other name.
- **New marks**: directions 2T, a tempo, accel, freely, cresc, oct, rasg; the up arrow (octave higher); the fermata (red, Noto Music outline). How the new words print is a first guess, styled like their neighbours: tempo and expression words as "(simile)", 2T like 1/2T (`symbols.parenDirections`, `wordDirections`, `italicDirections`; verify). Text format: `2T`, `(a tempo)`, `↑`, `(fermata)` or `𝄐`.
- **Header block**: fields seen in the samples, built in the rules' order (`render.header.info`): `(Key of Eb [Bb Mixolydian], Drop D Tuning, Capo on 1, Swing, 6/8, BPM=125)`. New meta fields `mode`, `capo`, `feel`; `tuning` now also prints in the chart header. The meter prints only when it is not 4/4 (guide). An empty key prints no "Key of" on the chart or the cover. The importer reads these fields, including the mismatched bracket in "Key of Eb (F Dorian]".
- **Recorded, not applied** at first (they change the look): end bars on Intro and Break only, bold uncolored "use chords of" references, the file name pattern (`files.name`). Superseded by the decisions below: end bars are on; "use chords of" is open (D3).
- Every existing chart and cover renders byte for byte the same, and the importer gives the same output on the five sample PDFs.

## Waiting on the owner

The guide and the recent charts differ in sizes, margins and fitting; each item is listed in OPEN-QUESTIONS.md (D1) for a decision. The watermark comes later (owner). Number charts (the "Sample No Key" chart) are an open question.

# Decisions (owner, 2026-11-27)

The owner went through the open questions and decided the guide-vs-recent-charts list (OPEN-QUESTIONS D1). Implemented:

- **Sizes: the Checklist's set is the ideal.** Chords and lyrics 20 pt, flats and sharps 16, slash bass 18 (its flat/sharp 14), notes and backup-only vocals 16. Sizes the guide doesn't give are the 16 pt measurements x 1.25 (V15). Rules: `render.*`.
- **One size per chart, 20 pt down to 16 pt** (for now; D6). The fitting order is: squeeze vertical spacing, then shrink the whole chart in 5% steps (`render.scale`), then narrow lines to 82%, then wrap. A chart uses the largest size at which every line fits without narrowing or wrapping and the chart fits 2 pages. A line that needs narrowing even at 16 pt doesn't hold the chart back. The body is drawn at the 20 pt set inside `<g transform="scale(s)">` on a frame enlarged by 1/s (`src/chart/frame.ts`). The header and footer keep their size. Notation and snippet images keep their physical size; a snippet wider than the content is scaled down to fit. `renderChart` reports the size used, and warns when it is under 20 pt.
- **Print and tablet versions** (`render.page.profiles`). Print has 0.25 in margins all round; tablet has 0.1 in sides and 0 top and bottom (the recent charts' geometry). Positions come from the margins plus measured offsets (`render.page.frame`). `render-chart` writes `<name>.pdf` (print) and `<name>-tablet.pdf`. The editor has a Page switch. The importer's comparison uses tablet.
- **Music starts 0.5 in after the margin** (recent charts, not the guide's 1 in).
- **Header in Arial at the guide's sizes.** The title is bold, 20 pt (verify). The artist and year are 16 pt, the info block 16 pt, the date 10 pt. The title is centered on the page and moves off center to stay clear of the date and the info block. It narrows only when even that isn't enough.
- **Key only when transposed** (`render.header.info.keyWhen`). The key prints when `originalKey` is set and differs from `key`. The cover still says "(Key of G, Original)".
- **Meter spelled out before BPM**: "(Key of A, 6/8 Time, BPM=90)", only when not 4/4.
- **End bars on Intro and Break.** The last line of the section closes its last bar with a bar line, before trailing notes like "(4x)", unless it already ends with a bar line or a stop. This is drawn only; the data is unchanged.
- **Tab grid 0.2 in** from the left margin (was 0.5 in), as in every sample .docx.
- **New Legend words** (a tempo, accel, freely, cresc, oct, rasg) print like "(simile)"; 2T prints like 1/2T.
- **Cover Legend lists only the marks the chart uses** (`src/legend/used.ts`), then the instruments it uses with their meanings. The "*" footnote always prints; "**" prints only with gray chords, "***" only with backup vocals. Every confirmed mark has markup in `cover.legend.entries`. Older instrument spellings (Org, Synth, E. Piano) take the Legend's meaning (`symbols.instrumentsLegacy`).
- **Date: last-saved.** The editor's Save and Save as JSON set the Date line to today. `render-chart` uses the JSON's modified date when the chart has none.
- **The logo stays public.**
- **Number charts: yes, later** (Q19).

## Deviations from the guide (owner asked to keep these noted)

- **Music column** 0.5 in after the margin, not the guide's 1 in hanging indent.
- **Section captions** scale with the chart (11.25 pt at 20 pt, 9 pt at 16 pt), not 14 pt, so they fit the 0.5 in column. A caption still too wide is narrowed to fit (down to 82%), with a warning past that; short labels like "1st Ver" and "Ref 1" are expected.
- **Tablet version** uses the recent charts' 0.1 in sides and no top or bottom margin; the guide's 0.25 in is the print version.
- **Header** keeps its size when the chart shrinks; the guide only says to shrink fonts proportionally.
- **Repeat colors**: six (blue, green, purple, brown, burnt orange, violet red; owner 2026-11-08 and 2026-11-15) where the guide lists four.
- **Arrows** print blue as in the recent charts; the Legend shows red (open, D5).
- **Backup-only vocals** stay in parentheses, not brackets (open, D2).
- **Footer** stays Calibri 11 ("Page X of Y"); the guide doesn't give its font.

## Effect on today's sample charts

With the print version, the imported sample charts mostly come out at 16 pt (80%): A Dios Le Pido, American Boy, Since U Been Gone, So Easy, and Awitin Mo At Isasayaw Ko. At 20 pt their long lines would narrow, or they would run past 2 pages. American Boy is 4 pages in print and 3 in tablet; it was 3 before. The demo chart stays at 20 pt.
