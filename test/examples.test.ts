import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { InvalidWorkflow, parseWorkflow } from "../src/parse.ts";
import { rank } from "../src/rank.ts";
import { RULES, score } from "../src/score.ts";
import type { Workflow } from "../src/types.ts";

const dir = join(import.meta.dirname, "..", "examples");
const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
const examples: Workflow[] = files.map((f) => parseWorkflow(JSON.parse(readFileSync(join(dir, f), "utf8"))));

test("every example is valid, named after its file, and says what it expects", () => {
  assert.ok(examples.length >= 10);
  examples.forEach((ex, i) => {
    assert.equal(`${ex.id}.json`, files[i]);
    assert.ok(ex.expected, `${ex.id} has no expected verdict`);
    assert.ok(ex.description.length > 40, `${ex.id} needs a real description`);
  });
});

for (const ex of examples) {
  test(`${ex.id}: ${ex.expected?.verdict} on ${ex.expected?.rule}`, () => {
    const d = score(ex.answers).decision;
    assert.equal(d.verdict, ex.expected?.verdict);
    assert.equal(d.rule, ex.expected?.rule);
  });
}

// The examples are the documentation. These fail if a rule, a warning sign or
// a gate has no example showing it, so adding one to the code means adding one here.
test("every rule in the table fires in at least one example", () => {
  const fired = new Set(examples.map((ex) => score(ex.answers).decision.rule));
  for (const rule of RULES) assert.ok(fired.has(rule.id), `no example fires ${rule.id}`);
});

test("every warning sign appears in at least one example", () => {
  const seen = new Set(examples.flatMap((ex) => score(ex.answers).smells.map((s) => s.id)));
  for (const id of ["duplicate", "optional", "gated", "one-off", "vendor-locked"]) {
    assert.ok(seen.has(id as never), `no example shows the ${id} sign`);
  }
});

test("every gate is closed in at least one example", () => {
  const closed = new Set(examples.flatMap((ex) => score(ex.answers).gates.filter((g) => !g.open).map((g) => g.id)));
  for (const id of ["access", "benefit", "owner"]) assert.ok(closed.has(id as never), `no example closes the ${id} gate`);
});

test("ranking the examples puts every start-here first and every not-first last", () => {
  const order = rank(examples).map((r) => r.card.decision.verdict);
  const weight = { "start-here": 0, "close-the-gates": 1, "not-first": 2 };
  for (let i = 1; i < order.length; i++) assert.ok(weight[order[i]!] >= weight[order[i - 1]!]);
  assert.equal(order[0], "start-here");
});

test("the ranking does not depend on the order of the input", () => {
  const forward = rank(examples).map((r) => r.workflow.id);
  const backward = rank([...examples].reverse()).map((r) => r.workflow.id);
  assert.deepEqual(forward, backward);
});

test("a workflow with a wrong or missing answer is refused, with every problem named", () => {
  const good = JSON.parse(readFileSync(join(dir, files[0]!), "utf8"));
  const bad = { ...good, name: "", answers: { ...good.answers, bypass: "often", runsPerWeek: -1, owner: "yes", extra: 1 } };
  delete bad.answers.access;
  assert.throws(
    () => parseWorkflow(bad),
    (err: unknown) => {
      assert.ok(err instanceof InvalidWorkflow);
      assert.equal(err.problems.length, 6);
      return true;
    },
  );
});
