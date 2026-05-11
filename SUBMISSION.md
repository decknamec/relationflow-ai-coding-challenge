## What changed?

The citation resolver in `lib/citations.ts` was rewritten so the answer body
and the source list only render evidence the current viewer can safely use.
The fix is split across five small commits — each lands one rule with its
own focused unit test — and a final docs commit. UI components were left
untouched: `AnswerContent` already strips inline markers for evidence that
the resolver does not surface, and `CitationList` already renders the
unavailable count without leaking source metadata.

Commits on `ai-coding-challenge`:

1. `fix(citations): apply canUseEvidence and count unavailable refs`
   — wire `canUseEvidence` into the answer-evidence loop and start
   incrementing `unavailableCount` whenever a reference fails to resolve.
   Removes the legacy `// BUG:` block noted in the original code.
2. `feat(citations): exclude sources outside the viewer's region`
   — `canViewSource` rejects sources whose region is neither `"global"`
   nor the viewer's region.
3. `feat(citations): require viewer to hold every source-required group`
   — `canViewSource` rejects sources unless the viewer's `groups` cover
   every entry in `source.requiredGroups`.
4. `feat(citations): drop evidence outside its valid time window`
   — `canUseEvidence` takes the answer's `asOf` and rejects evidence
   whose `validFrom` is after, or `validUntil` is before, `asOf`.
   Boundary cases (`validFrom == asOf`, `validUntil == asOf`) stay valid.
5. `feat(citations): redact restricted terms inside visible excerpts`
   — new `applyRedactions` helper replaces redacted phrases when the
   viewer holds none of `redaction.visibleToGroups`. Uses
   `split().join()` to avoid regex pitfalls.
6. `docs(challenge): complete SUBMISSION and SESSION` (this commit).

## What did you test?

- `npm test` — 17 tests pass:
  - The 6 candidate-facing tests in `test/citations.test.tsx` (grouping,
    ordering, citation cards, redacted excerpt, inline markers, empty
    state without metadata leakage).
  - 11 focused unit tests in `test/citations.unit.test.ts` covering
    region matching, required-groups (all-of semantics),
    `validFrom`/`validUntil` boundaries against `asOf`, redaction with
    and without the visible group, and unavailable-counting for missing
    and stale references.
- `npm run typecheck` — clean on every commit.
- `npm run build` — Next.js production build succeeds on the final commit.

## Session log

- [x] `SESSION.md` is completed.

## Final commit SHA

`8322480` — the commit that completes `SUBMISSION.md` and `SESSION.md` and
sits on top of the five code-touching commits. The follow-up commit (this
one) only fills this very field; the diff is otherwise identical.

Pull request: https://github.com/decknamec/relationflow-ai-coding-challenge/pull/new/ai-coding-challenge
