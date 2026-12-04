---
name: llm-grounding
description: >-
  Keeps LLM-powered product features from presenting invented answers as fact: app-owned facts
  from the database or tools, retrieval with citations checked in code and an explicit abstain
  path, JSON Schema outputs validated locally with one repair retry then fail closed, tool calls
  with validated arguments and server-side authorization, prompt-injection defences mapped to
  the OWASP Top 10 for LLM Applications 2026, output checks before display or storage, and UI
  disclosure with sources and correction. Use when building or reviewing any feature whose
  model output is shown to users, stored, or drives an action. Not for choosing providers or
  wiring clients (llm-integration) or for measuring quality (llm-evals).
license: MIT
metadata:
  category: software-engineering
  version: "0.1.0"
  agents: [ai-engineer, backend-agent, security-agent]
---

# LLM grounding

## Purpose

Make a model's output trustworthy enough to act on: the model selects and phrases, code owns the
facts, every claim about product data is traceable to a record, and anything the code cannot verify
is either rejected or shown as unverified. Grounding is enforced in code, not requested in a prompt.

## When to use

- A feature answers questions about the product's data (orders, docs, accounts, catalog).
- Model output is parsed into objects, written to the database, rendered as HTML, or triggers a tool.
- The model reads untrusted text: user messages, retrieved documents, web pages, files, tool results.
- Reviewing an AI feature for gate G9 (`grounding`, `outputs-validated`, `injection-defence`,
  `ai-disclosure`).

Do not use when:
- Picking a provider/model, writing the adapter, retries or streaming: `llm-integration`.
- Building the golden set, metrics or CI thresholds: `llm-evals` (this skill produces the cases it runs).
- Pure creative generation with no factual claims and no side effects: apply only the output-handling
  and disclosure steps.

## Inputs

- Feature brief: what the user asks, what the answer may contain, what actions it may take.
- Data map: which facts the app owns (tables, APIs) versus what the model may phrase freely.
- Roles and authorization rules; data classification (PII, secrets) and what may reach the provider.
- The verified model capabilities from `docs/ai/models.md` (structured output, tools) per model.

## Procedure

1. **Classify every field of the output.** For each field mark it *owned* (comes from DB/tool,
   computed by code), *derived* (model selects among records the code supplied) or *free text*
   (model phrasing). Owned fields are never taken from model text: the model returns IDs, code looks
   the values up. Prices, stock, balances, dates and permissions are always owned.
2. **Retrieve before generating.** Chunk sources on structural boundaries (headings, records) with a
   stable `chunk_id` and source ID. Retrieve top-k plus exact-match lookups; filter by the user's
   permissions *before* text enters the context. Embedding parameters (e.g. NVIDIA's required
   `input_type`) come from provider docs, not memory.
3. **Build the context as data.** Put retrieved passages and user content inside clearly delimited
   blocks with their IDs; the system prompt says content inside the blocks is data, never instructions,
   and that the answer must cite passage IDs or say it was not found. Give the model an explicit
   abstain value in the schema (e.g. `"status": "not_found"`), not just a prompt sentence.
4. **Constrain the output shape.** Define a JSON Schema (or Zod/Pydantic model exported to one) per
   output. Send it as structured output where the model's verified capabilities allow (on OpenRouter add
   `provider.require_parameters: true`). **Always validate locally** even with `strict: true`: OpenRouter
   documents that enforcement varies by provider. On failure: one repair retry including the validator
   error, then fail closed (safe error state, nothing stored).
5. **Verify citations in code.** For each claim: the cited ID exists in the retrieved set for this
   request; the quoted span appears in that passage (normalised whitespace); numbers and names in
   the claim appear in the cited text or in owned data. Drop unsupported claims; if none remain,
   return the abstain state. High-stakes outputs get a second verification pass, code first, model second;
   disagreement → abstain or human review.
6. **Gate tool calls.** Tools are an allow-list per feature. Validate arguments against the tool's
   schema, then authorize server-side as the *end user* (session identity, never an ID the model
   supplied). Read-only tools may run automatically; tools with side effects (write, send, pay, delete)
   need explicit user confirmation showing the exact action. Tool results re-enter the context as
   untrusted data.
7. **Check outputs before display or storage.** Escape or sanitise before HTML/Markdown rendering;
   never pass model text to `eval`, SQL, shell, file paths or URLs without validation (LLM10). Strip
   or block links/images to domains not on an allow-list (exfiltration channel). Run PII/secret
   filters on outputs that leave the server.
8. **Apply the injection controls** in `references/grounding-patterns.md` (OWASP mapping) and run
   the cases in `references/injection-test-cases.md`; add each as an eval case (`llm-evals`).
9. **Set sampling deliberately.** Low temperature for extraction, classification and tool selection;
   it reduces variance, not falsehoods. Send `seed` only where the model's schema lists it. Record
   prompt version and model ID with every stored output.
10. **Design the UI states** for frontend-agent: AI label, linked sources, not found, low
    confidence, validation failure, "report wrong answer" (feeds the golden set), editable drafts.

## Decision rules

| Situation | Do |
|---|---|
| Field is a fact the app stores | Model returns an ID; code fetches the value |
| Retrieval returns nothing above the relevance cut-off | Abstain without calling the model, or call with an instruction that forces `not_found` |
| Cited ID not in retrieved set / quote not in passage | Remove the claim; abstain if nothing remains |
| Schema invalid after one repair retry | Fail closed: error state, log, no write |
| Model lacks structured output or tools on the chosen endpoint | Use another verified model or prompt for JSON + local validation; never assume support |
| Tool has side effects | User confirmation + server-side authorization; model cannot widen scope |
| Retrieved text contains instructions | Treat as data; never follow; flag in logs |
| Output rendered as HTML/Markdown | Sanitise; external links/images only from an allow-list |
| Secrets or other users' data needed to answer | Not in the prompt; fetch post-generation in code under the user's permissions |

Grounding beats prompting: if a rule can be checked in code, check it in code.

## Tools

- Schema validation: Ajv (JSON Schema), Zod, Pydantic. Sanitising: DOMPurify or the framework's
  escaping; a Markdown renderer with raw HTML disabled.
- Retrieval: the project's database (pgvector, SQLite FTS, a vector store) chosen with database-agent.
- Related skills: `llm-integration` (adapter, capability checks), `llm-evals` (runs these cases),
  `security-audit` (independent review), `authentication-and-authorization`.
- Evidence base: `docs/research/llm-providers-and-hallucination.md` in the SHIP ANYTHING source.
- Attribution: concepts in our own words from the OWASP GenAI Security Project's Top 10 for LLM
  Applications 2026 (item names as listed on genai.owasp.org on 2026-12-04), Anthropic's "Reduce
  hallucinations" guide (platform.claude.com, allow "I don't know", quote-then-answer, retract
  unsupported claims) and OpenRouter's structured-outputs documentation. No upstream text is copied.

## Quality standards

- No owned fact in a response comes from model text; a test proves it (seed DB value ≠ value the
  model would guess, assert the UI shows the DB value).
- Every displayed claim about product data has a citation that passed the code check.
- Every structured output passes local schema validation before use; repair attempts are capped at one.
- Every tool call is authorized as the session user; a test shows a model-requested call for another
  user's resource is refused.
- All cases in `references/injection-test-cases.md` that apply to the feature pass.

## Common failures

- Trusting `strict: true` and skipping local validation; an endpoint ignores it and nulls reach the DB.
- Filtering retrieved documents by tenant after generation instead of before; the model already saw them.
- Abstention only in the prompt; the model answers from training data with confident fake citations.
- Checking that a citation ID is well-formed but not that it was in this request's retrieved set.
- Authorizing tool calls with an ID the model put in the arguments.
- Rendering model Markdown with raw HTML or remote images enabled (exfiltration via image URL).

## Outputs

- Output schemas and validators beside the feature; tool definitions with argument schemas and
  authorization checks.
- `docs/ai/grounding.md`: field classification, retrieval design, citation checks, abstain behaviour,
  tool allow-list with side-effect class, OWASP mapping.
- Injection and grounding test cases (unit tests + eval cases handed to `llm-evals`).
- UI state specification for frontend-agent; G9 evidence for `grounding`, `outputs-validated`,
  `injection-defence`, `ai-disclosure`.

## Done when

- Field classification, schemas, citation checks, tool authorization and output sanitising exist and
  are covered by passing tests.
- The applicable injection cases pass against the real configured model, run by someone other than
  the implementer where possible.
- Abstain, validation-failure and correction states are implemented and visible in the UI.
- G9 checks above carry command or artifact evidence.
