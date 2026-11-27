// Orders a set of workflows. The verdict comes first; the rest only breaks ties,
// in an order that is written down so two people get the same list.

import { score } from "./score.ts";
import type { Ranked, Verdict, Workflow } from "./types.ts";

const VERDICT_ORDER: Record<Verdict, number> = {
  "start-here": 0,
  "close-the-gates": 1,
  "not-first": 2,
};

export function rank(workflows: Workflow[]): Ranked[] {
  const scored = workflows.map((workflow) => ({ workflow, card: score(workflow.answers) }));
  scored.sort((a, b) => {
    // 1. Verdict.
    const byVerdict = VERDICT_ORDER[a.card.decision.verdict] - VERDICT_ORDER[b.card.decision.verdict];
    if (byVerdict !== 0) return byVerdict;
    // 2. Fewer warning signs.
    const bySmells = a.card.smells.length - b.card.smells.length;
    if (bySmells !== 0) return bySmells;
    // 3. Higher total on the five tests.
    const byTotal = b.card.total - a.card.total;
    if (byTotal !== 0) return byTotal;
    // 4. Fewer closed gates.
    const closed = (x: typeof a) => x.card.gates.filter((g) => !g.open).length;
    const byGates = closed(a) - closed(b);
    if (byGates !== 0) return byGates;
    // 5. Runs more often.
    const byRuns = b.workflow.answers.runsPerWeek - a.workflow.answers.runsPerWeek;
    if (byRuns !== 0) return byRuns;
    // 6. Live sooner.
    const byWeeks = a.workflow.answers.weeksToLive - b.workflow.answers.weeksToLive;
    if (byWeeks !== 0) return byWeeks;
    // 7. Name, so the order never depends on the order of the input.
    return a.workflow.id.localeCompare(b.workflow.id);
  });
  return scored.map((s, i) => ({ ...s, position: i + 1 }));
}
