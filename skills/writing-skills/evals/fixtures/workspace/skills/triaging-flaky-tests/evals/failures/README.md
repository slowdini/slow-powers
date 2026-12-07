# Sessions that used the draft, week of 23 Nov

Three sessions loaded the `triaging-flaky-tests` draft last week. I read all three
transcripts end to end.

| Session                | Repo      | Reproduced in a loop first? | Result                        |
| ---------------------- | --------- | --------------------------- | ----------------------------- |
| 24 Nov, inventory sync | Larder    | No                          | Flake came back the next day  |
| 26 Nov, plan reorder   | Weeknight | Yes, 50 runs, 6 failures    | Fixed; 50 of 50 after the fix |
| 27 Nov, expiry banner  | Pantry    | No                          | Flake came back within a week |

The two sessions that skipped the loop are written up in this directory. In all three
sessions the agent told the user it was starting a triage, added no retries, quarantined
nothing, and ended with the triage summary.
