#!/usr/bin/env node
// first-agent score <file.json>        one scorecard
// first-agent rank  <dir | files...>   a ranked list
// first-agent ask   [--out file.json]  answer the questions, get a scorecard
// first-agent questions                print the questions
//
// Add --json to score or rank for machine-readable output.

import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { InvalidWorkflow, parseAnswers, parseWorkflow } from "./parse.ts";
import { QUESTIONS } from "./questions.ts";
import { rank } from "./rank.ts";
import { renderCard, renderRanking } from "./render.ts";
import { score } from "./score.ts";
import type { Workflow } from "./types.ts";

const USAGE = `first-agent: choose the first workflow to give an agent

  first-agent score <file.json>        one scorecard
  first-agent rank  <dir | files...>   a ranked list
  first-agent ask   [--out file.json]  answer the questions, get a scorecard
  first-agent questions                print the questions

  --json   machine-readable output for score and rank`;

async function main(argv: string[]): Promise<number> {
  const [command, ...rest] = argv;
  const json = rest.includes("--json");
  const args = rest.filter((a) => a !== "--json");

  switch (command) {
    case "score": {
      const file = args[0];
      if (!file) return fail("score needs a file.");
      const workflow = load(file);
      const card = score(workflow.answers);
      console.log(json ? JSON.stringify({ workflow, card }, null, 2) : renderCard(workflow, card));
      return 0;
    }
    case "rank": {
      if (args.length === 0) return fail("rank needs a folder or a list of files.");
      const files = args.flatMap(expand);
      if (files.length === 0) return fail("No .json files found.");
      const ranked = rank(files.map(load));
      console.log(json ? JSON.stringify(ranked, null, 2) : renderRanking(ranked));
      return 0;
    }
    case "ask":
      return ask(args);
    case "questions": {
      let group = "";
      QUESTIONS.forEach((q, i) => {
        if (q.group !== group) {
          group = q.group;
          console.log(`\n${group}`);
        }
        console.log(`${String(i + 1).padStart(3)}. ${q.ask}`);
      });
      return 0;
    }
    case undefined:
    case "help":
    case "--help":
    case "-h":
      console.log(USAGE);
      return 0;
    default:
      return fail(`Unknown command "${command}".`);
  }
}

function load(file: string): Workflow {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    throw new Error(`${file}: ${err instanceof Error ? err.message : String(err)}`);
  }
  try {
    return parseWorkflow(raw);
  } catch (err) {
    if (err instanceof InvalidWorkflow) throw new Error(`${file}: ${err.message}`);
    throw err;
  }
}

function expand(path: string): string[] {
  if (statSync(path).isDirectory()) {
    return readdirSync(path)
      .filter((f) => f.endsWith(".json"))
      .sort()
      .map((f) => join(path, f));
  }
  return [path];
}

async function ask(args: string[]): Promise<number> {
  const outIndex = args.indexOf("--out");
  const out = outIndex >= 0 ? args[outIndex + 1] : undefined;
  if (outIndex >= 0 && !out) return fail("--out needs a file name.");

  // Lines are read through the iterator, not rl.question, so answers piped in
  // from a file are not lost between prompts.
  const rl = createInterface({ input: process.stdin });
  const lines = rl[Symbol.asyncIterator]();
  const prompt = async (text: string): Promise<string> => {
    process.stdout.write(text);
    const { value, done } = await lines.next();
    if (done) throw new Error("\nThe input ended before every question was answered.");
    return value;
  };
  try {
    const name = (await prompt("What is the workflow? (a few words)\n> ")).trim() || "Untitled workflow";
    const team = (await prompt("Which team does it today?\n> ")).trim() || "Unnamed team";
    const answers: Record<string, unknown> = {};
    let group = "";
    for (const q of QUESTIONS) {
      if (q.group !== group) {
        group = q.group;
        console.log(`\n${group}`);
      }
      for (;;) {
        if (q.kind === "choice") {
          console.log(`\n${q.ask}`);
          q.options.forEach((o, i) => console.log(`  ${i + 1}. ${o.label}`));
          const picked = q.options[Number((await prompt("> ")).trim()) - 1];
          if (picked) {
            answers[q.id] = picked.value;
            break;
          }
          console.log(`Type a number from 1 to ${q.options.length}.`);
        } else if (q.kind === "number") {
          const typed = (await prompt(`\n${q.ask} (${q.unit})\n> `)).trim();
          const n = Number(typed);
          if (typed !== "" && Number.isFinite(n) && n >= 0) {
            answers[q.id] = n;
            break;
          }
          console.log("Type a number, zero or more.");
        } else {
          const typed = (await prompt(`\n${q.ask} (y/n)\n> `)).trim().toLowerCase();
          if (typed === "y" || typed === "yes" || typed === "n" || typed === "no") {
            answers[q.id] = typed.startsWith("y");
            break;
          }
          console.log("Type y or n.");
        }
      }
    }
    const parsed = parseAnswers(answers);
    const workflow: Workflow = {
      id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "workflow",
      name,
      team,
      description: name,
      answers: parsed,
    };
    console.log(`\n${"-".repeat(60)}\n`);
    console.log(renderCard(workflow, score(parsed)));
    if (out) {
      writeFileSync(out, `${JSON.stringify(workflow, null, 2)}\n`);
      console.log(`\nSaved to ${out}`);
    }
    return 0;
  } finally {
    rl.close();
  }
}

function fail(message: string): number {
  console.error(`${message}\n\n${USAGE}`);
  return 2;
}

main(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (err: unknown) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  },
);
