// Three readings of a workflow, then one decision.
//
//   criteria()  five tests, each scored 0, 1 or 2
//   smells()    five warning signs, each present or not
//   gates()     three things that must be true before anything is built
//   decide()    an ordered rule table. First match wins. Nothing else in this
//               repository may construct a Decision.
//
// There is no model anywhere in here. Every result can be recomputed by hand
// from the thirteen answers.

import type { Answers, Criterion, Decision, Gate, Level, RuleId, Scorecard, Smell, Verdict } from "./types.ts";

// The thresholds are judgement, stated once so they can be argued with.
export const THRESHOLDS = {
  /** Ten a working day. Enough repetition for an agent to get good and be missed. */
  runsPerWeekHigh: 50,
  /** Once a working day. */
  runsPerWeekSome: 5,
  /** Below once a week it is a one-off, whatever it is called. */
  runsPerWeekOneOff: 1,
  weeksFast: 2,
  weeksAcceptable: 6,
  /** Out of ten. Below this a workflow is fine everywhere and strong nowhere. */
  minimumTotal: 7,
} as const;

export function criteria(a: Answers): Criterion[] {
  const unavoidable: Criterion = {
    id: "unavoidable",
    label: "Unavoidable",
    level: a.bypass === "never" ? 2 : a.bypass === "sometimes" ? 1 : 0,
    why:
      a.bypass === "never"
        ? "The work cannot get done without passing through this step."
        : a.bypass === "sometimes"
          ? "Some of the work goes around this step."
          : "Most of the work can go around this step, so people will go around the agent too.",
  };

  const velocity: Criterion = {
    id: "high-velocity",
    label: "High velocity",
    level: a.runsPerWeek >= THRESHOLDS.runsPerWeekHigh ? 2 : a.runsPerWeek >= THRESHOLDS.runsPerWeekSome ? 1 : 0,
    why:
      a.runsPerWeek >= THRESHOLDS.runsPerWeekHigh
        ? `It runs about ${fmt(a.runsPerWeek)} times a week. That is enough repetition to improve it and to miss it.`
        : a.runsPerWeek >= THRESHOLDS.runsPerWeekSome
          ? `It runs about ${fmt(a.runsPerWeek)} times a week: daily, but not many times a day.`
          : `It runs about ${fmt(a.runsPerWeek)} times a week. Too rare to get good or to be remembered.`,
  };

  const critical: Criterion = {
    id: "mission-critical",
    label: "Mission critical",
    level: a.whoNotices === "senior-or-customer" ? 2 : a.whoNotices === "the-team" ? 1 : 0,
    why:
      a.whoNotices === "senior-or-customer"
        ? "A customer or a senior owner feels it within a day if this stops."
        : a.whoNotices === "the-team"
          ? "The team feels it if this stops, but nobody above them does."
          : "Nobody notices within a day if this stops.",
  };

  const savingLevel: Level =
    a.baseline === "measured" && a.measurableAfter
      ? 2
      : (a.baseline === "estimate" && a.measurableAfter) || (a.baseline === "measured" && !a.measurableAfter)
        ? 1
        : 0;
  const saving: Criterion = {
    id: "provable-saving",
    label: "Provable saving",
    level: savingLevel,
    why:
      savingLevel === 2
        ? "Today's cost is measured and can be measured again after launch."
        : a.baseline === "none"
          ? "Nobody knows what this costs today, so a saving can never be shown."
          : a.baseline === "estimate" && a.measurableAfter
            ? "Today's cost is an estimate. It can be measured after launch, so measure it before."
            : a.baseline === "measured"
              ? "Today's cost is measured, but there is no way to measure it again after launch."
              : "Today's cost is an estimate and there is no way to measure it after launch.",
  };

  const fast: Criterion = {
    id: "fast-to-live",
    label: "Fast to live",
    level: a.weeksToLive <= THRESHOLDS.weeksFast ? 2 : a.weeksToLive <= THRESHOLDS.weeksAcceptable ? 1 : 0,
    why:
      a.weeksToLive <= THRESHOLDS.weeksFast
        ? `About ${fmt(a.weeksToLive)} ${plural(a.weeksToLive, "week")} to real work. Fast enough to buy trust for the second agent.`
        : a.weeksToLive <= THRESHOLDS.weeksAcceptable
          ? `About ${fmt(a.weeksToLive)} weeks to real work. Acceptable, not quick.`
          : `About ${fmt(a.weeksToLive)} weeks to real work. Too slow for a first agent.`,
  };

  return [unavoidable, velocity, critical, saving, fast];
}

export function smells(a: Answers): Smell[] {
  const found: Smell[] = [];
  if (a.alreadyDone) {
    found.push({
      id: "duplicate",
      label: "Duplicated flow",
      why: "Something already does this job acceptably.",
      fix: "Pick a step that nothing handles well today.",
    });
  }
  if (a.oldWayStays) {
    found.push({
      id: "optional",
      label: "Optional",
      why: "The old way stays open to everyone at no cost, so using the agent is a favour.",
      fix: "Agree a date on which the old way closes for this step.",
    });
  }
  if (a.approval === "unowned") {
    found.push({
      id: "gated",
      label: "Gated",
      why: "Every run waits for an approval that nobody owns.",
      fix: "Name the approver, or set a limit under which no approval is needed.",
    });
  }
  if (a.runsPerWeek < THRESHOLDS.runsPerWeekOneOff) {
    found.push({
      id: "one-off",
      label: "One-off",
      why: "It happens less than once a week.",
      fix: "Find the frequent step inside it, or leave it for later.",
    });
  }
  if (a.singleVendor) {
    found.push({
      id: "vendor-locked",
      label: "Vendor locked",
      why: "It only works inside one vendor's product.",
      fix: "Choose a step whose inputs and outputs you hold yourself.",
    });
  }
  return found;
}

export function gates(a: Answers): Gate[] {
  return [
    {
      id: "access",
      label: "Access",
      open: a.access === "all",
      why:
        a.access === "all"
          ? "The agent can reach every system it needs."
          : a.access === "some"
            ? "The agent can reach some of the systems it needs, not all."
            : "The agent cannot reach the systems it needs.",
      fix: a.access === "all" ? "" : "List each system, the exact grant, and who gives it. Get them all before building.",
    },
    {
      id: "benefit",
      label: "Benefit",
      open: a.benefitShown === "real-cases",
      why:
        a.benefitShown === "real-cases"
          ? "The benefit has been shown on real cases."
          : a.benefitShown === "demo-only"
            ? "The benefit has only been shown in a demo."
            : "The benefit has not been shown yet.",
      fix: a.benefitShown === "real-cases" ? "" : "Run it by hand on twenty real cases from last week and count what it would have saved.",
    },
    {
      id: "owner",
      label: "Owner",
      open: a.owner,
      why: a.owner ? "One named person decides." : "Nobody is named as the person who decides.",
      fix: a.owner ? "" : "Name one person who decides whether it goes live and whether it stays live.",
    },
  ];
}

interface Reading {
  criteria: Criterion[];
  total: number;
  smells: Smell[];
  gates: Gate[];
}

interface Rule {
  id: RuleId;
  text: string;
  verdict: Verdict;
  when: (r: Reading) => boolean;
  explain: (r: Reading) => { summary: string; next: string[] };
}

// First match wins. The order is the design: a warning sign outranks any score,
// a failed test outranks a good total, and the gates are only read for a
// workflow that has already earned it. No gate can turn a "not first" into a
// "start here".
export const RULES: readonly Rule[] = [
  {
    id: "R1",
    text: "Any warning sign is present",
    verdict: "not-first",
    when: (r) => r.smells.length > 0,
    explain: (r) => ({
      summary: `Not the first agent: ${list(r.smells.map((s) => s.label.toLowerCase()))}.`,
      next: r.smells.map((s) => s.fix),
    }),
  },
  {
    id: "R2",
    text: "Any one of the five tests scores zero",
    verdict: "not-first",
    when: (r) => r.criteria.some((c) => c.level === 0),
    explain: (r) => {
      const failed = r.criteria.filter((c) => c.level === 0);
      return {
        summary: `Not the first agent: it fails on ${list(failed.map((c) => c.label.toLowerCase()))}.`,
        next: failed.map((c) => NEXT_FOR_ZERO[c.id]),
      };
    },
  },
  {
    id: "R3",
    text: `The five tests total less than ${THRESHOLDS.minimumTotal} out of 10`,
    verdict: "not-first",
    when: (r) => r.total < THRESHOLDS.minimumTotal,
    explain: (r) => ({
      summary: `Not the first agent: ${r.total} out of 10. Acceptable on every test and strong on too few.`,
      next: ["Look for a step in the same team that runs more often or that someone senior would miss."],
    }),
  },
  {
    id: "R4",
    text: "A gate is closed",
    verdict: "close-the-gates",
    when: (r) => r.gates.some((g) => !g.open),
    explain: (r) => {
      const closed = r.gates.filter((g) => !g.open);
      return {
        summary: `A good first agent. Close ${closed.length === 1 ? "one gate" : `${closed.length} gates`} before building: ${list(closed.map((g) => g.label.toLowerCase()))}.`,
        next: closed.map((g) => g.fix),
      };
    },
  },
  {
    id: "R5",
    text: "Otherwise",
    verdict: "start-here",
    when: () => true,
    explain: (r) => ({
      summary: `Start here. ${r.total} out of 10, no warning signs, all three gates open.`,
      next: [
        "Write down today's cost per case before the first run.",
        "Agree what the agent may do alone and what it hands to a person.",
      ],
    }),
  },
];

const NEXT_FOR_ZERO: Record<Criterion["id"], string> = {
  unavoidable: "Move the agent to a step the work cannot go around.",
  "high-velocity": "Find a step that happens at least daily.",
  "mission-critical": "Find a step whose failure someone outside the team would notice within a day.",
  "provable-saving": "Measure what the step costs for two weeks, then score it again.",
  "fast-to-live": "Cut the scope until it can run on real work within six weeks.",
};

/** The only place a Decision is made. */
export function decide(reading: Reading): Decision {
  for (const rule of RULES) {
    if (rule.when(reading)) {
      const { summary, next } = rule.explain(reading);
      return { verdict: rule.verdict, rule: rule.id, ruleText: rule.text, summary, next };
    }
  }
  // R5 always matches. This line exists for the type checker.
  throw new Error("The rule table has no final rule.");
}

export function score(a: Answers): Scorecard {
  const c = criteria(a);
  const reading: Reading = {
    criteria: c,
    total: c.reduce((sum, x) => sum + x.level, 0),
    smells: smells(a),
    gates: gates(a),
  };
  return { ...reading, decision: decide(reading) };
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

function plural(n: number, word: string): string {
  return n === 1 ? word : `${word}s`;
}

function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
