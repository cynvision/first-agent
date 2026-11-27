// The whole vocabulary of the scorecard. Thirteen answers describe a workflow;
// everything else is derived from them by rules a person can read.

export interface Answers {
  /** Can the work get done without passing through this step? */
  bypass: "never" | "sometimes" | "usually";
  /** How many times a week the step happens today. */
  runsPerWeek: number;
  /** Who notices within a day if the step stops. */
  whoNotices: "nobody" | "the-team" | "senior-or-customer";
  /** Whether the cost of the step today is known. */
  baseline: "none" | "estimate" | "measured";
  /** Whether the same cost can be measured again after launch. */
  measurableAfter: boolean;
  /** Honest estimate of weeks until it runs on real work. */
  weeksToLive: number;
  /** Something already does this job acceptably. */
  alreadyDone: boolean;
  /** After launch, the old way stays open to everyone at no cost. */
  oldWayStays: boolean;
  /** Whether each run needs an approval, and whether anyone owns that approval. */
  approval: "none" | "named-approver" | "unowned";
  /** It only works inside one vendor's product. */
  singleVendor: boolean;
  /** How many of the systems it needs the agent can reach today. */
  access: "all" | "some" | "none";
  /** Where the benefit has been shown so far. */
  benefitShown: "real-cases" | "demo-only" | "no";
  /** One named person decides whether it goes live and stays live. */
  owner: boolean;
}

export interface Workflow {
  id: string;
  name: string;
  team: string;
  description: string;
  answers: Answers;
  /** Present on the worked examples. The tests hold the rule table to it. */
  expected?: { verdict: Verdict; rule: RuleId };
}

export type CriterionId = "unavoidable" | "high-velocity" | "mission-critical" | "provable-saving" | "fast-to-live";
export type SmellId = "duplicate" | "optional" | "gated" | "one-off" | "vendor-locked";
export type GateId = "access" | "benefit" | "owner";
export type Verdict = "start-here" | "close-the-gates" | "not-first";
export type RuleId = "R1" | "R2" | "R3" | "R4" | "R5";
export type Level = 0 | 1 | 2;

export interface Criterion {
  id: CriterionId;
  label: string;
  level: Level;
  why: string;
}

export interface Smell {
  id: SmellId;
  label: string;
  why: string;
  /** What would have to change for the smell to go away. */
  fix: string;
}

export interface Gate {
  id: GateId;
  label: string;
  open: boolean;
  why: string;
  /** What closes the gap. Empty when the gate is open. */
  fix: string;
}

export interface Decision {
  verdict: Verdict;
  rule: RuleId;
  /** The rule as written in the table, for the record. */
  ruleText: string;
  /** One sentence a customer team can read. */
  summary: string;
  /** What to do next, most important first. */
  next: string[];
}

export interface Scorecard {
  criteria: Criterion[];
  /** Sum of the five levels, 0 to 10. */
  total: number;
  smells: Smell[];
  gates: Gate[];
  decision: Decision;
}

export interface Ranked {
  workflow: Workflow;
  card: Scorecard;
  position: number;
}
