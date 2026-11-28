/**
 * Chart style tokens, in points: a typed view of the "render" rules in
 * rules/chart-rules.json (measurements and notes live there). Edit the JSON,
 * not this file.
 *
 * Sizes are the 20 pt set (scale 1). The positions here (content edges, tab
 * origin, first rule...) are the default frame: the default page version at
 * scale 1. renderChart uses a frame per page version and chart size instead
 * (src/chart/frame.ts); line layout takes these only as defaults.
 */
import { RULES } from "../rules/index.js";
import { frameFor } from "./frame.js";

const F = frameFor();

export const CHART = {
  ...RULES.render,
  colors: { ...RULES.render.colors, ...RULES.legend.colors },
  notation: RULES.notation,
  content: { left: F.contentLeft, right: F.contentRight },
  spacing: { ...RULES.render.spacing, tabOrigin: F.tabOrigin },
  section: { ...RULES.render.section, labelX: F.labelX },
  rule: { ...RULES.render.rule, x1: F.ruleX1, x2: F.ruleX2, firstY: F.firstY },
  header: { ...RULES.render.header, left: F.headerLeft, right: F.headerRight, baseline: F.headerBaseline },
  footer: { ...RULES.render.footer, baseline: F.footerBaseline },
  page: { ...RULES.render.page, bottomLimit: F.bottom },
};
