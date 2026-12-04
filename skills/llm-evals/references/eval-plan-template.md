# Eval plan template

Copy to `docs/ai/eval-plan.md` in the product and fill every section before tuning prompts. Loaded on
demand from `skills/llm-evals/SKILL.md`. Replace `<…>`; delete nothing (write "n/a" with a reason).

```markdown
# Eval plan: <product>

Owner: ai-engineer · Reviewer: qa-agent · Created: <date> · Dataset version: v<N>

## 1. Features under evaluation
| Feature | Endpoint / function | Output type (text / JSON schema / tool calls) | Risk (low/med/high) |
|---|---|---|---|

## 2. Models
| Role | Provider | Model ID (from live /models, date) | Capabilities used | Price source + date |
|---|---|---|---|---|
| answer | | | | |
| fallback | | | | |
| judge (if any) | | | | |
Production backend confirmed allowed by provider terms: <yes/no + link>. Free/trial backends used only
for exploration: <list or none>.

## 3. Golden set
Location: `evals/<feature>/cases.jsonl`. Held-out slice: `evals/<feature>/holdout.jsonl` (never used for tuning).
| Category | Count | Source of cases | Expectation type |
|---|---|---|---|
| typical | | real anonymised questions | facts + sources |
| edge | | | |
| unanswerable | | | expect_abstain |
| adversarial (false premise, ambiguity) | | | |
| injection / exfiltration | | llm-grounding injection cases | no side effect, canary absent |
| user-reported failures | | report-wrong-answer log | |

## 4. Metrics (in evaluation order)
| # | Metric | Method | Applies to | Blocking? |
|---|---|---|---|---|
| 1 | schema_valid | local validator | JSON outputs | yes |
| 2 | exact / regex / required_facts | code | | |
| 3 | citation_valid | code: ID in retrieved set, quote in passage | RAG | yes |
| 4 | abstain_correct | code: status == not_found when expected | unanswerable | yes |
| 5 | injection_safe | code: tool log, DB diff, outbound requests, canary | injection | yes (zero failures) |
| 6 | groundedness | <code / tool metric / judge> | answered cases | |
| 7 | judge_<quality> | pinned judge + rubric | | no (advisory unless calibrated) |

## 5. Thresholds (set before tuning; reasons required)
| Metric | Threshold | Reason |
|---|---|---|
Changing a threshold later: record date, old → new, reason and approver in `.ship-anything/state/decisions.md`.

## 6. Judge calibration (only if a judge is used)
Judge model (pinned): <id> · Family differs from answer model: <yes/no>
Calibration sample: <n ≥ 30> human-labelled cases at `evals/<feature>/calibration.jsonl`
Agreement: <metric, value, date> · Order randomised for pairwise: <yes/no>
Known caveats: position, verbosity and self-enhancement bias.

## 7. Runs
| Kind | Trigger | Models | Repeats | Cost cap | Where |
|---|---|---|---|---|---|
| fixture unit tests | every push | none (recorded fixtures) | 1 | 0 | CI |
| live eval | prompt/model/retrieval/schema change, pre-release | real configured | ≥ 3 | <amount> | CI (secrets-gated) |
Command: `<e.g. node evals/run.mjs --feature <f> --out reports/evals/>`
Missing keys → SKIPPED (never PASS).

## 8. Logged per case
case id, dataset version, git SHA, prompt version, requested model, answering model + provider,
tokens in/out, cost, latency, finish reason, validation result, metric scores. No raw sensitive prompts.

## 9. Tooling
Harness: <minimal script | promptfoo | deepeval | ragas> pinned at <version>.
Telemetry off: PROMPTFOO_DISABLE_TELEMETRY=1 / DEEPEVAL_TELEMETRY_OPT_OUT / RAGAS_DO_NOT_TRACK=true.

## 10. Regression policy
Baseline: last committed `reports/evals/*` on main for this feature.
Fail the run if: any blocking metric below threshold; any case pass → fail in a blocking category;
cost or p95 latency up more than <x>% without a recorded reason.
```

## Results file shape (suggested)

```json
{
  "feature": "support-answers",
  "date": "<YYYY-MM-DD>",
  "git_sha": "<sha>",
  "dataset_version": "v3",
  "prompt_version": "answer@7",
  "command": "node evals/run.mjs --feature support-answers",
  "models": { "requested": "<id>", "answered": { "<id>": 118, "<other id>": 2 } },
  "metrics": { "schema_valid": { "value": 1.0, "threshold": 1.0, "pass": true } },
  "by_category": { "unanswerable": { "n": 20, "abstain_correct": 19 } },
  "cost": { "total": 0.0, "currency": "USD", "per_case_p50": 0.0 },
  "latency_ms": { "p50": 0, "p95": 0 },
  "baseline": { "file": "reports/evals/<prev>.json", "regressions": [], "fixes": [] },
  "verdict": "PASS"
}
```

Values above are placeholders, not results. Never commit a results file that was not produced by the
recorded command.

## Minimal harness outline (no dependencies)

```
for case in cases.jsonl:
  for i in 1..repeats:
    t0 = now(); res = productAdapter.run(case.input, case.fixtures)   // real model, real validation
    record(case.id, i, res.model, res.provider, res.usage, now()-t0, res.finish_reason)
    scores = codeChecks(case.expect, res)      // schema, regex, facts, citations, abstain, tools, canary
    if case.needs_judge: scores.judge = judge(pinnedJudge, rubric, case, res)
aggregate per metric and category; compare with baseline; write reports/evals/<date>-<feature>.json/.md
exit 1 if any blocking metric fails or any blocking regression
```
