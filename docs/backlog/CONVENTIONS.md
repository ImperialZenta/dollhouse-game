# Backlog conventions

How work is written, ordered and tracked in this repo. Read before adding or changing any story.

## Hierarchy

| Level | Meaning | Example |
|---|---|---|
| Epic | A game capability that unlocks a benefit or an experience | E-01 The Dollhouse Stage |
| Feature | A concrete element that delivers part of an epic | F-01.01 House frame and setting |
| User story | A small slice of player behaviour under a feature | DH-003 Scroll around the dollhouse |

## IDs

- Epics are E-01, E-02 and so on. Features are F-01.01, F-01.02 and so on (epic number, then feature number).
- Stories are flat and permanent: DH-001, DH-002 and so on, with a Parent field naming the feature. A story can move to another feature without changing its ID.
- Never renumber. Retire a story with a Superseded by line.
- INDEX.md is the registry. Agents start there to find epics, features and stories.

## States

| State | Meaning | Who moves it |
|---|---|---|
| Draft | Not ready to build | Andrew, or an agent drafting with him |
| Ready | Meets the definition of ready | Andrew |
| In Progress | One agent has claimed it | The agent, at the start |
| Testing | PR open and the agent’s own checks pass; waiting for Andrew to playtest | The agent |
| Done | Accepted after a playtest on the Android tablet | Andrew only |
| Cut | Andrew decided not to build it. The frozen estimate stays. It is not taken | Andrew only |

Sent back after testing: Testing returns to In Progress.

## WIP limits and the pull rule

- In Progress: 1. Testing: 2. Testing is part of development, not a parking lot.
- An agent takes the first Ready story in INDEX.md order, only when In Progress is empty, Testing has room, and every Depends on story is Done (Testing is not Done). A Cut story is not taken. The Gray box prototype done milestone is complete, so stories no longer wait on that gate. A Draft story stays Draft until Andrew moves it to Ready.
- One story at a time for now. Parallel work comes later for independent stories that touch separate modules.

## Same-PR rule

Any status change updates the story in its epic file and its row in INDEX.md in the same PR. Tracking fields are updated in TRACKING.md in the same PR.

## Definition of ready

A story may move from Draft to Ready only when all of these hold:

- It has a parent feature and epic.
- It has As a, I want, So that, written as something a child or parent can feel.
- It has Given, When, Then acceptance criteria that can be observed on the tablet, including a guard where it matters.
- It has an estimate of 1, 2, 3, 5 or 8 and a one-line reason.
- Its dependencies are named, or it says none.
- It is small enough for one overnight slice.
- It has no unresolved open questions, unless every remaining question is minor and states a default (written as Default if unanswered). In that case the story may stay Ready and the default is used until Andrew answers. Any other open question keeps the story in Draft.

## Definition of done

A story is Done only when all of these hold:

- Every acceptance scenario passes on the Android tablet in Chrome, in landscape.
- Touch targets are comfortable for ages 5 to 10.
- The README still explains how to run and open the build, and nothing out of scope has landed.
- The PR is merged.
- Andrew has filled in his time, the Cursor cost and the final rework count in TRACKING.md.
- Only Andrew marks it Done.

## Estimation

The unit is the expected number of agent runs to reach Done: 1, 2, 3, 5 or 8. A run is the first working pass and every follow-up prompt or rejected PR round. An 8 means the story should be split.

Drivers to score from:

- Ambiguity: how much of the story is still a guess.
- Systems touched: how many parts of the game change.
- Novelty: new to this codebase, or a familiar pattern.
- Feel or juiciness: how much depends on how it feels, where agents iterate most.
- Checkability: how easily the result can be checked automatically.

Each estimate carries a one-line reason using these drivers. The estimate lives on the story and in INDEX.md. When a story moves to Ready its estimate is copied into TRACKING.md and frozen there.

## Priority

Must, Should, Could, Won’t (MoSCoW) for the alpha.

## Open questions

Story-specific questions live in an Open questions section on the story, just before the acceptance criteria. They are answered when that story is refined. When Andrew answers:

1. Fold the answer into the acceptance criteria.
2. Mark the question resolved, with the date, for example: Resolved 28 November 2026 (America/Vancouver): unlimited copies.
3. If that was the last blocking question, the story may then move to Ready.

Cross-cutting questions that affect several stories live in INDEX.md under Foundational decisions. Those must be resolved before any story they touch moves to In Progress, except FD-05.

Format:

#### Open questions

- [ ] The question. Default if unanswered: …

Resolved:

- [x] The question. Resolved 28 November 2026 (America/Vancouver): the decision. Folded into the acceptance criteria.

## Story format

Each story in an epic file has: ID and title, As a / I want / So that, Parent, Priority, State, Estimate, Estimate reason, Depends on, Note if needed, Open questions if any, and a Gherkin Feature block named with the story ID. Use real values, not placeholders.
