# First Agent

**Where to put the first agent.**

Most teams choose their first agent by asking what would be impressive. This asks what would be used. Describe a workflow, answer thirteen questions, and get a scorecard: five tests, five warning signs, three gates, and a verdict from a rule table you can read.

It runs on the command line and as one web page. There is no model in it. Every result can be worked out by hand from the answers.

> **Version 0.1.** The thresholds are my judgement from deployment work, not something measured across many deployments. They are written in one place so you can change them.

```
npm install
npm test                       # 37 tests, no network
npm run rank -- examples       # rank the eleven worked examples
npm run score -- examples/clinic-rescheduling.json
npm run ask -- --out mine.json # answer the questions yourself
npm run dev                    # the web page on localhost:4320
```

---

## What it looks like

```
Reschedule appointments when a clinician is away
Outpatient clinic front desk

CLOSE THE GATES FIRST  (rule R4: a gate is closed)
A good first agent. Close 2 gates before building: benefit and owner.

The five tests: 9 out of 10
  ●●  Unavoidable       The work cannot get done without passing through this step.
  ●●  High velocity     It runs about 250 times a week. That is enough repetition to improve it and to miss it.
  ●●  Mission critical  A customer or a senior owner feels it within a day if this stops.
  ●●  Provable saving   Today's cost is measured and can be measured again after launch.
  ●○  Fast to live      About 3 weeks to real work. Acceptable, not quick.

Warning signs: none

The three gates
  open    Access   The agent can reach every system it needs.
  CLOSED  Benefit  The benefit has only been shown in a demo.
  CLOSED  Owner    Nobody is named as the person who decides.

Next
  1. Run it by hand on twenty real cases from last week and count what it would have saved.
  2. Name one person who decides whether it goes live and whether it stays live.
```

---

## The five tests

Each is scored 0, 1 or 2 from one or two answers. Ten is the most a workflow can get.

| Test | The question behind it | 2 | 1 | 0 |
|---|---|---|---|---|
| **Unavoidable** | Can the work get done without passing through this step? | Never | Sometimes | Usually |
| **High velocity** | How often does it happen? | 50 or more a week | 5 to 49 | Fewer than 5 |
| **Mission critical** | Who notices within a day if it stops? | A customer or a senior owner | The team | Nobody |
| **Provable saving** | Is today's cost known, and can it be measured again afterwards? | Measured, and measurable after | An estimate that can be measured after, or measured with no way to repeat it | Anything else |
| **Fast to live** | How long until it runs on real work? | 2 weeks or less | Up to 6 weeks | Longer |

Why these five. If people can go around the step, they will go around the agent. An agent that runs once a quarter never gets good, and nobody remembers it exists. If nobody senior feels it break, nobody senior will defend it. A saving with no baseline can never be shown. And the first agent has to be quick, because it buys the trust for the second.

## The five warning signs

Each is present or not. One is enough.

| Sign | It is present when | What would remove it |
|---|---|---|
| **Duplicated flow** | Something already does this job acceptably | Pick a step nothing handles well today |
| **Optional** | The old way stays open to everyone at no cost | Agree a date on which the old way closes |
| **Gated** | Every run waits for an approval nobody owns | Name the approver, or set a limit under which none is needed |
| **One-off** | It happens less than once a week | Find the frequent step inside it |
| **Vendor locked** | It only works inside one vendor's product | Choose a step whose inputs and outputs you hold |

An approval with a named approver is not a warning sign. A queue nobody owns is.

## The three gates

These are read last, and only for a workflow that has passed everything above.

| Gate | Open when |
|---|---|
| **Access** | The agent can reach every system it needs today |
| **Benefit** | The benefit has been shown on real cases, not a demo |
| **Owner** | One named person decides whether it goes live and stays live |

---

## The rule table

The decision is made in one place, `decide()` in `src/score.ts`. First match wins.

| # | When | Verdict |
|---|---|---|
| **R1** | Any warning sign is present | Not first |
| **R2** | Any one of the five tests scores zero | Not first |
| **R3** | The five tests total less than 7 out of 10 | Not first |
| **R4** | A gate is closed | Close the gates first |
| **R5** | Otherwise | Start here |

The order is the design.

- **A warning sign outranks any score.** A workflow can score ten out of ten and still be the wrong first agent if it only works inside one vendor's product.
- **One failed test outranks a good total.** Eight out of ten with a zero for "nobody would notice" is not first.
- **Gates cannot rescue anything.** They are only read once a workflow has earned it. Three open gates never turn a "not first" into a "start here".
- **Every verdict comes with what to do next,** and names the rule that fired.

A test fails if any file other than `src/score.ts` constructs a verdict.

## Ranking a shortlist

`npm run rank -- <folder>` orders a set of workflows. The verdict comes first. Ties are broken, in this order, by: fewer warning signs, higher test total, fewer closed gates, more runs a week, fewer weeks to live, then name. The order of the input never changes the result.

```
 #  Workflow                                          Tests  Signs  Gates  Verdict
 1  Check new claims for missing documents            10/10      0    3/3  START HERE (R5)
 2  Check loan applications are complete               9/10      0    3/3  START HERE (R5)
 3  Tell customers about delivery exceptions          10/10      0    2/3  CLOSE THE GATES FIRST (R4)
 4  Reschedule appointments when a clinician is away   9/10      0    1/3  CLOSE THE GATES FIRST (R4)
 5  Match supplier invoices to purchase orders         6/10      0    3/3  NOT FIRST (R2)
 6  Summarise the operations stand-ups                 5/10      0    3/3  NOT FIRST (R3)
 7  Approve small refunds                              9/10      1    3/3  NOT FIRST (R1)
 ...
Start with: Check new claims for missing documents.
```

## The worked examples

Eleven made-up workflows in `examples/`, one file each. Between them every rule fires, every warning sign appears and every gate is closed at least once. The tests enforce that, so the examples cannot drift from the rules.

| Example | Verdict | Why |
|---|---|---|
| `claims-missing-documents` | Start here | Unavoidable, 600 a week, measured, two weeks |
| `loan-application-completeness` | Start here | Nine out of ten; the approval has a named approver |
| `delivery-exception-updates` | Close the gates | Ten out of ten, but one system is out of reach |
| `clinic-rescheduling` | Close the gates | Shown only in a demo, and nobody decides |
| `supplier-invoice-matching` | Not first (R2) | Ten weeks to live |
| `weekly-ops-summary` | Not first (R3) | Fine everywhere, strong nowhere |
| `refunds-under-limit` | Not first (R1) | Nine out of ten, behind an approval nobody owns |
| `crm-email-drafts` | Not first (R1) | Lives inside one vendor's product |
| `hr-policy-questions` | Not first (R1) | The intranet search already does it |
| `sales-call-notes` | Not first (R1) | The old way stays open |
| `annual-fraud-report` | Not first (R1) | Once a year |

## Your own workflow

A workflow is a small JSON file:

```json
{
  "id": "claims-missing-documents",
  "name": "Check new claims for missing documents",
  "team": "Insurance claims",
  "description": "Every new claim is checked against the list of documents its type needs.",
  "answers": {
    "bypass": "never",
    "runsPerWeek": 600,
    "whoNotices": "senior-or-customer",
    "baseline": "measured",
    "measurableAfter": true,
    "weeksToLive": 2,
    "alreadyDone": false,
    "oldWayStays": false,
    "approval": "none",
    "singleVendor": false,
    "access": "all",
    "benefitShown": "real-cases",
    "owner": true
  }
}
```

`npm run ask` asks the questions and writes the file for you. A file with a wrong or missing answer is refused, with every problem listed.

## The web page

`web/index.html` is the same scorecard in a browser, with a shortlist that ranks as you add to it and downloads as JSON. It is a static page: no account, no network requests, nothing stored.

The page runs the same rules as the command line. `web/lib/` is generated from `src/` by `npm run build:web`, which strips the types and changes nothing else. A test fails if the two are out of step.

## Layout

```
src/types.ts       the vocabulary
src/questions.ts   the thirteen questions, read by the command line and the page
src/score.ts       the tests, the signs, the gates and the rule table
src/rank.ts        the order of a shortlist
src/parse.ts       validation
src/render.ts      plain-text output
src/cli.ts         score, rank, ask, questions
examples/          eleven worked examples
web/               the page, its generated library and a local server
test/              thresholds, rule order, examples, and the boundaries above
```

No runtime dependencies. Node 22.18 or later runs the TypeScript directly.

## Limits

1. **The answers are self-reported.** The scorecard cannot tell whether "600 a week" is true. Count from last month's records.
2. **The thresholds are judgement.** Fifty a week, six weeks and seven out of ten are where I draw the lines. They sit in `THRESHOLDS` at the top of `src/score.ts`.
3. **It ranks, it does not price.** There is no estimate of money saved. That needs the baseline this scorecard asks you to measure.
4. **It says nothing about risk.** A workflow can pass every test and still be one where a wrong answer hurts someone. Decide separately what the agent may do alone and what it hands to a person.
5. **It is about the first agent.** Several of the rules loosen once a team has one agent running and trusted. A quarterly job can be a good fifth agent.

## Licence

MIT.
