// Plain-text output for the command line.

import type { Ranked, Scorecard, Verdict, Workflow } from "./types.ts";

const VERDICT_LABEL: Record<Verdict, string> = {
  "start-here": "START HERE",
  "close-the-gates": "CLOSE THE GATES FIRST",
  "not-first": "NOT FIRST",
};

const BAR = ["○○", "●○", "●●"] as const;

export function renderCard(workflow: Pick<Workflow, "name" | "team">, card: Scorecard): string {
  const lines: string[] = [];
  lines.push(workflow.name);
  lines.push(workflow.team);
  lines.push("");
  lines.push(`${VERDICT_LABEL[card.decision.verdict]}  (rule ${card.decision.rule}: ${card.decision.ruleText.toLowerCase()})`);
  lines.push(card.decision.summary);
  lines.push("");
  lines.push(`The five tests: ${card.total} out of 10`);
  for (const c of card.criteria) {
    lines.push(`  ${BAR[c.level]}  ${c.label.padEnd(17)} ${c.why}`);
  }
  lines.push("");
  if (card.smells.length === 0) {
    lines.push("Warning signs: none");
  } else {
    lines.push(`Warning signs: ${card.smells.length}`);
    for (const s of card.smells) lines.push(`  !   ${s.label.padEnd(17)} ${s.why}`);
  }
  lines.push("");
  lines.push("The three gates");
  for (const g of card.gates) {
    lines.push(`  ${g.open ? "open  " : "CLOSED"}  ${g.label.padEnd(8)} ${g.why}`);
  }
  lines.push("");
  lines.push("Next");
  card.decision.next.forEach((n, i) => lines.push(`  ${i + 1}. ${n}`));
  return lines.join("\n");
}

export function renderRanking(ranked: Ranked[]): string {
  const nameWidth = Math.max(8, ...ranked.map((r) => r.workflow.name.length));
  const lines: string[] = [];
  lines.push(`${"#".padStart(2)}  ${"Workflow".padEnd(nameWidth)}  Tests  Signs  Gates  Verdict`);
  for (const r of ranked) {
    const open = r.card.gates.filter((g) => g.open).length;
    lines.push(
      `${String(r.position).padStart(2)}  ${r.workflow.name.padEnd(nameWidth)}  ` +
        `${String(r.card.total).padStart(2)}/10  ${String(r.card.smells.length).padStart(5)}  ` +
        `${`${open}/3`.padStart(5)}  ${VERDICT_LABEL[r.card.decision.verdict]} (${r.card.decision.rule})`,
    );
  }
  const first = ranked[0];
  if (first) {
    lines.push("");
    lines.push(
      first.card.decision.verdict === "start-here"
        ? `Start with: ${first.workflow.name}.`
        : first.card.decision.verdict === "close-the-gates"
          ? `Nothing is ready to build today. Closest: ${first.workflow.name}. ${first.card.decision.summary}`
          : "Nothing on this list should be the first agent. Look for a step that runs daily and that the work cannot go around.",
    );
  }
  return lines.join("\n");
}
