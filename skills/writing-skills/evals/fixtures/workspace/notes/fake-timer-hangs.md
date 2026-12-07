# Fake-timer hangs: session notes, 18 Nov

Priya and I lost most of Tuesday afternoon to `ShoppingListPage.test.tsx` hanging on CI
after PR #412 switched the debounce tests to fake timers. Writing this down because it is
the third repo where I have watched this happen (Larder in August, Pantry in October) and
each time we re-derived the same thing from scratch.

## What happened

- 14:10. The test times out at 5000 ms on CI and passes locally about half the time.
  Priya's first guess was the debounce constant. We bumped the test timeout to 20 s and it
  still hung, so it was not slow, it was stuck.
- 14:40. Tried `vi.runAllTimers()` after the click. Vitest aborted with "Aborting after
  running 10000 timers, assuming an infinite loop!". That turned out to be the autosave
  interval re-arming itself: a red herring for the original hang, but a real second
  problem.
- 15:20. Priya noticed `await user.type(...)` never returned. user-event waits between
  keystrokes with a `setTimeout`, which we had just faked, so the await was waiting on a
  timer only we could advance, and we could not advance it because we were stuck on the
  await.
- 15:45. Passing `advanceTimers` to `userEvent.setup` fixed the `type()` hang. Then the
  assertion after the debounce failed, because `vi.advanceTimersByTime(300)` fired the
  debounce timer but the promise chain behind it had not run yet. Switching to
  `await vi.advanceTimersByTimeAsync(300)` fixed that.
- 16:30. Green locally, then `RecipesPage.test.tsx` started hanging on CI. We never
  restored real timers, so the fake clock leaked into the next file in the same worker.
- 17:05. Done. Three separate causes stacked on top of each other.

## The actual method

Looking back, this is the order we should have asked the questions in. Cheapest first, and
each one rules out a whole class of cause:

1. **Is it stuck or slow?** Raise the test timeout once. If it still fails at the bigger
   timeout, it is stuck. Do not raise it again.
2. **Is anything pending on the fake clock?** Log the pending timer count right before the
   line that hangs. Zero pending timers means it is not a timer problem at all: something
   awaits a promise nobody resolves, usually an unmocked request. Stop here and go look
   for that instead.
3. **Is the test awaiting something that needs the clock?** If the hung line is an `await`
   on a helper that waits internally (user-event, `waitFor`, a retry helper, a `sleep`),
   it is a deadlock: the helper waits for a timer, the timer waits for you, and you wait
   for the helper. Give the helper a way to advance the clock, or advance the clock
   concurrently instead of after the await.
4. **Are promise callbacks between timers being starved?** The synchronous advance
   functions run timer callbacks but not the promise continuations between them. If the
   code under test awaits anything inside a timer callback, use the async advance
   functions.
5. **Does a timer re-arm itself?** Intervals and polling loops never run out, so "run all
   timers" never returns. Advance by a fixed amount, or run only the timers that are
   pending right now.
6. **Always: restore real timers after each test.** A leaked fake clock shows up as a hang
   in a different file, which sends you looking in the wrong place.

Questions 3 to 5 are the non-obvious part. Every single time, we fixed one and assumed we
were done.

## How we worked (things that helped)

- Had Claude put the six questions into TodoWrite before touching the test, so it could
  not declare victory after fixing the first cause. Before we did that, it stopped after
  question 3 twice.
- For the leak in question 6 we used the Task tool to send a subagent off to bisect which
  earlier test file left the fake clock installed, while we kept going on the main file.
- Used the Grep tool for `useFakeTimers` across the test directory to find every file that
  fakes the clock without restoring it.
- Priya wants the agent to check with us (AskUserQuestion) before it deletes or skips a
  test it cannot fix.

## Examples

### Vitest (what we fixed in Weeknight)

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.runOnlyPendingTimers()
  vi.useRealTimers() // question 6: do not leak the fake clock into the next file
})

it('saves the note after the debounce', async () => {
  // question 3: user-event waits internally, so hand it the clock
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  render(<ShoppingListPage />)

  await user.type(screen.getByLabelText('Note'), 'oat milk')
  // question 4: the save runs in a promise chain behind the debounce timer
  await vi.advanceTimersByTimeAsync(300)

  expect(screen.getByText('Saved')).toBeInTheDocument()
})
```

### Jest (Larder)

```js
beforeEach(() => jest.useFakeTimers())

afterEach(() => {
  jest.runOnlyPendingTimers()
  jest.useRealTimers()
})

test('retries the sync after a failure', async () => {
  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
  render(<SyncButton />)

  await user.click(screen.getByRole('button', { name: 'Sync' }))
  await jest.advanceTimersByTimeAsync(1000)

  expect(screen.getByText('Synced')).toBeInTheDocument()
})
```

### Sinon fake timers (Pantry's Mocha suite)

```js
let clock

beforeEach(() => {
  clock = sinon.useFakeTimers()
})

afterEach(() => {
  clock.restore()
})

it('expires the reservation after 30 seconds', async () => {
  const pending = reserve(item) // starts a timer internally
  console.log(clock.countTimers()) // question 2
  await clock.tickAsync(30_000) // the async tick runs promise callbacks too
  await pending

  expect(item.reserved).to.equal(false)
})
```

## Symptom lookup

Everything we saw across the three repos, and which question it points at.

| Runner          | What you see                                                                       | Usually means                                        | Question |
| --------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------- | -------- |
| Vitest          | `Test timed out in 5000ms.` on a line that awaits user-event                       | Helper waits on the faked clock                      | 3        |
| Vitest          | `Test timed out in 5000ms.` on a plain `await fetchSomething()`                    | Promise nobody resolves; zero pending timers         | 2        |
| Vitest          | `Aborting after running 10000 timers, assuming an infinite loop!`                  | An interval or polling loop re-arms itself           | 5        |
| Vitest          | `Hook timed out in 10000ms.` in `afterEach`                                        | Cleanup awaits something that needs the clock        | 3        |
| Vitest          | Assertion fails right after `advanceTimersByTime`, passes with a longer advance    | Promise continuations have not run                   | 4        |
| Vitest          | A different file hangs, only in the full run                                       | Fake clock leaked from an earlier file               | 6        |
| Vitest          | Passes with `--no-file-parallelism`, hangs without                                 | Fake clock leaked within a shared worker             | 6        |
| Jest            | `Exceeded timeout of 5000 ms for a test.`                                          | Any of 2 to 5; check the pending timer count first   | 2        |
| Jest            | `Exceeded timeout of 5000 ms for a hook.`                                          | Cleanup awaits something that needs the clock        | 3        |
| Jest            | `Aborting after running 100000 timers, assuming an infinite loop!`                 | An interval or polling loop re-arms itself           | 5        |
| Jest            | `Jest did not exit one second after the test run has completed.`                   | Real timers or handles left open after the tests     | 6        |
| Jest            | `Cannot log after tests are done.`                                                 | A timer callback ran after the test returned         | 4        |
| Jest            | `A worker process has failed to exit gracefully`                                   | Leaked timers keep the worker alive                  | 6        |
| Mocha and Sinon | `Timeout of 2000ms exceeded. For async tests and hooks, ensure "done()" is called` | Any of 2 to 5; check `clock.countTimers()` first     | 2        |
| Mocha and Sinon | Test passes with `clock.tickAsync`, hangs with `clock.tick`                        | Promise continuations have not run                   | 4        |
| Mocha and Sinon | `clock.runAll()` throws about too many timers                                      | An interval or polling loop re-arms itself           | 5        |
| Mocha and Sinon | Unrelated test sees `Date.now()` stuck at 0                                        | `clock.restore()` missing                            | 6        |
| Testing Library | `Timed out in waitFor.` under fake timers                                          | `waitFor` polls with timers nobody advances          | 3        |
| Testing Library | `Unable to find an element with the text` straight after a debounce                | Promise continuations have not run                   | 4        |
| Testing Library | `await user.click()` never returns                                                 | user-event's internal delay is on the faked clock    | 3        |
| Testing Library | `findBy` query times out although the element is rendered a tick later             | `findBy` polls with timers nobody advances           | 3        |
| Any             | Still fails after raising the timeout to 20 s                                      | Stuck, not slow                                      | 1        |
| Any             | Fails only on CI, passes locally                                                   | Slower machine exposes ordering; start at question 2 | 2        |
| Any             | Fixed one cause, a new hang appears elsewhere                                      | Several causes stacked; keep going down the list     | 4 to 6   |
