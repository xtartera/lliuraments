# Lliuraments — agent guide

Lliuraments is a web app for one teacher to track a class's practice submissions. The objective, data model, JSON API and test strategy are described in `PLAN.md`. This file documents the OpenCode harness of the project.

## When the task workflow runs

The task workflow runs **only** when the user runs `/next-task` or explicitly asks to continue developing the tasks.

For any other prompt (greetings, questions, debugging and so on), answer normally. Do not start the workflow and do not touch the `## Tasks` section of `PLAN.md`.

## Tasks

- Tasks are Markdown files in `tasks/`, one file per task, with their acceptance criteria and a "Do not" section.
- The `## Tasks` section of `PLAN.md` is the **only** source of the order and status of the tasks. `N` is the priority of a task: the lowest number goes first.

| Status | Meaning |
|---|---|
| `N:[backlog]` | Waiting for its dependencies to be done. |
| `N:[ready]` | Can be picked up. |
| `N:[in progress]` | The programmer is implementing it. |
| `N:[in review]` | The reviewer is validating it. |
| `N:[done]` | Validated and committed. |

## `/next-task`

Defined in `.agents/commands/next-task.md`, which has the detailed steps. It works on **one task only**:

1. Picks the `[ready]` task with the highest priority (lowest `N`). A task left `[in progress]` or `[in review]` by an interrupted run is first set back to `[ready]`.
2. Implements only that task.
3. Verifies its acceptance criteria.
4. Marks it as done only if all of them pass and all tests pass. It then moves to `[ready]` the `[backlog]` tasks whose dependencies are all done.
5. Makes one commit, `TXX: <title>`.

If the validation fails, the task goes back to `[ready]`, the reason is written below it in `PLAN.md` and nothing is committed. In every case, it then stops and reports.

## Agents

Defined in `.agents/agents/`. Their permissions are in the header of each file.

| Agent | Role |
|---|---|
| `orchestrator` | Coordinates. It delegates to the other two, updates the `## Tasks` section of `PLAN.md` (the only thing it edits) and makes the commit. It writes no code. |
| `programmer` | Implements exactly one task and reports the files it changed. It does not edit `PLAN.md` or `tasks/`. |
| `reviewer` | Verifies the acceptance criteria, runs the tests and reports a verdict. It edits no files. |

## Skills

Defined in `.agents/skills/`.

| Skill | Use |
|---|---|
| `project-design` | Design rules for the pages. The programmer loads it when a task touches HTML or CSS. |
| `code-review` | How to review changes. The reviewer always loads it. |

## Harness files

Always write harness files under `.agents/`. `.opencode` is only a link to that folder: never write through it and never commit it.

## Project structure

| Path | Content |
|---|---|
| `server.js` | The server: static files from `webs/` and a JSON API under `/api`. It uses only Node modules. |
| `webs/` | The website: `index.html`, `styles.css`, `main.js` (DOM code) and `lliuraments.js` (pure logic, shared by page and server). |
| `data/lliuraments.json` | The application data. |
| `tests/` | The tests: `lliuraments.test.mjs` (logic) and `api.test.mjs` (API). |
| `tasks/` | The task files. |

There are no dependencies and no build step. The application starts with `npm start` and opens at `http://localhost:3000`.

## Validation

- `npm test` runs `node --test`. All tests must pass, not only the new ones.
- A task is done only if the tests pass and every acceptance criterion passes. A criterion that cannot be verified does not count as passed.
- A task that adds a feature adds its tests and makes the feature visible on the page.
- The programmer and the reviewer run `npm test`. The reviewer includes its output in the report.
- No agent runs `npm start`: it never ends.
- API tests start `createServer` on port 0 with a temporary copy of the data and close the server when they finish.
- No test may modify `data/lliuraments.json`.

## Language

- The whole harness (agents, commands, skills and this `AGENTS.md`), the code, comments, file and function names, JSON keys, `PLAN.md`, the tasks and the commit messages are **always written in English**, even when the user writes in Catalan.
- Only the text that the user sees on the website and `README.md` are in Catalan.
- Replies to the user are in the user's language.
