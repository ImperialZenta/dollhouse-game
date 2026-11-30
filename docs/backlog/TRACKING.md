# Tracking

One row per Ready story, pre-filled at first commit with the estimate frozen then (FD-05). After that, add a row when a story moves to Ready. The frozen estimate is never edited afterwards. Gap is actual runs minus estimate. A gap of 2 or more needs a short why note.

| Story | Estimate (frozen at Ready) | Actual runs | Gap | Retries / rework rounds | Andrew’s time (min) | Cursor cost ($) | Cycle time (hours) | PR | Agent | Why (for big gaps) |
|---|---|---|---|---|---|---|---|---|---|---|
| DH-001 | 2 | 1 | -1 | 0 | 10 | $0.35 list / $0.00 charged | ~0.6 | https://github.com/ImperialZenta/dollhouse-game/pull/3 | | Came in under estimate: project setup was simpler than estimated; first calibration point for 2-run setup stories. Build cost not captured because the run was a Project thread. |
| DH-002 | 2 | 1 | -1 | 0 | 30 | $5.64 list / $0.00 charged | ~2.1 | https://github.com/ImperialZenta/dollhouse-game/pull/5 | bc-a390f99c-c31a-57e0-922b-43e70e72dfab (build), bc-3e786a5f-da57-489f-9309-1a6daa26b102 (coordinator) | Came in under estimate (1 run vs 2). Andrew's 30 minutes went mostly to local environment setup to get the dev server running, not story complexity. This is the second calibration point for 2-run stories. Story gap: local dev-server setup was not in the acceptance criteria; it follows the README Run it section. |
| DH-003 | 3 | 1 | -2 | 0 | 60 | $9.61 list / $0.00 charged | ~1.4 | https://github.com/ImperialZenta/dollhouse-game/pull/6 | bc-8cbe3693-5134-542a-8344-5b366561ee79 (build), bc-3e786a5f-da57-489f-9309-1a6daa26b102 (coordinator) | Came in under estimate (1 run vs 3). Pan, the edge stop and the short glide sit on the camera and the house DH-002 already draws, and DH-001 already keeps the page from scrolling. Andrew's hour went to environment friction (pulling the code from git and a stuck dev-server port), not story rework. Story gap: the same friction came up two stories in a row, so the README Run it section now has a Troubleshooting subsection. |
| DH-004 | 3 | 1 | -2 | 0 | 20 | $6.64 list / $0.00 charged | ~10.6 | https://github.com/ImperialZenta/dollhouse-game/pull/7 | bc-9272179d-5c29-5e69-bec6-d3805ae109fa (build), bc-3e786a5f-da57-489f-9309-1a6daa26b102 (coordinator) | Came in under estimate (1 run vs 3). Pinch sits on the DH-003 camera. The closest and furthest zoom come from the room and house sizes already on screen, and one-finger scrolling keeps the same edge and glide. Andrew's 20 minutes was testing only; the README troubleshooting from DH-003 removed the setup friction seen in DH-002 and DH-003. |
| DH-005 | 3 | 1 | -2 | 0 | 10 | $5.03 list / $0.00 charged | ~0.4 | https://github.com/ImperialZenta/dollhouse-game/pull/8 | bc-d156d660-d630-5c54-a852-d86fc275cd29 (build), bc-3e786a5f-da57-489f-9309-1a6daa26b102 (coordinator) | Came in under estimate (1 run vs 3). The lock, the glide onto one room, and keeping drag and pinch still sit on the camera from DH-003 and DH-004. The room nearest the middle of the screen is the one held. Andrew's 10 minutes was the tablet playtest, and it passed. |
| DH-006 | 3 | 1 | -2 | 0 | 10 | $7.03 list / $0.00 charged | ~0.8 | https://github.com/ImperialZenta/dollhouse-game/pull/13 | bc-be067b84-7f5c-5ff8-acb0-663377471d32 (build), bc-3e786a5f-da57-489f-9309-1a6daa26b102 (coordinator) | Came in under estimate (1 run vs 3). Fullscreen and the landscape lock sit on the page DH-001 already opens, and the turn message covers the house when the tablet is upright. Andrew's 10 minutes was the tablet playtest, and it passed: the turn-the-tablet message showed when upright, the dollhouse stayed locked in frame, and scrolling, pinch zoom and the room lock still worked. |
| DH-007 | 2 | 1 | -1 | 0 | 5 | $3.59 list / $0.00 charged | ~0.3 | https://github.com/ImperialZenta/dollhouse-game/pull/14 | bc-ab0676c9-10cf-5867-876d-fcd7a9cfef5e (build), bc-3e786a5f-da57-489f-9309-1a6daa26b102 (coordinator) | Came in under estimate (1 run vs 2). Low ambiguity: a grey-box doll on the house DH-002 already draws, with a gentle idle sway and no meters. Andrew's 5 minutes was the tablet playtest, and it passed: the doll stands in the living room and sways as described, and panning, pinch zoom and the room lock still worked. |
| DH-008 | 3 | 1 | -2 | 0 | 5 | $8.86 list / $0.00 charged | ~1.1 | https://github.com/ImperialZenta/dollhouse-game/pull/15 | bc-ad5a3f20-a2ea-5508-8188-3e4e3e42ea41 (build), bc-3e786a5f-da57-489f-9309-1a6daa26b102 (coordinator) | Came in under estimate (1 run vs 3). Walking sits on the doll DH-007 already draws and the floor from DH-002. Andrew sent no extra prompts. His 5 minutes was the tablet playtest, and it passed: the doll walks across the floor to the tapped spot without jumping or leaving the floor. Tapping the upper floor does not move the doll there, because there is no stairway yet. That is out of scope for DH-008 and will be a new story. |
| DH-009 | 5 | 1 | -4 | 0 | 10 | $9.58 list / $0.00 charged | ~0.4 | https://github.com/ImperialZenta/dollhouse-game/pull/18 | bc-8c6e849c-83d6-527e-852a-473dc8e64c44 (build), bc-3e786a5f-da57-489f-9309-1a6daa26b102 (coordinator) | Came in under estimate (1 run vs 5). Stairs sit on the walking from DH-008 and the one Living room stairway. Andrew sent no extra prompts. His 10 minutes was the tablet playtest (5 minutes, then 5 minutes checking mid-climb retarget), and it passed: on an Android tablet the doll climbs the single Living room stairway up to the Bedroom and comes back down. With the Living room locked and the doll off screen, she still returned to the Living room and could be sent across to the Kitchen. Tapping the other floor while she is mid-climb, she finishes the transit to the top or bottom of the stairs, then changes direction to the new target, with no jumping or passing through floors. Known test gap: commits 201fb4d and b31288a removed the jump check and loosened the lower-landing check so CI would pass, so the stairs smoke test no longer tightly guards mid-stair retarget. That behavior was verified by hand on the tablet. |
| DH-010 | 3 | 1 | -2 | 0 | 5 | $3.72 list / $0.00 charged | ~0.4 | https://github.com/ImperialZenta/dollhouse-game/pull/19 | bc-4aeff8fc-0d4e-56d6-abd6-42202226fd3f (build), bc-3e786a5f-da57-489f-9309-1a6daa26b102 (coordinator) | Came in under estimate (1 run vs 3). The doll maker is a new screen on the doll DH-007 already draws. Andrew sent no extra prompts. His 5 minutes was the tablet playtest, and it passed: on an Android tablet the game opened to a doll maker letting him choose dress and hair colours. It works as a very simple character configurator. He noted it will need expanding later. A wardrobe-style expansion is being drafted as separate future stories, and it is not part of DH-010. |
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
| DH-034 | 5 | 1 | -4 | 0 | 10 | $4.18 list / $0.00 charged | ~0.7 | https://github.com/ImperialZenta/dollhouse-game/pull/11 | bc-651bc530-ecbb-5cfd-9503-050cc769ae3b (build), bc-3e786a5f-da57-489f-9309-1a6daa26b102 (coordinator) | Came in under estimate (1 run vs 5). The scroll, zoom and room-lock rules were already pure functions in src/house, so the harness could cover them in one run. Andrew's 10 minutes was the Windows check of npm install, npm test and npm run smoke, and it passed. |
| DH-035 | 5 | 2 | -3 | | | | | https://github.com/ImperialZenta/dollhouse-game/pull/21 | bc-6f885080-4e64-594b-8e2d-cc83ab9bde75 | |
| DH-036 | 3 | | | | | | | | | |
| DH-037 | 5 | | | | | | | | | |

Notes:

- DH-001 Cursor cost: build thread not captured — Cursor Project threads aren't exposed by the Cloud Agents API. The column is coordinator overhead only: $0.35 list cost (2 runs, 403,072 tokens), $0.00 charged (within plan).
- DH-001 cycle time ~0.6 hours: In Progress ~5:24 PM to playtest pass ~6:00 PM, America/Vancouver, 2026-11-28.
- DH-002 Cursor cost: build agent bc-a390f99c 5,972,143 tokens, $4.16 list (3 API runs: the build plus two short Project follow-ups); Project coordinator bc-3e786a5f in the build window (7:06 to 8:39 PM PT) 1,788,683 tokens, $1.48 list; total $5.64 list / $0.00 charged (within plan). Later coordinator activity from 9:02 PM onward is excluded because it overlaps unrelated work. Project thread IDs resolve in the Cursor API (HTTP 200), so DH-001's "thread not captured" limitation no longer applies.
- DH-002 cycle time ~2.1 hours: In Progress 7:07 PM to playtest pass about 9:12 PM, America/Vancouver, 2026-11-28. The PR opened at 7:35 PM.
- DH-003 Cursor cost: build agent bc-8cbe3693 11,425,817 tokens, $7.54 list, across 6 API runs (the 24-minute build, one short follow-up after the PR, and four short Project follow-ups during testing); Project coordinator bc-3e786a5f from 10:13 to 11:39 PM PT 2,724,464 tokens, $2.07 list; total $9.61 list / $0.00 charged (within plan). Excluded: coordinator spend at 9:20 PM PT, which overlaps the DH-002 close-out agent.
- DH-003 cycle time ~1.4 hours: In Progress 10:14 PM to playtest pass about 11:40 PM, America/Vancouver, 2026-11-28. The PR opened at 10:37 PM.
- DH-004 Cursor cost: build agent bc-9272179d 8,329,041 tokens, $4.96 list, across 2 API runs (the 26-minute build and a short follow-up after the PR); Project coordinator bc-3e786a5f from 11:52 PM to 12:20 AM PT 1,785,046 tokens, $1.68 list; total $6.64 list / $0.00 charged (within plan). Excluded: the 11:47 PM coordinator run, which overlaps the DH-003 close-out, and the 10:12 AM Project chat run.
- DH-004 cycle time ~10.6 hours: In Progress 11:52 PM PT 2026-11-28 to playtest pass about 10:29 AM PT 2026-11-29. The PR opened at 12:18 AM and most of the cycle was overnight wait before the playtest.
- DH-005 Cursor cost: build agent bc-d156d660 7,799,644 tokens, $4.67 list, across 2 API runs (an 18.7-min build plus a post-PR follow-up; internal API runs don't count as story runs); Project coordinator bc-3e786a5f from 10:46 to 11:09 AM PT 473,624 tokens, $0.36 list; total $5.03 list / $0.00 charged (within plan). Excluded: the 10:12 AM Project chat run and the 10:30 and 10:36 AM runs (unrelated).
- DH-005 cycle time 0.4 hours: build started 10:50:23 AM PT, PR opened 11:08:22 AM PT, playtest reported 11:14 AM PT, 2026-11-29. Reported by Andrew Rose in Grok Bot chat, Nov 29, 2026, 11:14 AM PT.
- DH-034 Cursor cost: build agent bc-651bc530 5,258,885 tokens, $3.30 list, across 3 API runs (Run 1 from 12:32:58 to 12:43:09 PM, $2.24, the build; Run 2 from 12:43:43 to 12:45:24 PM, $0.75, and Run 3 from 12:47:17 to 12:48:36 PM, $0.30, were the agent's own CI-watch follow-ups, self-fix commit 8240584 pinning CI to ubuntu-24.04 for Playwright 1.57, then confirming green; no human prompt, so they do not count as runs or rework, but they add to cost); Project coordinator bc-3e786a5f from 12:32:46 to 12:48:49 PM PT, 5 runs, 940,924 tokens, $0.88 list; total $4.18 list / $0.00 charged (within plan), 6,199,809 tokens. Andrew had to run npm install before the new scripts worked (new devDependencies Vitest and Playwright); the AGENTS.md test line added by this story applies to all later stories.
- DH-034 cycle time 0.7 hours: build started 12:32:58 PM PT, PR opened 12:42:22 PM PT, Andrew's report 1:14 PM PT, 2026-11-29. Reported by Andrew Rose in Grok Bot chat, Nov 29, 2026, 1:14 PM PT.
- DH-006 Cursor cost: build agent bc-be067b84 9,509,715 tokens, $5.84 list, across 2 API runs (Run 1 from 2:19:44 to 2:43:04 PM, $5.42, the build; Run 2 from 2:45:19 to 2:46:33 PM, $0.41, was the agent's own follow-up after CI went green; no human prompt, so it does not count as a run or rework, but it adds to cost); Project coordinator bc-3e786a5f from 2:18:50 to 2:47:03 PM PT, 5 runs, 1,315,013 tokens, $1.19 list; total $7.03 list / $0.00 charged (within plan), 10,824,728 tokens.
- DH-006 cycle time ~0.8 hours: build started 2:19:44 PM PT, PR opened 2:42:13 PM PT, Andrew's report 3:09 PM PT, 2026-11-29. Reported by Andrew Rose in Grok Bot chat, Nov 29, 2026, 3:09 PM PT.
- DH-007 Cursor cost: build agent bc-ab0676c9 4,371,378 tokens, $2.78 list, across 2 API runs (Run 1 from 3:31:00 to 3:43:38 PM, $2.47, the build; Run 2 from 3:45:23 to 3:46:15 PM, $0.31, was the agent's own follow-up after CI went green; no human prompt, so it does not count as a run or rework, but it adds to cost); Project coordinator bc-3e786a5f from 3:30:36 to 3:46:18 PM PT, 4 runs, 883,923 tokens, $0.81 list; total $3.59 list / $0.00 charged (within plan), 5,255,301 tokens.
- DH-007 cycle time ~0.3 hours: build started 3:31:00 PM PT, PR opened 3:42:52 PM PT, Andrew's report 3:47 PM PT, 2026-11-29. Reported by Andrew Rose in Grok Bot chat, Nov 29, 2026, 3:47 PM PT (test minutes reported 3:53 PM PT).
- DH-008 Cursor cost: build agent bc-ad5a3f20 11,003,879 tokens, $7.09 list, across 4 API runs (Run 1 from 4:08:29 to 4:32:13 PM, $4.18, the build; three CI self-fix follow-ups at $1.33, $1.06 and $0.52; no human prompt, so the self-fixes do not count as runs or rework, but they add to cost); Project coordinator bc-3e786a5f spawn window 4:08:06-4:46:41 PM PT, about 1,519,010 tokens, $1.76 list; total $8.86 list / $0.00 charged (within plan), about 12,522,889 tokens. Excluded: the $0.41 post-merge kickoff at 4:04 PM PT. PR #15 was merged before the playtest and close-out, and this close-out came in a follow-up PR.
- DH-008 cycle time ~1.1 hours: build started 4:08:29 PM PT, playtest reported 5:12 PM PT, 2026-11-29. Reported by Andrew Rose in Grok Bot chat, Nov 29, 2026, 5:12 PM PT.
- DH-009 Cursor cost: build agent bc-8c6e849c $7.70 list (build run 5:39:34-5:58:55 PM PT, $4.17; three self-fix follow-ups at $1.59, $1.40 and $0.54; no human prompt, so the self-fixes do not count as runs or rework, but they add to cost); Project coordinator bc-3e786a5f spawn window 5:39:17-6:17:46 PM PT, $1.88 list; total $9.58 list / $0.00 charged (within plan), 13,223,797 tokens.
- DH-009 cycle time ~0.4 hours: build started 5:39:34 PM PT, playtest reported 6:04 PM PT, 2026-11-29. Reported by Andrew Rose in Grok Bot chat, Nov 29, 2026, 6:04 PM PT. Mid-climb retarget check: Reported by Andrew Rose in Grok Bot chat, Nov 29, 2026, 7:34 PM PT.
- DH-010 Cursor cost: build agent bc-4aeff8fc $2.70 list (build run 7:50:13-7:56:39 PM PT, $2.38; an unprompted post-green follow-up at 8:00:19 PM PT, $0.32; no human prompt, so the follow-up does not count as a run or rework, but it adds to cost); Project coordinator bc-3e786a5f window 7:49:35-8:01:30 PM PT, $1.02 list; total $3.72 list / $0.00 charged (within plan), 5,094,983 tokens. Excluded: the DH-009 close-out and merge runs at 7:43 PM and 7:48 PM PT.
- DH-010 cycle time ~0.4 hours: build started 7:50:13 PM PT, Andrew's report 8:11 PM PT, 2026-11-29. Reported by Andrew Rose in Grok Bot chat, Nov 29, 2026, 8:11 PM PT. Close-out approval 8:14 PM PT.
- Bare baseline (DH-001 to DH-004, FD-04): estimated 10 runs, actual 4. List cost $0.35 + $5.64 + $9.61 + $6.64 = $22.24 (DH-001's figure is coordinator-only). Andrew's time 10 + 30 + 60 + 20 = 120 min.
- Running total (DH-001 to DH-005): estimated 13 runs, actual 5. List cost $0.35 + $5.64 + $9.61 + $6.64 + $5.03 = $27.27 (DH-001's figure is coordinator-only). Andrew's time 10 + 30 + 60 + 20 + 10 = 130 min.
- Running total (DH-001 to DH-005 and DH-034): estimated 18 runs, actual 6. List cost $0.35 + $5.64 + $9.61 + $6.64 + $5.03 + $4.18 = $31.45 (DH-001's figure is coordinator-only). Andrew's time 10 + 30 + 60 + 20 + 10 + 10 = 140 min.
- Running total (DH-001 to DH-006 and DH-034): estimated 21 runs, actual 7. List cost $0.35 + $5.64 + $9.61 + $6.64 + $5.03 + $7.03 + $4.18 = $38.48 (DH-001's figure is coordinator-only). Andrew's time 10 + 30 + 60 + 20 + 10 + 10 + 10 = 150 min.
- Running total (DH-001 to DH-007 and DH-034): estimated 23 runs, actual 8. List cost $0.35 + $5.64 + $9.61 + $6.64 + $5.03 + $7.03 + $3.59 + $4.18 = $42.07 (DH-001's figure is coordinator-only). Andrew's time 10 + 30 + 60 + 20 + 10 + 10 + 5 + 10 = 155 min.
- Running total (DH-001 to DH-008 and DH-034): estimated 26 runs, actual 9. List cost $0.35 + $5.64 + $9.61 + $6.64 + $5.03 + $7.03 + $3.59 + $8.86 + $4.18 = $50.93 (DH-001's figure is coordinator-only). Andrew's time 10 + 30 + 60 + 20 + 10 + 10 + 5 + 5 + 10 = 160 min.
- Running total (DH-001 to DH-009 and DH-034): estimated 31 runs, actual 10. List cost $0.35 + $5.64 + $9.61 + $6.64 + $5.03 + $7.03 + $3.59 + $8.86 + $9.58 + $4.18 = $60.51 (DH-001's figure is coordinator-only). Andrew's time 10 + 30 + 60 + 20 + 10 + 10 + 5 + 5 + 10 + 10 = 170 min.
- Running total (DH-001 to DH-010 and DH-034): estimated 34 runs, actual 11. List cost $0.35 + $5.64 + $9.61 + $6.64 + $5.03 + $7.03 + $3.59 + $8.86 + $9.58 + $3.72 + $4.18 = $64.23 (DH-001's figure is coordinator-only). Andrew's time 10 + 30 + 60 + 20 + 10 + 10 + 5 + 5 + 10 + 5 + 10 = 175 min.

## Change control

The run-budget baseline is locked at 96 runs. New stories are estimated on the same run scale (1, 2, 3, 5 or 8). They are funded from banked runs (estimated minus actual on Done stories), with about a third held as reserve, or by swapping out a lower-priority story. The budget rises only if neither covers the new work.

Reported by Andrew Rose in Grok Bot chat, Nov 29, 2026, 10:09 PM PT. He approved F-02.04 Doll wardrobe (DH-035 to DH-040) in two tranches. Tranche 1 is funded now. Tranche 2 is approved and not funded.

| | Runs |
|---|---|
| Baseline (locked) | 96 |
| Banked (34 estimated minus 11 actual on Done stories) | 23 |
| Reserve (about a third of banked) | 8 |
| Spendable before this change | 15 |
| Tranche 1, funded now (DH-035, DH-036, DH-037) | 13 |
| Spendable after Tranche 1 | 2 |
| Tranche 2, approved, not funded (DH-038, DH-039, DH-040) | 9 |

Tranche 1 spends 13 of the 15 spendable runs and leaves 2. Tranche 2's 9 runs are held until a value review after Tranche 1, and will be funded then from newly banked runs or a swap. The baseline is unchanged at 96. DH-038, DH-039 and DH-040 stay Draft, so they have no frozen tracking rows yet. DH-035, DH-036 and DH-037 moved to Ready with estimates frozen above.

Who fills what:

- Agents: add a row when a later story moves to Ready, then log Actual runs, the PR link and the agent id.
- Andrew: time, cost and the final rework count when marking Done.
- Cycle time runs from the first In Progress to Done.
