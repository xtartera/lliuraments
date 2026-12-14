# Lliuraments — agent guide

Lliuraments is a web app for one teacher to track a class's practice submissions. The objective, data model, JSON API and test strategy are described in `PLAN.md`. This file documents the OpenCode harness of the project.

## When the task workflow runs

The task workflow runs **only** when the user runs `/next-task` or `/run-tasks`, or explicitly asks to continue developing the tasks.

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

## `/run-tasks`

Defined in `.agents/commands/run-tasks.md`. It repeats the `/next-task` workflow in a loop, one task per cycle, with one commit for each task done. It stops when there are no `[ready]` tasks, as soon as a cycle fails, or after the number of completed tasks given as its argument (10 if none is given). It then prints a summary.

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

Always write harness files under `.agents/`. `.opencode` is only a link to that folder: never write through it and never commit it. It is listed in `.gitignore`, so it has to be created again after cloning the repository.

`opencode.json`, at the repository root, sets `build` as the default agent, makes `git push` ask for permission and registers the `task-contract`, `google-sheets` and `local-rag` MCP servers. The `/next-task` and `/run-tasks` commands run with the `orchestrator` agent.

## Project structure

| Path | Content |
|---|---|
| `server.js` | The server: static files from `webs/` and a JSON API under `/api`. It uses only Node modules. |
| `webs/` | The website: `index.html`, `styles.css`, `main.js` (DOM code) and `lliuraments.js` (pure logic, shared by page and server). |
| `data/lliuraments.json` | The application data. The command-line tool reads it too. |
| `tests/` | The tests: `lliuraments.test.mjs` (logic) and `api.test.mjs` (API). |
| `tasks/` | The task files. |
| `.agents/` | The harness: `agents/`, `commands/`, `skills/` and `mcp/`. |
| `PLAN.md` | The implementation plan and the `## Tasks` section. |
| `AGENTS.md` | This guide. |
| `opencode.json` | The OpenCode configuration. |
| `package.json` | Declares ES modules (`"type": "module"`) and the `test` and `start` scripts. |
| `README.md` | The introduction to the project, in Catalan. |
| `cli/` | The command-line tool, a program apart from the web application. |
| `docs/captures/` | Screenshots of the application. |
| `docs/models.md` | The comparison of two models on the same task (T8), in Catalan. |
| `docs/normativa.md` | The school rules on student lateness, quoted from the indexed documents, in Catalan. |
| `documents/` | The originals indexed by `local-rag`. Ignored by git, because the repository is public. |
| `.rag/` | The `local-rag` index and embedding model. Ignored by git. |

The web application has no dependencies and no build step. It starts with `npm start` and opens at `http://localhost:3000`.

## MCP server

`.agents/mcp/task-contract/` is a local MCP server over stdio, with its own `package.json`. Its only dependencies are `@modelcontextprotocol/sdk` and `zod`.

- Its only tool, `submit_task_report`, takes `taskId` (non-empty string), `status` (`"done"`, `"failed"` or `"blocked"`), `changedFiles` and `verification` (arrays of strings) and, optionally, `notes` (string).
- A valid report is appended as a JSON line to `reports.jsonl`, in the folder of `server.js`. An invalid one returns an error that names the failing fields and writes nothing. `reports.jsonl` is ignored by git.
- Install it with `npm --prefix .agents/mcp/task-contract install` and test it with `npm --prefix .agents/mcp/task-contract test`. The root `npm test` does not run its tests.
- The headers of `orchestrator`, `programmer` and `reviewer` do not allow this tool, and the task workflow does not use it.

## Command-line tool

`cli/` answers questions about students and their deliveries with a language model and function calling. It requires Node.js 20 or later, uses ES modules, has no dependencies and no web server, and has its own `package.json`.

Changes to `cli/` do not go through the `/next-task` or `/run-tasks` workflow: make them directly.

| Path | Content |
|---|---|
| `cli/src/app.js` | Loads the settings, takes the question from the command line and runs the function calling loop, with at most 5 model calls. |
| `cli/src/llm.js` | `callModel(messages)`: sends the request to the model. |
| `cli/src/tools.js` | The local functions (`get_student_by_name`, `get_student_summary`, `get_pending_practices`), `TOOLS` and `TOOL_DEFINITIONS`. They read `data/lliuraments.json` on every call, never write to it and return `{ error }` instead of throwing. |
| `cli/settings.env` | The settings, including the API key. Ignored by git: never commit it. |
| `cli/settings.env.example` | The same variables, with an empty API key. |
| `cli/README.md` | How to configure and run the tool, in Catalan. |
| `docs/cli-exemple.md` | An example question and the answer of the course model, in Catalan. |

It runs from `cli/` with `npm start -- "question"`. Unlike the web application, it ends by itself. Each run calls the external service set in `OPENAI_BASE_URL`, which receives the question and the results of the functions, including student data.

In `get_student_summary`, `delivered` counts only the practices delivered on time, whereas the "Lliurats" column of the website also includes the late ones.

The root `npm test` has no tests for `cli/`.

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
- Only the text that the user sees on the website, `docs/cli-exemple.md`, `docs/models.md`, `docs/normativa.md` and the `README.md` files at the root and in `cli/` are in Catalan. The `README.md` of the MCP server is in English. The logs of the command-line tool are in English, and the model answers in the language of the question.
- Replies to the user are in the user's language.

# MCPs

- `github`: used for the issues of the repository. It is not configured in OpenCode on the teacher's computer, so issue #1 was created and closed on the GitHub website.
- `playwright`: used to check the website in a real browser and to take the screenshot in `docs/captures/`. It is not configured in OpenCode on the teacher's computer.
- `task-contract`: the local server of this project, registered in `opencode.json`. See "MCP server" above.
- Google Sheets MCP: edits spreadsheets in the shared Drive folder with the service account at .secrets/google-service-account.json. Do not create spreadsheets; the user creates them.
- local-rag MCP: contains the authoritative project documentation. See the Local RAG section.

The project uses the spreadsheet `Lliuraments` (ID `14RRaDet19FodRGLrrjZLSWQM_KI12AY8XTdBEkOamOs`, tab `Hoja 1`) with one row per student: `Alumne`, `Lliurades` (on time only), `Tard` and `Pendents`. It is a copy written on request: it does not update when `data/lliuraments.json` changes.

The server is registered in `opencode.json` as `google-sheets` and runs with `uvx`, so it needs `uv`. `mcp<2` is pinned there because `mcp-google-sheets` does not start with `mcp` 2.x. The path of the key is absolute: update it if the repository is moved or cloned again. `.secrets/` is ignored by git: never commit it.

# Local RAG

The `local-rag` MCP contains the authoritative project documentation.
For any question about the contents, rules, procedures, policies, agreements or information in the documents, always query `local-rag` before answering.
Use `query_documents` proactively, without requiring the user to mention the RAG.
If the first search is insufficient, search again with related terms and use `read_chunk_neighbors` when more surrounding context is needed.
Do not answer document-specific questions from general model knowledge when the answer can be obtained from the local RAG.
If the answer is not in the documents, say so instead of guessing.

The server runs with `npx -y mcp-local-rag` and requires Node.js 24.22 or later. Its paths in `opencode.json` are absolute: update them if the repository is moved or cloned again. Keep the originals in `documents/`. After changing them, synchronise the index: files that are no longer there are removed from it.
