# Tracking

One row per Ready story, pre-filled at first commit with the estimate frozen then (FD-05). After that, add a row when a story moves to Ready. The frozen estimate is never edited afterwards. Gap is actual runs minus estimate. A gap of 2 or more needs a short why note.

| Story | Estimate (frozen at Ready) | Actual runs | Gap | Retries / rework rounds | Andrew’s time (min) | Cursor cost ($) | Cycle time (hours) | PR | Agent | Why (for big gaps) |
|---|---|---|---|---|---|---|---|---|---|---|
| DH-001 | 2 | 1 | -1 | 0 | 10 | $0.35 list / $0.00 charged | ~0.6 | https://github.com/ImperialZenta/dollhouse-game/pull/3 | | Came in under estimate: project setup was simpler than estimated; first calibration point for 2-run setup stories. Build cost not captured because the run was a Project thread. |
| DH-002 | 2 | 1 | -1 | | | | | https://github.com/ImperialZenta/dollhouse-game/pull/5 | bc-a390f99c-c31a-57e0-922b-43e70e72dfab | |
| DH-003 | 3 | | | | | | | | | |
| DH-004 | 3 | | | | | | | | | |
| DH-005 | 3 | | | | | | | | | |
| DH-006 | 3 | | | | | | | | | |
| DH-007 | 2 | | | | | | | | | |
| DH-008 | 3 | | | | | | | | | |
| DH-009 | 5 | | | | | | | | | |
| DH-010 | 3 | | | | | | | | | |
| DH-011 | 3 | | | | | | | | | |
| DH-013 | 3 | | | | | | | | | |
| DH-014 | 2 | | | | | | | | | |
| DH-015 | 2 | | | | | | | | | |
| DH-016 | 3 | | | | | | | | | |
| DH-019 | 2 | | | | | | | | | |
| DH-021 | 5 | | | | | | | | | |
| DH-022 | 3 | | | | | | | | | |
| DH-023 | 2 | | | | | | | | | |
| DH-024 | 3 | | | | | | | | | |
| DH-025 | 2 | | | | | | | | | |
| DH-026 | 2 | | | | | | | | | |
| DH-027 | 5 | | | | | | | | | |
| DH-028 | 3 | | | | | | | | | |
| DH-029 | 2 | | | | | | | | | |
| DH-030 | 2 | | | | | | | | | |
| DH-031 | 2 | | | | | | | | | |
| DH-032 | 1 | | | | | | | | | |
| DH-033 | 1 | | | | | | | | | |

Notes:

- DH-001 Cursor cost: build thread not captured — Cursor Project threads aren't exposed by the Cloud Agents API. The column is coordinator overhead only: $0.35 list cost (2 runs, 403,072 tokens), $0.00 charged (within plan).
- DH-001 cycle time ~0.6 hours: In Progress ~5:24 PM to playtest pass ~6:00 PM, America/Vancouver, 2026-11-28.

Who fills what:

- Agents: add a row when a later story moves to Ready, then log Actual runs, the PR link and the agent id.
- Andrew: time, cost and the final rework count when marking Done.
- Cycle time runs from the first In Progress to Done.
