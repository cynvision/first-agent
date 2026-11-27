// The thirteen questions, in the order a customer team should answer them.
// The command line and the web page both read this list, so the wording lives
// in one place.

import type { Answers } from "./types.ts";

export type Question =
  | { id: keyof Answers; kind: "choice"; group: Group; ask: string; help: string; options: { value: string; label: string }[] }
  | { id: keyof Answers; kind: "number"; group: Group; ask: string; help: string; unit: string }
  | { id: keyof Answers; kind: "yes-no"; group: Group; ask: string; help: string };

export type Group = "The five tests" | "The five warning signs" | "The three gates";

export const QUESTIONS: readonly Question[] = [
  {
    id: "bypass",
    kind: "choice",
    group: "The five tests",
    ask: "Can the work get done without passing through this step?",
    help: "If people can go around the step, they will go around the agent.",
    options: [
      { value: "never", label: "Never. Everything passes through it." },
      { value: "sometimes", label: "Sometimes. Some work goes around it." },
      { value: "usually", label: "Usually. Most work goes around it." },
    ],
  },
  {
    id: "runsPerWeek",
    kind: "number",
    group: "The five tests",
    ask: "How many times a week does this step happen today?",
    help: "Count from last month's records if you can. A quarterly job is about 0.08.",
    unit: "times a week",
  },
  {
    id: "whoNotices",
    kind: "choice",
    group: "The five tests",
    ask: "If this step stopped, who would notice within a day?",
    help: "Think of the last time it was late.",
    options: [
      { value: "senior-or-customer", label: "A customer or a senior owner." },
      { value: "the-team", label: "The team that does it." },
      { value: "nobody", label: "Nobody." },
    ],
  },
  {
    id: "baseline",
    kind: "choice",
    group: "The five tests",
    ask: "Do you know what this step costs today?",
    help: "Minutes per case, cost per case, or cases stalled per week.",
    options: [
      { value: "measured", label: "Yes, it is measured." },
      { value: "estimate", label: "We have an estimate." },
      { value: "none", label: "No." },
    ],
  },
  {
    id: "measurableAfter",
    kind: "yes-no",
    group: "The five tests",
    ask: "Can you measure the same cost again after launch?",
    help: "The same number, from the same source, a month later.",
  },
  {
    id: "weeksToLive",
    kind: "number",
    group: "The five tests",
    ask: "How many weeks until it could run on real work?",
    help: "Include access, testing and sign-off, not only the build.",
    unit: "weeks",
  },
  {
    id: "alreadyDone",
    kind: "yes-no",
    group: "The five warning signs",
    ask: "Does something already do this job acceptably?",
    help: "A rule, a script, a search page, a person who is quick at it.",
  },
  {
    id: "oldWayStays",
    kind: "yes-no",
    group: "The five warning signs",
    ask: "After launch, will the old way stay open to everyone at no cost?",
    help: "If yes, using the agent is optional.",
  },
  {
    id: "approval",
    kind: "choice",
    group: "The five warning signs",
    ask: "Does each run need someone's approval?",
    help: "An approval nobody owns is a queue.",
    options: [
      { value: "none", label: "No approval needed." },
      { value: "named-approver", label: "Yes, and a named person gives it." },
      { value: "unowned", label: "Yes, and nobody clearly owns it." },
    ],
  },
  {
    id: "singleVendor",
    kind: "yes-no",
    group: "The five warning signs",
    ask: "Does it only work inside one vendor's product?",
    help: "If the vendor changes the product, the agent goes with it.",
  },
  {
    id: "access",
    kind: "choice",
    group: "The three gates",
    ask: "Can the agent reach the systems it needs today?",
    help: "Read access counts only if reading is all it needs.",
    options: [
      { value: "all", label: "All of them." },
      { value: "some", label: "Some of them." },
      { value: "none", label: "None yet." },
    ],
  },
  {
    id: "benefitShown",
    kind: "choice",
    group: "The three gates",
    ask: "Where has the benefit been shown?",
    help: "A demo on made-up cases is not evidence.",
    options: [
      { value: "real-cases", label: "On real cases." },
      { value: "demo-only", label: "In a demo only." },
      { value: "no", label: "Nowhere yet." },
    ],
  },
  {
    id: "owner",
    kind: "yes-no",
    group: "The three gates",
    ask: "Is there one named person who decides?",
    help: "Whether it goes live, and whether it stays live.",
  },
];
