import assert from "node:assert/strict";
import { test } from "node:test";
import { RULES, THRESHOLDS, criteria, gates, score, smells } from "../src/score.ts";
import type { Answers } from "../src/types.ts";

// The best possible workflow. Each test changes one thing.
const BEST: Answers = {
  bypass: "never",
  runsPerWeek: 500,
  whoNotices: "senior-or-customer",
  baseline: "measured",
  measurableAfter: true,
  weeksToLive: 2,
  alreadyDone: false,
  oldWayStays: false,
  approval: "none",
  singleVendor: false,
  access: "all",
  benefitShown: "real-cases",
  owner: true,
};
const WORST_GATES = { access: "none", benefitShown: "no", owner: false } as const;

const level = (a: Answers, id: string) => criteria(a).find((c) => c.id === id)?.level;

test("the best workflow starts here on the last rule", () => {
  const card = score(BEST);
  assert.equal(card.total, 10);
  assert.deepEqual(card.smells, []);
  assert.ok(card.gates.every((g) => g.open));
  assert.equal(card.decision.verdict, "start-here");
  assert.equal(card.decision.rule, "R5");
});

test("velocity thresholds sit exactly where they are written", () => {
  assert.equal(level({ ...BEST, runsPerWeek: THRESHOLDS.runsPerWeekHigh }, "high-velocity"), 2);
  assert.equal(level({ ...BEST, runsPerWeek: THRESHOLDS.runsPerWeekHigh - 1 }, "high-velocity"), 1);
  assert.equal(level({ ...BEST, runsPerWeek: THRESHOLDS.runsPerWeekSome }, "high-velocity"), 1);
  assert.equal(level({ ...BEST, runsPerWeek: THRESHOLDS.runsPerWeekSome - 1 }, "high-velocity"), 0);
});

test("fast-to-live thresholds sit exactly where they are written", () => {
  assert.equal(level({ ...BEST, weeksToLive: THRESHOLDS.weeksFast }, "fast-to-live"), 2);
  assert.equal(level({ ...BEST, weeksToLive: THRESHOLDS.weeksFast + 1 }, "fast-to-live"), 1);
  assert.equal(level({ ...BEST, weeksToLive: THRESHOLDS.weeksAcceptable }, "fast-to-live"), 1);
  assert.equal(level({ ...BEST, weeksToLive: THRESHOLDS.weeksAcceptable + 1 }, "fast-to-live"), 0);
});

test("a saving needs a number before and a way to get the number after", () => {
  assert.equal(level({ ...BEST, baseline: "measured", measurableAfter: true }, "provable-saving"), 2);
  assert.equal(level({ ...BEST, baseline: "estimate", measurableAfter: true }, "provable-saving"), 1);
  assert.equal(level({ ...BEST, baseline: "measured", measurableAfter: false }, "provable-saving"), 1);
  assert.equal(level({ ...BEST, baseline: "estimate", measurableAfter: false }, "provable-saving"), 0);
  assert.equal(level({ ...BEST, baseline: "none", measurableAfter: true }, "provable-saving"), 0);
});

test("each warning sign has exactly one cause", () => {
  assert.deepEqual(smells({ ...BEST, alreadyDone: true }).map((s) => s.id), ["duplicate"]);
  assert.deepEqual(smells({ ...BEST, oldWayStays: true }).map((s) => s.id), ["optional"]);
  assert.deepEqual(smells({ ...BEST, approval: "unowned" }).map((s) => s.id), ["gated"]);
  assert.deepEqual(smells({ ...BEST, runsPerWeek: 0.5 }).map((s) => s.id), ["one-off"]);
  assert.deepEqual(smells({ ...BEST, singleVendor: true }).map((s) => s.id), ["vendor-locked"]);
});

test("an approval with a named approver is not a warning sign", () => {
  assert.deepEqual(smells({ ...BEST, approval: "named-approver" }), []);
});

test("one warning sign outranks a perfect score", () => {
  const card = score({ ...BEST, singleVendor: true });
  assert.equal(card.total, 10);
  assert.equal(card.decision.verdict, "not-first");
  assert.equal(card.decision.rule, "R1");
});

test("one failed test outranks a good total", () => {
  // 8 out of 10, but nobody would notice if it stopped.
  const card = score({ ...BEST, whoNotices: "nobody" });
  assert.equal(card.total, 8);
  assert.equal(card.decision.verdict, "not-first");
  assert.equal(card.decision.rule, "R2");
});

test("acceptable on every test and strong on too few is not first", () => {
  const card = score({ ...BEST, bypass: "sometimes", runsPerWeek: 20, whoNotices: "the-team", baseline: "estimate" });
  assert.equal(card.total, 6);
  assert.ok(card.criteria.every((c) => c.level > 0));
  assert.equal(card.decision.rule, "R3");
});

test("the minimum total is the boundary", () => {
  const seven = score({ ...BEST, bypass: "sometimes", runsPerWeek: 20, whoNotices: "the-team" });
  assert.equal(seven.total, THRESHOLDS.minimumTotal);
  assert.equal(seven.decision.verdict, "start-here");
});

test("each gate closes on its own answer and names its fix", () => {
  for (const [change, id] of [
    [{ access: "some" }, "access"],
    [{ access: "none" }, "access"],
    [{ benefitShown: "demo-only" }, "benefit"],
    [{ benefitShown: "no" }, "benefit"],
    [{ owner: false }, "owner"],
  ] as const) {
    const closed = gates({ ...BEST, ...change }).filter((g) => !g.open);
    assert.deepEqual(closed.map((g) => g.id), [id]);
    assert.ok(closed[0]?.fix);
    const card = score({ ...BEST, ...change });
    assert.equal(card.decision.verdict, "close-the-gates");
    assert.equal(card.decision.rule, "R4");
  }
});

test("open gates cannot rescue a workflow that failed earlier", () => {
  const card = score({ ...BEST, oldWayStays: true });
  assert.ok(card.gates.every((g) => g.open));
  assert.equal(card.decision.verdict, "not-first");
});

test("closed gates are not mentioned until a workflow has earned it", () => {
  const card = score({ ...BEST, ...WORST_GATES, alreadyDone: true });
  assert.equal(card.decision.rule, "R1");
  assert.ok(!card.decision.summary.includes("gate"));
});

test("every decision says what to do next", () => {
  const cases: Answers[] = [
    BEST,
    { ...BEST, ...WORST_GATES },
    { ...BEST, runsPerWeek: 0.02 },
    { ...BEST, weeksToLive: 20 },
    { ...BEST, bypass: "sometimes", runsPerWeek: 20, whoNotices: "the-team", baseline: "estimate" },
  ];
  for (const a of cases) {
    const d = score(a).decision;
    assert.ok(d.next.length > 0);
    assert.ok(d.next.every((n) => n.trim().length > 0));
    assert.ok(d.summary.length > 0);
  }
});

test("the rule table ends in a rule that always matches", () => {
  const last = RULES[RULES.length - 1];
  assert.equal(last?.id, "R5");
  assert.deepEqual(RULES.map((r) => r.id), ["R1", "R2", "R3", "R4", "R5"]);
});
