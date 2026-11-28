/**
 * Page frame: where things go on the page for a page version (print or
 * tablet, rules render.page.profiles) and a chart size (rules render.scale).
 *
 * The chart body is drawn at the 20 pt sizes of the rules inside
 * `<g transform="scale(s)">`, so its positions are "body units": page points
 * divided by the scale. The header and footer are drawn on the page itself,
 * in points, and don't shrink.
 */
import { RULES } from "../rules/index.js";

export type Profile = keyof typeof RULES.render.page.profiles;

export interface Frame {
  profile: Profile;
  /** Chart size: 1 = the rules' 20 pt set, 0.8 = 16 pt. */
  scale: number;
  // Page points (outside the scaled body).
  margins: { left: number; right: number; top: number; bottom: number };
  headerLeft: number;
  headerRight: number;
  headerBaseline: number;
  footerBaseline: number;
  // Body units (page points / scale).
  pageWidth: number;
  contentLeft: number;
  contentRight: number;
  labelX: number;
  ruleX1: number;
  ruleX2: number;
  ruleThickness: number;
  /** The first section rule, under the header (every page). */
  firstY: number;
  /** Lowest y for a section's closing rule. */
  bottom: number;
  tabOrigin: number;
  tabStop: number;
}

export const PROFILES = Object.keys(RULES.render.page.profiles) as Profile[];

export function frameFor(profile: Profile = RULES.render.page.defaultProfile as Profile, scale = 1): Frame {
  const P = RULES.render.page, F = P.frame, H = RULES.render.header;
  const m = P.profiles[profile];
  if (!m) throw new Error(`unknown page profile "${profile}" (${PROFILES.join(", ")})`);
  const b = (v: number) => v / scale;
  const headerBaseline = m.top + H.baselineBelowTop;
  return {
    profile, scale,
    margins: { ...m },
    headerLeft: m.left,
    headerRight: P.width - m.right,
    headerBaseline,
    footerBaseline: P.height - m.bottom - F.footerGap,
    pageWidth: b(P.width),
    contentLeft: b(m.left + F.indent),
    contentRight: b(P.width - m.right),
    labelX: b(m.left),
    ruleX1: b(m.left - F.ruleOverhangLeft),
    ruleX2: b(P.width - m.right + F.ruleOverhangRight),
    ruleThickness: b(RULES.render.rule.thickness),
    firstY: b(headerBaseline + H.ruleBelowBaseline),
    bottom: b(P.height - m.bottom - F.bottomGap),
    tabOrigin: b(m.left),
    tabStop: b(RULES.render.spacing.tabStop),
  };
}

/** Chart sizes to try, largest first (rules render.scale). */
export function scaleSteps(): number[] {
  const { max, min, step } = RULES.render.scale;
  const out: number[] = [];
  for (let s = max; s > min + 1e-9; s -= step) out.push(Math.round(s * 1e6) / 1e6);
  out.push(min);
  return out;
}
