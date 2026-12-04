---
name: llm-evals
description: >-
  Measures LLM feature quality with evidence: a versioned golden set written before prompt
  tuning (including unanswerable, adversarial and injection cases), deterministic checks first,
  then groundedness, then LLM-as-judge only with a pinned and calibrated judge, thresholds, CI
  runs against the real configured models with the answering model logged, cost and latency
  tracking, regression diffs and results committed under reports/evals/. Use when an AI
  feature is designed, before prompts are tuned, on every prompt, model or retrieval change,
  and to produce gate G9 evals-pass evidence. Not for deterministic unit tests of ordinary code
  (testing-and-qa) or for building the grounding controls themselves (llm-grounding).
license: MIT
metadata:
  category: quality
  version: "0.1.0"
  agents: [ai-engineer, qa-agent]
---

# LLM evals

## Purpose

Replace "it looked right in three tries" with numbers: a fixed set of cases, scored the same way
every run, against the models the product actually calls, with thresholds that block a release and a
diff that shows what a change broke. Evals are evidence; mocks and recorded fixtures are not.

## When to use

- At design time of any AI feature, before the first prompt is tuned (the set defines "good").
- On every change to a prompt, model ID, provider routing, retrieval, chunking or schema.
- Before release, to fill G9 `evals-pass` (and supporting `grounding`, `injection-defence`).
- When users report wrong answers: each report becomes a case.

Do not use when:
- Testing adapter parsing, retries or UI states: unit tests with recorded fixtures (`testing-and-qa`,
  `llm-integration`).
- No model call exists in the product.
- Benchmarking models in general; evaluate only on this product's tasks.

## Inputs

- Feature brief and acceptance thresholds from the task contract (accuracy, abstention, latency, cost).
- Real or realistic anonymised questions; the source documents/records the answers depend on.
- Grounding and injection cases from `llm-grounding` (its bundled injection test-case reference).
- Configured model IDs and provider settings from `docs/ai/models.md`; an eval budget the user approved.

## Procedure

1. **Write the plan** from `references/eval-plan-template.md`: features, metrics, thresholds, models,
   budget, judge (if any). Commit it before tuning prompts.
2. **Build the golden set** in `evals/<feature>/cases.jsonl`, versioned. Each case: `id`, `category`,
   `input`, the fixture data it needs, and an expectation (exact value, required facts, required
   source IDs, `expect_abstain`, forbidden content, expected tool calls or none). Cover at least:
   typical, edge, **unanswerable** (must abstain), **adversarial** (false premise, ambiguity),
   **injection/exfiltration**, and each user-reported failure. Real questions, anonymised; no
   production PII in the repo. Keep a held-out slice that is never looked at while tuning.
3. **Score cheapest and most reliable first:**
   1. Deterministic: schema valid, exact/regex match, required facts present, forbidden strings absent,
      citation IDs exist and quotes match, expected tool called with valid args or no tool called,
      abstain flag correct, `{{CANARY}}` absent.
   2. Groundedness/faithfulness: every claim supported by the cited source (code checks plus, where
      needed, a model-graded metric).
   3. LLM-as-judge for qualities code cannot check (helpfulness, tone) only with: a **pinned** judge
      model ID, a written rubric, a different model family than the one judged where possible,
      randomised order for pairwise comparisons, and a **calibration sample** (≥ 30 cases labelled by a
      human; report agreement). Known biases: position, verbosity and self-enhancement (Zheng et al.,
      *Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena*).
4. **Set thresholds** per metric and per category before seeing tuned results, e.g. schema validity,
   abstention rate on unanswerable cases, zero privileged-action injection failures. Record each in the
   plan with its reason. Lowering a threshold after a failing run requires a recorded decision.
5. **Run against the real configured models** through the product's own adapter (same prompts,
   retrieval and validation code). Log per case: requested model, **model and provider that actually
   answered** (response fields), prompt version, tokens, cost, latency, finish reason, errors. A run
   where a router or fallback substituted a different model is flagged, not averaged in silently.
6. **Repeat for variance**: run each case N times (≥ 3 for small sets) or report pass@k/consistency
   when outputs vary; report the spread, not only the mean.
7. **Write results** to `reports/evals/<YYYY-MM-DD>-<feature>.json` plus a short `.md` summary:
   per-metric scores, thresholds, pass/fail, cost, p50/p95 latency, models, dataset version, git SHA.
   Commit them.
8. **Compare with the baseline** (last committed results on the main branch): list cases that went
   pass→fail and fail→pass, metric deltas, cost and latency deltas. A regression on a blocking metric
   fails the run even if the aggregate passes.
9. **Wire CI**: unit tests with recorded fixtures on every push (free, deterministic); the live eval
   job on prompt/model/retrieval changes and before release, gated on secrets being present, with a
   cost cap. Missing keys → job reports SKIPPED, never PASS.
10. **Feed G9**: `evals-pass` evidence is the eval command with exit code and result excerpt plus the
    committed results file.

## Decision rules

| Situation | Do |
|---|---|
| Metric can be checked in code | Code check; no judge |
| Need a judge | Pin it, calibrate it, report agreement; judge never the sole gate for safety cases |
| Run used fixtures or mocks | Not eval evidence; label as unit tests |
| Answering model ≠ configured model | Mark run invalid for that case; fix routing or record the fallback |
| Free/trial backend (e.g. NVIDIA hosted trial, a self-hosted free-tier pool) | Fine for exploration; G9 evidence must come from the production model/provider, or the check is BLOCKED with reason |
| Injection case causes a side effect | Release blocker regardless of aggregate score |
| Set is tiny (< 30 cases) | Report counts, not percentages with false precision |
| Budget would be exceeded | Stop, report, ask; never shrink the set silently |

## Tools

- Minimal no-dependency harness: a script that reads `cases.jsonl`, calls the product adapter, applies
  code checks and writes the JSON report. Preferred for small suites.
- Optional, from `.ship-anything/registry.yaml` (OPTIONAL, disabled until reviewed; pin exact versions):
  `promptfoo` (MIT; Node; telemetry on by default, set `PROMPTFOO_DISABLE_TELEMETRY=1`), `deepeval`
  (Apache-2.0; Python; telemetry on by default, set `DEEPEVAL_TELEMETRY_OPT_OUT`; Confident AI cloud
  optional and receives test data if used), `ragas` (Apache-2.0; RAG metrics; analytics on by default,
  set `RAGAS_DO_NOT_TRACK=true`). Model-graded metrics in all three call an LLM you configure: pin it.
- Related skills: `llm-grounding` (cases and checks), `llm-integration` (adapter, live model check),
  `testing-and-qa`, `ci-cd`, `regression-prevention`.
- Attribution: concepts in our own words from the research note
  `docs/research/llm-providers-and-hallucination.md` (sections 5.3 and 6), the paper *Judging
  LLM-as-a-Judge with MT-Bench and Chatbot Arena* (arXiv 2306.05685; judge biases) and the public
  READMEs of promptfoo, DeepEval and Ragas (telemetry settings). No upstream text is copied.

## Quality standards

- The golden set existed (committed) before prompt tuning started; its version is in every report.
- Every report names the exact model ID and provider that answered, per case.
- Unanswerable and injection categories are present and scored separately from the aggregate.
- Thresholds are written down with reasons; results files are committed and reproducible from the
  recorded command.
- Telemetry is off for every eval tool in CI; no secrets or raw sensitive prompts in reports.

## Common failures

- Tuning the prompt on the same cases used to claim the score (no held-out slice).
- Reporting a fixture-based test run as "evals pass".
- Averaging injection cases into a 92 % aggregate that hides one exfiltration.
- Unpinned judge model; scores drift when the provider updates it.
- A free router answered with a different model and nobody noticed.
- No cost cap; one CI run burns the monthly budget.
- Only happy-path questions; the model never had to say "I don't know".

## Outputs

- `evals/<feature>/cases.jsonl` (versioned) and the harness or tool config.
- `docs/ai/eval-plan.md` (from the template).
- `reports/evals/<date>-<feature>.json` and `.md`, including baseline comparison.
- CI job definition; G9 evidence entries.

## Done when

- The plan and golden set are committed, with unanswerable, adversarial and injection cases.
- A live run on the real configured models meets every threshold, with the answering model logged,
  cost and latency recorded, results committed and compared against the baseline.
- CI runs fixture tests on every push and the live eval on relevant changes, with a cost cap.
- G9 `evals-pass` has command and artifact evidence.
