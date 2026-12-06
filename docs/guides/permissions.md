# Permissions: what to allow so SHIP ANYTHING runs smoothly

SHIP ANYTHING never edits your agent's permission settings and installs no hooks. Everything below is something *you* may
choose to allow so the agent isn't interrupted for safe, documented commands. Run `npx ship-anything doctor` first: it lists what
is missing and how to fix it.

## What needs permission, and why

| Command (exact prefix) | What it does | Needs network? |
|---|---|---|
| `npx -y modern-web-guidance@<pin> search\|retrieve\|list\|legacy-scan` (always with `DISABLE_TELEMETRY=1`) | Looks up current web-platform guides before UI code is written (skill `modern-web-platform`). Pinned to the reviewed version in the registry; works offline once cached | first run only |
| `npx ship-anything route\|doctor\|validate\|gates` | Reads the project; prints advice and verdicts. `gates --rerun` re-executes recorded test commands, so leave that one on a prompt | no |
| `npx ship-anything refs search\|show\|list\|validate\|brief\|lint-brief` | Reference library: metadata search and the project's reference brief | no |
| `npx ship-anything refs inspect <url>` | Opens a **public** page in a real browser (robots.txt enforced, never logs in, output kept in the gitignored cache) | yes, to that site |
| `npm run check`, `npm test` (in your project) | Your project's own checks | no |

The pinned version is in `.ship-anything/registry.yaml` (`modern-web-guidance` → `pin`). Allow that exact version, so a new version
can't run until it has been reviewed (`docs/guides/releasing.md`).

## Claude Code

Put narrow rules in `.claude/settings.local.json` (personal, not committed) or `.claude/settings.json` (shared with your team):

```json
{
  "permissions": {
    "allow": [
      "Bash(DISABLE_TELEMETRY=1 npx -y modern-web-guidance@1.0.3 *)",
      "Bash(npx -y modern-web-guidance@1.0.3 *)",
      "Bash(npx ship-anything route *)",
      "Bash(npx ship-anything doctor *)",
      "Bash(npx ship-anything validate *)",
      "Bash(npx ship-anything refs search *)",
      "Bash(npx ship-anything refs show *)",
      "Bash(npx ship-anything refs list *)",
      "Bash(npx ship-anything refs validate *)",
      "Bash(npx ship-anything refs brief *)",
      "Bash(npx ship-anything refs lint-brief *)",
      "Bash(npx ship-anything gates)",
      "Bash(npx ship-anything gates --json)"
    ]
  }
}
```

Replace `1.0.3` if the registry pin has moved. In a sandboxed or approval-gated session, also allow outbound network access for the
**first** `modern-web-guidance` run (afterwards `npx --offline` works from the npm cache), and set `NPM_CONFIG_CACHE=/tmp/npm-cache`
if your home directory is read-only.

## Codex, OpenCode, Cursor, Gemini CLI

Each has its own allowlist or approval policy. Grant the same **exact command prefixes** from the table, never a bare `npx *`, and
give the first `modern-web-guidance` run network access. Check your agent's current permission documentation for the file format;
SHIP ANYTHING does not generate those files, so nothing here depends on an unverified config key.

## Also worth doing once

- `export DISABLE_TELEMETRY=1` in your shell profile. The skill prefixes every command with it, but without it any direct use of the tool sends
  agent-written search queries to Google.
- For `refs inspect` and end-to-end tests: Playwright and a Chromium build (`npm i -D playwright && npx playwright install chromium`).
- Node 22 or newer for `modern-web-guidance` (SHIP ANYTHING itself needs Node 20). On older Node the skill falls back to MDN and web.dev.

## Never allow without a human decision

`npm publish`, `git push`, `rm`, bare `npx *`, `modern-web-guidance install` (an interactive wizard that edits agent configuration),
`gates --rerun` (runs your recorded commands), and anything that touches credentials or production. These stay behind a prompt
(see the authorization policy in `.ship-anything/policies/authorization.md`).
