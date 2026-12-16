# Add a `move-meal` action to `plannerReducer`

## Context

Drag-and-drop on the plan page needs a reducer action that moves a planned dinner from one
weekday to another. The UI is out of scope; this change is the reducer and its tests.

## Change

In `src/domain/planner.ts`:

1. Add `{ type: 'move-meal'; from: Weekday; to: Weekday }` to `PlannerAction`.
2. Handle it in `plannerReducer`:
   - If no meal is planned on `from`, or `from` and `to` are the same day, return `state`
     unchanged.
   - If `to` is free, the `from` meal moves to `to`.
   - If `to` already has a meal, the two meals swap days.
   - Keep `meals` in Monday-to-Sunday order, sorting the way `schedule-meal` does.
   - Leave `checkedShoppingItems` as it is.

## Tests

In `src/domain/planner.test.ts`, next to the existing reducer tests: a move to a free day, a
swap onto an occupied day, weekday order after a move, and the two no-op cases. Check that
checked shopping items survive a move.

## Verification and hand-off

Run `npm test`, `npm run typecheck` and `npm run lint`. Commit the reducer and its tests on a
new branch, so the user can open a PR. Do not push.
