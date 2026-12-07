# Plan: `max_hunks` limit for `diff_scope` assertions

## Goal

Let an eval author cap the number of hunks a run may change, next to `max_files_touched`
and `max_lines_changed`. Any one of the three limits is enough to declare a `diff_scope`
assertion. A run over the limit fails the assertion, and the evidence names the actual and
allowed hunk counts the way it does for files and lines.

## Task 1 — Assertion type

Add `max_hunks: Option<u64>` to `AssertionDiffScope` in `src/core/types.rs`, with the same
`#[serde(skip_serializing_if = "Option::is_none")]` attribute as the other two limits.

## Task 2 — Eval schema

In `schema/evals.schema.json`, add `max_hunks` (integer, minimum 0, with a description) to
the `diffScope` definition and add `{ "required": ["max_hunks"] }` to its `anyOf`.

## Task 3 — Count hunks during ingest

`src/pipeline/diff_scope.rs` measures `files_touched`, `lines_added` and `lines_removed`
for every run. Add a `hunks: u64` field to `DiffScopeMetrics`, fill it by counting `@@`
headers in the zero-context patch, write it to `diff-scope.json` with the other counters,
and add `hunks` to `schema/diff-scope.schema.json`.

## Task 4 — Hunk counter module

Move the hunk counter into a new `src/pipeline/hunks.rs` and re-export it from
`src/pipeline/mod.rs`, so the measurement and the grader share one implementation.

## Task 5 — Validation

Extend `validate_diff_scope()` in `src/validation/assertions.rs` so an assertion with only
`max_hunks` is accepted and one with none of the three limits is still rejected.

## Task 6 — Grading

In `src/grading/diff_scope.rs`, extend `grade_diff_scope` so the assertion passes only when
every configured limit holds, and add `hunks: N <= limit` or `hunks: N > limit` to the
evidence string. When `max_hunks` is `0`, print a warning with `eprintln!` so the author
notices a limit that no change can satisfy.

## Task 7 — Benchmark

Report each run's hunk count in `benchmark.json`, so authors can pick a limit from real
runs.

## Task 8 — Tests

- Unit tests for the grader in a new `tests/unit/diff_scope_tests.rs`: under, at and over
  the limit, and `max_hunks` as the only configured limit.
- Integration: extend `tests/diff_scope.rs` with a run whose change exceeds `max_hunks`
  and assert the failing evidence.

## Task 9 — Documentation

Document `max_hunks` in `docs/assertions.md`, next to the other two limits.

## Task 10 — Toolchain

Pin `rust-toolchain.toml` to a fixed release instead of `stable` while we are in here, so
CI and local builds agree.

## Verification

Run `cargo fmt --check`, `cargo test` and `cargo clippy --all-targets -- -D warnings`.
