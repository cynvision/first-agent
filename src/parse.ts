// Turns untrusted JSON into a Workflow, or says exactly what is wrong with it.
// Written by hand so the repository has no runtime dependencies.

import { QUESTIONS } from "./questions.ts";
import type { Answers, Workflow } from "./types.ts";

export class InvalidWorkflow extends Error {
  problems: string[];
  constructor(problems: string[]) {
    super(`Not a valid workflow:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    this.name = "InvalidWorkflow";
    this.problems = problems;
  }
}

export function parseAnswers(input: unknown): Answers {
  const problems: string[] = [];
  const out = readAnswers(input, problems, "");
  if (problems.length > 0) throw new InvalidWorkflow(problems);
  return out as Answers;
}

export function parseWorkflow(input: unknown): Workflow {
  const problems: string[] = [];
  if (!isRecord(input)) throw new InvalidWorkflow(["expected an object"]);

  const text = (key: string): string => {
    const v = input[key];
    if (typeof v !== "string" || v.trim() === "") {
      problems.push(`"${key}" must be a non-empty string`);
      return "";
    }
    return v;
  };

  const workflow: Workflow = {
    id: text("id"),
    name: text("name"),
    team: text("team"),
    description: text("description"),
    answers: readAnswers(input["answers"], problems, "answers.") as Answers,
  };

  const expected = input["expected"];
  if (expected !== undefined) {
    if (
      isRecord(expected) &&
      isOneOf(expected["verdict"], ["start-here", "close-the-gates", "not-first"]) &&
      isOneOf(expected["rule"], ["R1", "R2", "R3", "R4", "R5"])
    ) {
      workflow.expected = { verdict: expected["verdict"], rule: expected["rule"] };
    } else {
      problems.push(`"expected" must hold a verdict and a rule from the rule table`);
    }
  }

  if (problems.length > 0) throw new InvalidWorkflow(problems);
  return workflow;
}

function readAnswers(input: unknown, problems: string[], prefix: string): Partial<Answers> {
  if (!isRecord(input)) {
    problems.push(`"${prefix.replace(/\.$/, "") || "answers"}" must be an object`);
    return {};
  }
  const out: Record<string, unknown> = {};
  for (const q of QUESTIONS) {
    const v = input[q.id];
    const name = `"${prefix}${q.id}"`;
    if (q.kind === "choice") {
      const allowed = q.options.map((o) => o.value);
      if (typeof v === "string" && allowed.includes(v)) out[q.id] = v;
      else problems.push(`${name} must be one of: ${allowed.join(", ")}`);
    } else if (q.kind === "number") {
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) out[q.id] = v;
      else problems.push(`${name} must be a number, zero or more`);
    } else {
      if (typeof v === "boolean") out[q.id] = v;
      else problems.push(`${name} must be true or false`);
    }
  }
  const known = new Set<string>(QUESTIONS.map((q) => q.id));
  for (const key of Object.keys(input)) {
    if (!known.has(key)) problems.push(`"${prefix}${key}" is not a question this scorecard asks`);
  }
  return out as Partial<Answers>;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isOneOf<T extends string>(v: unknown, allowed: readonly T[]): v is T {
  return typeof v === "string" && (allowed as readonly string[]).includes(v);
}
