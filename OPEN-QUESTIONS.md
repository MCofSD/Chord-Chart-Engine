# Open questions

Everything waiting on an answer, a file, or a check, in one place. Each item says what the program does until you decide. Background is in [NOTES.md](NOTES.md) and [CLAUDE.md](CLAUDE.md). When an item is settled, it moves to NOTES.md (or CLAUDE.md for project decisions) and comes off this list.

Last updated: 2026-11-27.

## House style: still open (owner, 2026-11-27)

The owner decided most of the guide-vs-recent-charts list on 2026-11-27 (see [NOTES.md](NOTES.md#decisions-owner-2026-11-27), with the deviations from the guide). These stay open:

**D2. Backup-only vocals.** The guide says bracketed italic at 16 pt; the recent charts use parentheses, italic, 12 to 14 pt, e.g. "(I miss you)". *Now: parentheses, italic, 16 pt in the 20 pt set.*

**D3. "Use chords of" a section.** The guide prints the referenced section name bold with no color. The only sample, Awitin Mo At Isasayaw Ko (Instr: "(Use chords for Verse, Refrain, then Chorus ⊕last two bars)"), prints it all in plain red, with no bold. *Now: free red text, as in the sample (rule recorded: `sections.sameChordsRefStyle`).*

**D4. Georgia Pro.** The guide names it as an alternate font. When would a chart use it? *Now: not used.*

**D5. Arrow color.** The Legend shows the octave arrows red; the recent charts print the down arrow blue. *Now: blue.*

**D6. One size per chart.** A chart uses one size from 20 pt down to 16 pt (owner, 2026-11-27: "for now"). Should a single long line or section be allowed its own smaller size later? *Now: one size per chart.*

## Known bugs

**B1. The importer reads ⊕ or "+" inside a Repeat line as a section name.** In "Repeat Chorus (⊕last two bars)", the ⊕ (in A Dios Le Pido, a "+") is stored as a link to a section instead of ordinary text. It prints correctly, but the data is wrong, and the editor has to keep the line as raw JSON. Seen in A Dios Le Pido and Awitin Mo At Isasayaw Ko. *Fix ready to do: read it as text, then re-import those two charts.*

## Waiting on files from you

**W1. A Cubase export.** One riff from a Cubase project, exported as MusicXML and as MIDI, into `local/`. It shows whether Cubase keeps tab strings and frets. Native notation phases 2 to 4 (MIDI in, pictures in, importer) wait on it.

**W2. The filled covers.** The Mad World filled cover and the full Music Legend arrived 2026-11-27. Still missing: the 24K Magic cover and the 4, 5 and 7 column templates. The cover look was measured from the empty templates only; the Mad World cover is next for the checks in V9 to V14.

**W3. Purge the old commit on GitHub.** Ask GitHub Support to remove commit `43c9b8e` (it held sample charts with lyrics before the history was cleaned). Only you can request it.

**W4. The Mad World chart is in public history.** `samples/Mad World - Gary Jules (2001).docx` (with lyrics) was committed in `9f1cfeb` and is now untracked and ignored. Removing it from GitHub's history needs a history rewrite and a GitHub Support request, like W3. Only you can decide and request it.

## Questions for you

### Project

**Q1. Divider line on covers.** The templates have a line between the first row of diagrams and the rest. Does it mean primary vs. other chords? Deferred again (owner, 2026-11-27). *Now: not drawn.* (CLAUDE.md §10.2)

**Q2. More than 76 diagrams.** What happens past 56 on page 1 plus 20 on page 2? Deferred again (owner, 2026-11-27). *Now: the extra diagrams are left off, with a warning.* (§10.3)

**Q3. Marks not in the Legend.** Mostly answered 2026-11-27 by the full Music Legend and the Lyric Format guide (now in the registry). Still open: parentheses around lyrics. Are they ad-libs, or backup-only vocals? Either; kept open with D2 (owner, 2026-11-27). *Now: drawn as in today's charts.* (§10.4)

**Q19. Number charts.** The "Sample No Key" chart writes chords as numbers (vi, I, V, IV) with no key in the header. Owner, 2026-11-27: yes, later. To plan: how numbers are typed, stored and printed. *Now: not supported; a chart with an empty key prints no "Key of".*

**Q5. Website.** Publish from this tool into WordPress, or replace parts of it (membership, library)? *Now: assume publishing into WordPress.* (§10.6)

**Q6. Alternate voicings on covers.** Do covers need voicing sets per instrument ("for Acoustic")? How are they chosen? *Now: a chart can list an "Alternate (for ...)" group by hand.* (§10.7)

**Q7. "Original" in the title block.** Is it a version label (e.g. for transposed versions)? *Now: printed unless the chart's `originalKey` differs from its key.* (§10.8)

### Covers and chords

**Q9. "(m)5" and "5(m)".** Are these power chords? *Now: they use the power-chord shape.*

**Q10. A bass change on the cover.** Does "/E" with no new chord need its own diagram (e.g. "C/E")? *Now: yes, one each.*

**Q11. The starter voicing library.** About 370 generated shapes in `src/voicings/library.json` need your approval; each chart lists the unapproved shapes its cover uses. Some chords have no shape yet (G and G#/Ab sus2 and 7sus2; G#/Ab 6; G#/Ab, A and A#/Bb 9). *Now: generated shapes are used, missing ones get an empty diagram.*

### Song Charts

**Q12. A third repeated riff.** What color? *Now: light blue is reused.*

**Q14. Gray "no bass" chords.** What exact gray? *Now: the lyric gray `#808080`.*

**Q18. How much may placement give way to fit a line?** (owner, 2026-11-10) The originals sometimes bend the spacing rules to keep a line on one row, so not every measured gap or overlap is the rule itself. How far may before/after chords, their clearances (`placePad`, `beforeWordOverlap`) and syllable spacing be squeezed when a line is tight, and in what order relative to the existing steps (rhythm spacing flexes, then narrowing to 82%, then wrapping)? *Now: the placement clearances are fixed and don't flex; only rhythm spacing and narrowing do.* Keep in mind for any new spacing rule; measurements from tight lines in the originals may already be squeezed.

### Editor

**Q15. Watermark on exported PDFs.** The Lyric Format guide asks for a custom "Musicians Club" watermark and two PDFs per chart, one without it, with "WM" added to one file name. Which file gets "WM" is unclear. The owner will add the watermark later (2026-11-27). *Now: no watermark.*

**Q16. Editor symbols.** The symbols authors type (`<` `>`, `!!` for stop and hold, `@1'` for the second riff color, `*` for a gray chord, `_` and `^`) are proposals. Keep or change them? See [NOTES.md](NOTES.md#song-chart-text-format).

**Q17. Notation in the editor.** Notation blocks are kept as raw JSON in the chart text. Want a short line format instead (e.g. `!notation riff.musicxml bars=1-2`)?

## Values to check

First guesses or measurements from too few samples. Each is in [rules/chart-rules.json](rules/chart-rules.json), so changing one needs no code change.

### Song Chart layout

**V1. Before/after chords.** A "before" chord's weighted middle sits on the syllable's start, an "after" chord's on its end (offsets 0). Inside a word the chord keeps 2 pt from the neighbouring syllable, with a hyphen; between words a "before" chord's letter may reach 4 pt over the previous word. The importer reads a chord as before/after when its letter sits across the syllable's start/end by at least 1.5 pt and its middle is nearer that edge than the syllable's middle. Check on more charts; So Easy still reads some chords as before/after that may be "on" (they are flagged in review.txt). (`render.spacing.beforeOffset` / `afterOffset` / `placePad` / `beforeWordOverlap`, `import.straddleMin`)

*To re-examine (owner, 2026-11-15):* how far before/after chords hang and push the lyric, now that extensions and slash basses weigh less (0.25 / 0.125), in these cases:
- long chords whose weighted middle sits far from the middle of their letters (e.g. `C♯m7(♯11)/G♯`);
- the previous word (for "before") or the next word (for "after") is too close;
- the syllable is very short and the chord is longer than its lyric.

**V3. Row height.** 25 pt at 20 pt text (20 pt at 16 pt), squeezed down to 21.25 (17) at most to keep a chart on 2 pages. The 20 pt values are the 16 pt measurements x 1.25. (`render.row.height`, `render.squish`)

**V4. Bottom of the page.** Sections end at least 13 pt above the bottom margin (779 pt on the tablet version, 761 on print). (`render.page.frame.bottomGap`)

**V15. The 20 pt set.** Sizes the Checklist and Lyric Format don't give are today's 16 pt measurements x 1.25: superscripts 13.25, endings 11.25, circled refs 17.5, meter digits 11.25, captions 11.25, gaps and pads. The header title is 20 pt (not in the guide). Check on paper. (`render.*`)

**V16. Header spacing.** The header baseline sits 19.5 pt below the top margin and the first rule 5 pt under it. On the tablet version (no top margin) the title starts about 5 pt from the paper's edge. (`render.header.baselineBelowTop`, `ruleBelowBaseline`)

**V5. Lyric entering after beat 1.** 31.5 pt per beat at 20 pt (25.2 at 16 pt). (`render.spacing.beatWidth`)

**V6. Stacked meter numbers.** Size of inline time-signature changes. (`render.marks.meterSize`)

**V7. Notation size.** Tab lines about 7.4 pt apart, like today's Cubase snippets. Check on paper. (`notation.scale`)

**V8. Long titles.** Titles wider than 560 pt are narrowed (font size stays). (`cover.header.maxWidth`)

### Cover look (check against the filled covers, W2)

**V9. Title font.** TeX Gyre Cursor stands in for Courier New, which can't be bundled.

**V10. Last row of diagrams.** Left-aligned, like pictures pasted into Word, or centered? (`cover.columns.lastRow`)

**V11. Column scales.** 4, 5 and 7 columns (90%, 70%, 75%) are derived, not measured. (`cover.columns`)

**V12. "Continued at back of page".** Sits just under the last row on page 1, which leaves little room. (`cover.chords.continued*`)

**V13. Small details.** Logo shadow, header bar height (28 pt; the templates vary from 24 to 34), the line under the Legend footnotes, footer link position. (`cover.*`)

**V14. Page 2 margins.** Page 2 keeps the templates' 0.5 in side margins (page 1 uses 0.2 in). Make them match? (`cover.layouts`)
