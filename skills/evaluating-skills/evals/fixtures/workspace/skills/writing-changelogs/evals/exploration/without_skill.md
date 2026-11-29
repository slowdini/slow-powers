## 0.4.0

### Breaking

- Renamed the planner storage key from `weeknight.plan` to `weeknight.planner.v2`.

### Added

- `RecipeCard` renders a `prepTime` field.

### Changed

- Split the `usePlanner` reducer into `plannerReducer.ts` and `plannerActions.ts`.
- Shopping list aggregation now merges entries with matching name and unit.
- Bumped vitest to 3.2.

### Fixed

- Fixed an off-by-one in `clearWeek` that skipped the last day.
