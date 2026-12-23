# Agent guide - Dollhouse Game

A cozy kids’ tablet dollhouse game for ages 5–10, played sideways (landscape only). Read docs/01-game-concept.md for intent, docs/02-alpha-scope.md for what is in scope and docs/03-tech-brief.md for tech detail. Build only what the story asks for. Anything outside the alpha scope is not built.

## Stack

- Phaser 4, TypeScript (strict) and Vite. Web build only.
- Game content lives in JSON under src/data/ (items, visitors, rooms, upgrades). Add content by editing JSON, not code.
- No accounts, no analytics, no network calls for gameplay, no personal data. Progress is saved on the device only.
- Grey-box visuals only: coloured rectangles and simple shapes. No production art or audio.

## Run it on a computer and on the Android tablet

1. Install Node (the version is in the README), then run `npm install`.
2. Run `npm run dev -- --host`. It prints a network address such as http://192.168.1.20:5173.
3. On the Android tablet, open that address in Chrome (same Wi-Fi). Android Chrome is the main test device. Check iPad Safari only when a story says so.
4. For a production-style check run `npm run build` then `npm run preview -- --host`.

The README is created by DH-001 and is the source of truth for the exact commands.

## How to pick work

Before starting a story:
- Fetch the latest `main` and branch from it.
- Read docs/backlog/INDEX.md from that ref.
- Start only if the previous story's close-out PR is merged and the story's dependencies show Done there. Otherwise stop and report.

1. Open docs/backlog/INDEX.md. It is the registry of epics, features and stories.
2. Check the limits: In Progress must be 0 and Testing must hold fewer than 2 stories. If not, stop and say which limit stopped you.
3. Take the first Ready story in INDEX.md order whose Depends on stories are all Done, and that is not blocked by a pending Foundational decision in INDEX.md (FD-05 does not block). The Gray box prototype done milestone is complete, so the post-milestone deferral gate is lifted. Stories that were waiting on that milestone stay Draft until Andrew funds them or moves them to Ready. Skip a story whose State is Cut (DH-031). Pull order is otherwise unchanged. Testing is not Done. Take exactly one story.
4. Read the story, its open questions and its acceptance criteria in its epic file under docs/backlog/. If a minor open question has a stated default, use that default. Do not invent answers to foundational decisions or to questions without a default. Do not invent new features.

## State rules

Draft, Ready, In Progress, Testing, Done, Cut.

- Never build a Draft story.
- Never build a Cut story. Andrew marks Cut. An agent does not move a story to Cut.
- You may move Ready to In Progress when you start, and In Progress to Testing when the PR is open and your own checks pass.
- Do not move a story to In Progress if it is touched by a pending Foundational decision in INDEX.md, except FD-05.
- NEVER mark a story Done. Only Andrew does that, after playing it on the Android tablet.
- If Andrew sends a story back, move it from Testing to In Progress and carry on.
- WIP limits: In Progress 1, Testing 2.

## Update status in the same PR

Any status change updates the story in its epic file, its row in docs/backlog/INDEX.md and its row in docs/backlog/TRACKING.md, in the same PR as the code.

## Log runs

- TRACKING.md has one row per story. Add 1 to Runs for the first working pass and for every follow-up prompt or rework round. Add the PR link.
- Do not edit Estimate, Andrew’s time, Cursor cost or the final rework count. Andrew fills those in at Done.

## Working rules

- Verify stories with npm test and npm run smoke; add tests for new behaviour instead of throwaway scripts in /tmp.
- Keep the game playable after every PR: small PRs, always a runnable build.
- Landscape only. Touch targets at least 48 CSS px, 64 for main buttons. Dragging empty space scrolls the view; dragging a piece moves the piece.
- Never rename or renumber an ID.
- When creating or editing a skill or AGENTS.md, read .cursor/skills/writing-for-agents/SKILL.md.
- When asked for a retrospective on a coding session, read .cursor/skills/retro/SKILL.md.
- Plain hyphen (-) in text, code comments, docs and PRs; never an em dash.
- Technical decisions weigh quality, simplicity, robustness, scalability and long-term maintainability over build cost. A clean codebase keeps future agent runs cheap.
- Bug fixes: reproduce the bug end to end the way a player experiences it, then fix the cause you reproduced.
- UI checks of the running game are pixel-perfect. Fix anything that clearly looks off, including outside the task, or note it in the PR when it is out of scope.

## Finish every run with

The story ID, its new state, the PR link, and three steps Andrew can follow on the tablet to check it.

## Pull requests

- Keep each PR under 500 changed lines (excluding lockfiles and generated files). Split larger stories into multiple small PRs linked to the same story, and do not mix refactors with behaviour changes.
- Never write "tests pass" from memory. Paste the exact `npm run lint`, `npm test`, and `npm run smoke` results from the final commit, and do not mark the PR ready until CI is green.
- Include a test that fails without your change (for visual-only or art-swap stories, attach a landscape tablet screenshot from the final commit). Do not delete, skip, or loosen an existing test without explaining why in the PR body.
- List any new dependency and anything changed outside the story's scope.
- End the PR body with a **Problems I hit** section listing failed commands, workarounds, or stale instructions (write "None" if there were none).

## Story PR run log and close-out

Every story PR must include a "Run log" section in its description:
- Story ID and title (e.g. DH-001 Open the game on the tablet)
- Cursor cloud agent ID (bc-…) and agent URL for every run on this story
- Runs so far: one run = one prompt to an agent through to its PR or stop; each follow-up prompt after a human test is a new run; internal retries inside one session don't count
- Per run: date/time (America/Vancouver), what was asked, outcome (PR opened / fix pushed / stopped), and reason for any extra run (bug, unclear story, missed acceptance criterion, environment/setup, other)
- Lines changed excluding generated files (package-lock.json, build output)

When moving a story to Testing, the agent updates in the same PR:
- docs/backlog/TRACKING.md: Actual runs, Gap (actual minus frozen estimate), PR link, agent ID(s)
- the story's state in its epic file and INDEX.md

Agents never edit the frozen Estimate, and never set a story to Done.

Close-out (Andrew only, after a passing Android Chrome landscape playtest and a merged PR):
- TRACKING.md: Retries / rework rounds, Andrew's time (min), Cursor cost ($ or "unknown"), Cycle time (hours, from first In Progress to Done), and Why (required if the gap is 2 or more; recommended otherwise)
- Set the story to Done in its epic file and INDEX.md in the same PR, and update INDEX.md totals
- If a playtest finding wasn't covered by the acceptance criteria, add it to the story's acceptance criteria and note "story gap" in Why

## Baseline note

This file is deliberately bare: no hooks and no extra skills for the first four stories (DH-001, DH-002, DH-003 and DH-004, including pinch-zoom, about 10 estimated runs), so their run counts show what the agent does unaided. Verification skills and hooks come after these four.
