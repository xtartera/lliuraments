---
name: code-review
description: How to review changes in this app, built with HTML, CSS, JavaScript and a Node server, all without dependencies. Use it whenever the changes made for a task have to be reviewed or validated.
---

# Code review

Review the changes made for the current task. Run the checks below in this order.

## Checks

1. **Acceptance criteria.** Every acceptance criterion of the current task is met. Check them one by one and state the evidence for each. A feature added by the task is visible on the page, not only in the tests.
2. **No regressions.** The features that already existed still work. Run `npm test` and include its output in the report. All tests pass, not only the new ones; otherwise the task is not done. Never run `npm start`: it never ends.
3. **Data only through the API.** The page gets and saves data only through the server API. No data is hard-coded in the page, its HTML or its scripts, and the page never reads the JSON file directly.
   - The data comes from `GET /api/data`, requested with `fetch` and `cache: "no-store"`.
   - After each change, the page is redrawn with the data returned by the server, without reloading.
   - If the server does not respond or returns an error, a visible message appears instead of a blank page.
4. **Server.** The server validates everything it receives, answers with the correct HTTP status code and never serves files from outside `webs/`. Consider path traversal, including encoded paths.
   - `server.js` uses only Node modules and exports `createServer(dataFile)`, which returns the server without making it listen. It listens only when run directly, on `PORT` or 3000, with `data/lliuraments.json`.
   - The data file is read on every request and saved on every change, through a temporary file that is then renamed. No copy of the data is kept in memory.
   - Every successful write responds `200` with the whole updated data.
   - Invalid data or malformed JSON gets a `400`, and a route or ID that does not exist gets a `404`, always with the body `{ "error": "message" }` and without changing anything.
   - Request bodies over 100 kB are not accepted.
5. **Safe insertion of text.** Text that comes from the data is inserted into the page with `textContent`, never with `innerHTML`.
6. **Design.** The page follows the rules of the `project-design` skill. Read them in `.agents/skills/project-design/SKILL.md`. The text the user sees is in Catalan, delivery statuses are always "Lliurat", "Tard" and "Pendent", and dates are shown as DD/MM/YYYY (for example, 05/03/2026).
7. **Code quality.** The code is simple and readable, with no dead code and no `console.log`.
   - The website files are in `webs/` (`index.html`, `styles.css`, `main.js`, `lliuraments.js`), never at the repository root. There are no dependencies.
   - The app logic is in pure functions in `webs/lliuraments.js`, an ES module used by both the page and the server, separate from the DOM and server code.
   - The logic tests are in `tests/lliuraments.test.mjs`, using `node:test` and `node:assert`. The API tests are in `tests/api.test.mjs`: they start `createServer` on port 0 with a temporary copy of the data, use `fetch` and close the server when they finish. No test modifies `data/lliuraments.json`.

## How to fix

- Prefer small, specific fixes.
- Avoid large refactors.
- For each problem, give the file, what is wrong and the smallest change that would fix it.
