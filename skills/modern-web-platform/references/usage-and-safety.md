# Modern Web Guidance: usage and safety notes

Pinned version: **1.0.3** (npm, published 2026-11-30; upstream commit 9eb7c28). Requires Node 22 or later. Keep this number identical to
`pin` in the `modern-web-guidance` entry of `.ship-anything/registry.yaml` (the content validator checks it).

## Command cheat sheet

```sh
export DISABLE_TELEMETRY=1                                  # put it in the shell profile, and also prefix commands
npx -y modern-web-guidance@1.0.3 search "anchor positioned tooltip"   # JSON: [{ id, description }]
npx -y modern-web-guidance@1.0.3 retrieve "<id>[,<id>...]"            # full guide text
npx -y modern-web-guidance@1.0.3 list                                 # every guide id (use once, for broad audits)
npx -y modern-web-guidance@1.0.3 legacy-scan <path> --json            # modernisation requests only
```

- Prefer `pnpx` (without `-y`) when pnpm is installed. On Windows use `npx.cmd`.
- Permission allowlist: `npx -y modern-web-guidance@1.0.3 *` and nothing broader.
- Read-only home directory: set `NPM_CONFIG_CACHE=/tmp/npm-cache`. Offline after the first fetch: add `--offline`.
- Do **not** run `modern-web-guidance install`, `update` or `remove`: they shell out to `npx skills` and edit agent configuration.

## Good and bad queries

| Task | Query | Why |
|---|---|---|
| Close a modal on outside click | `light dismiss dialog` | one capability, platform noun |
| "Confirm before deleting" | `confirmation modal dialog` | the implied UI primitive, not the domain intent |
| Table that works on phones | `responsive data table` | single pattern |
| Tooltips attached to buttons | `anchor positioned tooltip` | names the feature |
| Dark theme plus tables | two searches: `dark mode color scheme`, `responsive data table` | never compound |
| (bad) `dialog` | too terse | returns noise |
| (bad) `close React settings modal on outside click` | framework and app nouns | misses the guide |

## What the review found (2026-12-06)

Method: `npm pack modern-web-guidance@1.0.3` (download only, nothing installed or executed), package inspection, reading the
readable CLI source, then running the CLI with the **network denied by an OS sandbox** (`sandbox-exec` with `(deny network*)`;
a `curl` inside it failed, so the block was real).

| Check | Result |
|---|---|
| Dependencies / lifecycle scripts | none / none |
| Package | 285 files, 16.9 MB unpacked: 214 guides (2.4 MB), `modern-web.mjs` (46 KB), minified `search.mjs` (7 KB), `legacy-scan.mjs` (5.1 MB bundle) |
| Works offline | yes: `search "light dismiss dialog"` returned ten ranked guide ids with the network blocked |
| `retrieve light-dismiss-a-dialog` | 4.3 KB guide with an implementation, attribute table and example (`closedby="any"`) |
| `legacy-scan` on a real project | scanned a React/Vite benchmark product offline: 1 verified-able finding (`dark-mode`: colours overridden inside `prefers-color-scheme: dark` without `color-scheme: light dark`), with a `keepWhen` / `dropWhen` rubric |
| Telemetry | on by default; sends command type, OS, tool and skill version, agent name, bucketed latency, success, **and the agent-written search queries and retrieved guide ids** (README states raw prompts are not collected). `DISABLE_TELEMETRY=1` or `true` makes the logger return before it starts its background process (read in `clearcut-logger`) |
| Install wizard | spawns `npx skills ...`; avoid |
| Not audited | the minified `search.mjs` and the `legacy-scan.mjs` bundle (executed only against local files, offline) |
| Licences | code Apache-2.0; guide text CC-BY-4.0 (credit it if quoted) |

## Upgrading the pin

1. Read the upstream release notes and the diff of `modern-web.mjs` (published tarball, via `npm pack`).
2. Re-run the offline checks above with the new version.
3. Change the version here, in `SKILL.md`, and in the registry entry's `pin` in one commit. `npm run check` fails if they disagree.

## Browser-support policy lines (examples)

`Browser support: Baseline widely available (default)`, `Browser support: Safari 17.4+ and evergreen Chrome, Firefox, Edge`,
`Browser support: allow Newly available features if feature-detected, custom fallback code under 20 lines, no external dependencies`,
`Browser support: no polyfills; use a lightweight custom fallback or redesign`.
