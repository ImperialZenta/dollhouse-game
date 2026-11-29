# Tracking

One row per Ready story, pre-filled at first commit with the estimate frozen then (FD-05). After that, add a row when a story moves to Ready. The frozen estimate is never edited afterwards. Gap is actual runs minus estimate. A gap of 2 or more needs a short why note.

| Story | Estimate (frozen at Ready) | Actual runs | Gap | Retries / rework rounds | Andrew’s time (min) | Cursor cost ($) | Cycle time (hours) | PR | Why (for big gaps) |
|---|---|---|---|---|---|---|---|---|---|
| DH-001 | 2 | 1 | -1 | | | | | https://github.com/ImperialZenta/dollhouse-game/pull/3 | |
| DH-002 | 2 | | | | | | | | |
| DH-003 | 3 | | | | | | | | |
| DH-004 | 3 | | | | | | | | |
| DH-005 | 3 | | | | | | | | |
| DH-006 | 3 | | | | | | | | |
| DH-007 | 2 | | | | | | | | |
| DH-008 | 3 | | | | | | | | |
| DH-009 | 5 | | | | | | | | |
| DH-010 | 3 | | | | | | | | |
| DH-011 | 3 | | | | | | | | |
| DH-013 | 3 | | | | | | | | |
| DH-014 | 2 | | | | | | | | |
| DH-015 | 2 | | | | | | | | |
| DH-016 | 3 | | | | | | | | |
| DH-019 | 2 | | | | | | | | |
| DH-021 | 5 | | | | | | | | |
| DH-022 | 3 | | | | | | | | |
| DH-023 | 2 | | | | | | | | |
| DH-024 | 3 | | | | | | | | |
| DH-025 | 2 | | | | | | | | |
| DH-026 | 2 | | | | | | | | |
| DH-027 | 5 | | | | | | | | |
| DH-028 | 3 | | | | | | | | |
| DH-029 | 2 | | | | | | | | |
| DH-030 | 2 | | | | | | | | |
| DH-031 | 2 | | | | | | | | |
| DH-032 | 1 | | | | | | | | |
| DH-033 | 1 | | | | | | | | |

Who fills what:

- Agents: add a row when a later story moves to Ready, then log Actual runs and the PR link.
- Andrew: time, cost and the final rework count when marking Done.
- Cycle time runs from the first In Progress to Done.
