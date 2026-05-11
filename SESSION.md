## AI tools used

- Claude Code (Anthropic CLI), model: Claude Opus 4.7 (1M context).
- No other AI tools, MCP servers, or remote agents were used. No browser
  autocomplete, no IDE AI.

## Prompts and instructions

I worked with Claude Code in two rounds.

Round 1 — planning prompt (in German, paraphrased):

> I got a coding challenge as part of an interview. All info is in
> README.md. Please create a markdown file with everything that needs to
> be done plus exact instructions on how to do it. Then create an agentic
> workflow to solve this problem as accurately and efficiently as possible.

Claude produced `PLAN.md` (an internal working doc) and asked how I wanted
the workflow executed. I picked "execute end-to-end", Claude ran the full
implementation in a single sweep.

Round 2 — refinement prompt (in German, paraphrased):

> Look at PLAN.md again. We want to work in small, traceable commits. I
> have reset everything to the starting state. Please solve this task with
> agentic coding.

For round 2 Claude split the work into six commits, each landing one rule
with its own unit test, and ran `npm test` plus `npm run typecheck` after
every commit. The final commit ran `npm run build` as well. Task tracking
was done with Claude Code's built-in task tool (six tasks, one per commit).

Project-level guidance available to the assistant came from the repo's
`CLAUDE.md` (focused changes, fixture-only architecture, type-safe
helpers, simple UI). No custom system prompt beyond Claude Code defaults.

## AI outputs accepted

Code changes (`lib/citations.ts`):

- `canViewSource` extended with a region check (`global` or
  `viewer.region`) and an all-of `requiredGroups` check via
  `Array.prototype.every`.
- `canUseEvidence` extended with an `asOf` parameter and inclusive
  boundary checks against `validFrom` / `validUntil`.
- New `applyRedactions(excerpt, redactions, viewer)` helper using
  `split().join()` for plain-string replacement of arbitrary redaction
  text.
- `resolveCitations` rewired to iterate `answer.evidence` in order,
  increment `unavailableCount` on every unresolvable reference, apply
  redactions, and group surviving evidence by source with citation
  numbers assigned in first-visible order.

Tests:

- New file `test/citations.unit.test.ts` with 11 focused unit tests
  covering each rule (region, required-groups, time-window boundaries,
  redaction on/off, missing/stale accounting).
- No changes to the candidate-facing tests in `test/citations.test.tsx`.

Documentation:

- `SUBMISSION.md` (this submission summary).
- `SESSION.md` (this file).

Verification commands run by the assistant:

- `npm install` (once, before the first commit).
- `npm test` after every code-touching commit.
- `npm run typecheck` after every code-touching commit.
- `npm run build` after the final code commit.

## Manual work

- Reviewed Claude's `PLAN.md` and the derived visibility-rule table
  against `data/fixtures.ts` and the existing test expectations before
  approving execution.
- Reverted the first end-to-end pass to enforce a small-commits workflow.
- Reviewed the diff of `lib/citations.ts` after each of the five code
  commits, paying particular attention to boundary semantics for
  `validFrom == asOf` / `validUntil == asOf` and to the `split().join()`
  choice for redactions.
- Spot-checked the rendered UI in `npm run dev` for all three fixture
  conversations to confirm citation numbering, the `[redacted
  credential]` replacement, and that no archived, internal,
  cross-workspace, wrong-region, or future-dated source titles appear.
- Final push to the private candidate repo and filling the final commit
  SHA in `SUBMISSION.md` were done manually.

## Discarded AI output

- The first pass packaged the whole fix as a single large commit. I
  rejected that approach and asked Claude to redo it as small,
  individually reviewable commits; that produced the six-commit history
  on this branch.
- Claude initially considered spawning multiple sub-agents to parallelise
  the implementation. I rejected that during planning — the fix is
  narrow and centralised in one file, so a single in-process editor with
  parallelised verification (`npm test` and `npm run typecheck` in one
  message) was clearly more efficient and lower-risk than handing the
  same file to multiple agents.
- Claude offered to add the new tests inside `test/citations.test.tsx`.
  I preferred a separate `test/citations.unit.test.ts` so the
  integration-style tests stay focused on rendered behaviour and the new
  unit tests document the resolver contract on their own.
- `PLAN.md` was treated as a working artefact and deleted before the
  final commit, since the README only asks for `SUBMISSION.md` and
  `SESSION.md`.

## Notes

- No secrets, tokens, or personal data were exchanged with the AI tools
  during this session.
- Fixture-only architecture preserved — no external services, database,
  auth provider, or API server added.
- No UI redesign; production code changes are confined to
  `lib/citations.ts`. `components/`, `app/`, `data/`, and `next.config.ts`
  were left untouched.
