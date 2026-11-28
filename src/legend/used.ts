/**
 * Which Legend entries a chart uses, so the cover's Legend lists only those
 * (owner, 2026-11-27). Ids are registry ids (src/legend/registry.ts);
 * instruments are listed by abbreviation, in the Legend's order.
 */
import type { Chart, ChordLineItem, Direction } from "../model/chart.js";
import { RULES } from "../rules/index.js";

const DIRECTION_IDS: Record<Direction, string> = {
  "1/2T": "halfTime", "2T": "doubleTime", dstrn: "dstrn", Vamp: "vamp", NC: "nc", simile: "simile", ritard: "ritard",
  "a tempo": "aTempo", accel: "accel", freely: "freely", cresc: "cresc", oct: "oct", rasg: "rasg",
};
const OP_IDS = { add: "add", remove: "remove", only: "only", except: "except" } as const;

export interface LegendUse {
  ids: Set<string>;
  /** Instrument abbreviations used, Legend instruments first (in the Legend's order), then any others. */
  instruments: string[];
}

export function legendUsed(chart: Chart): LegendUse {
  const ids = new Set<string>();
  const names = new Set<string>();
  const visit = (it: ChordLineItem) => {
    if ("beats" in it && it.beats !== undefined && it.t !== "instrument" && it.t !== "stop") ids.add("beat");
    switch (it.t) {
      case "chord": if (it.noBass) ids.add("noBass"); break;
      case "endingOpen": ids.add("repeatTime"); break;
      case "ref": ids.add("ref"); break;
      case "direction": ids.add(DIRECTION_IDS[it.text]); break;
      case "instrument":
        ids.add(OP_IDS[it.op]);
        for (const n of it.text.split(RULES.symbols.instrumentJoin)) if (n.trim()) names.add(n.trim());
        break;
      case "text":
        if (it.text.includes("⊕")) ids.add("only");
        if (it.text.includes("⊗")) ids.add("except");
        if (/^\s*:\s*$/.test(it.text)) ids.add("repeat");
        if (/\b\d+(?:st|nd|rd|th) time\b/i.test(it.text)) ids.add("nthTime");
        break;
      case "stop": ids.add(it.kind === "hold" ? "stopHold" : "stopAbrupt"); break;
      case "times": ids.add("times"); break;
      case "meter": ids.add("meter"); break;
      case "arrowUp": ids.add("arrowUp"); break;
      case "arrowDown": ids.add("arrowDown"); break;
      case "fermata": ids.add("fermata"); break;
      default: break;
    }
  };
  for (const section of chart.sections) {
    for (const block of section.blocks) {
      if (block.kind === "line") {
        for (const a of block.above) a.items.forEach(visit);
        for (const p of block.lyrics) {
          if ("item" in p) visit(p.item);
          else if (p.style === "backup") ids.add("backup");
        }
      } else if (block.kind === "snippet") {
        for (const o of block.overlay ?? []) o.items.forEach(visit);
      } else if (block.kind === "notation") {
        for (const a of block.above ?? []) a.items.forEach(visit);
      }
    }
  }
  const legendOrder = Object.keys(RULES.legend.instruments);
  const instruments = [...legendOrder.filter((n) => names.has(n)), ...[...names].filter((n) => !legendOrder.includes(n))];
  if (instruments.length) ids.add("instrument");
  return { ids, instruments };
}
