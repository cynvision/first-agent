import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { build } from "../scripts/build-web.ts";

const root = join(import.meta.dirname, "..");

test("only the rule table makes a decision", () => {
  // A Decision is the object with a verdict and a rule. Nothing outside
  // src/score.ts may build one, in source or in the page.
  const makesVerdict = /verdict\s*:\s*["'`](start-here|close-the-gates|not-first)/;
  const offenders: string[] = [];
  for (const file of readdirSync(join(root, "src"))) {
    if (file === "score.ts" || file === "types.ts") continue;
    if (makesVerdict.test(readFileSync(join(root, "src", file), "utf8"))) offenders.push(`src/${file}`);
  }
  if (makesVerdict.test(readFileSync(join(root, "web", "index.html"), "utf8"))) offenders.push("web/index.html");
  assert.deepEqual(offenders, []);
});

test("the page runs the same rules as the command line", () => {
  // web/lib is generated from src. If this fails, run: npm run build:web
  for (const [file, expected] of build()) {
    const actual = readFileSync(join(root, "web", "lib", file), "utf8");
    assert.equal(actual, expected, `web/lib/${file} is out of date`);
  }
});

test("the page loads nothing from anywhere else", () => {
  const html = readFileSync(join(root, "web", "index.html"), "utf8");
  assert.ok(!/https?:\/\//.test(html), "the page should make no network requests");
});

test("the command line scores an example and ranks the folder", () => {
  const run = (...args: string[]) =>
    execFileSync(process.execPath, ["--no-warnings", join(root, "src", "cli.ts"), ...args], { encoding: "utf8" });

  const card = run("score", join(root, "examples", "claims-missing-documents.json"));
  assert.match(card, /START HERE/);
  assert.match(card, /10 out of 10/);

  const ranked = JSON.parse(run("rank", join(root, "examples"), "--json")) as { position: number; card: { decision: { verdict: string } } }[];
  assert.equal(ranked[0]?.position, 1);
  assert.equal(ranked[0]?.card.decision.verdict, "start-here");
});
