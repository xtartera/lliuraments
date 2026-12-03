# T01 · Read-only submissions table

Depends on: —

## Goal

The teacher can start the app and see the state of every submission in a read-only table.

## Context

- Build order item 1 in `PLAN.md`. See also its "Data model", "JSON API" and "Folder structure" sections.
- `data/lliuraments.json` already contains sample data. There is no server or website yet.
- The design rules are in the `project-design` skill.

## Do not

- Do not implement adding, changing or deleting students (T02) or practices (T03).
- Do not implement recording or undoing submissions, per-student counts, per-practice percentages or days remaining. They belong to later work.
- Do not add dependencies or a build step.
- Do not edit `data/lliuraments.json`, `PLAN.md`, `AGENTS.md`, `tasks/` or `.agents/`.

## Acceptance criteria

1. **Server.**
   - `server.js` exports `createServer(dataFile)`, which returns the server without making it listen. When the file is run directly, it listens on the port in `PORT`, or 3000, using `data/lliuraments.json`.
   - `GET /api/data` (no request body) reads the data file on each request and responds `200` with the whole data: `practices`, `students` and `deliveries`.
   - `GET /` responds `200` with `webs/index.html`, and the other files in `webs/` are served by their path.
   - A request path with invalid percent-encoding responds `400`. An unknown API route, a missing file or a path that points outside `webs/` responds `404`. Both have the body `{ "error": "message" }`.

2. **Logic.** `webs/lliuraments.js` is an ES module that exports these pure functions:
   - `getDeliveryStatus(data, studentId, practiceId)` returns `{ status, date }`. Without a delivery it is `{ status: "pending", date: null }`. With one, `date` is the delivery date and `status` is `"on-time"` if that date is on or before the due date of the practice, or `"late"` if it is after it.
   - `getStatusLabel(status)` returns `"Lliurat"` for `"on-time"`, `"Tard"` for `"late"` and `"Pendent"` for `"pending"`.
   - `formatDate(isoDate)` takes a `YYYY-MM-DD` string and returns it as `DD/MM/YYYY`.
   - `sortStudentsByName(students)` returns a new array with the students ordered by name, following Catalan alphabetical order.
   - `sortPracticesByDueDate(practices)` returns a new array with the practices ordered by due date, earliest first.

3. **Page.** `webs/index.html`, with `webs/styles.css` and `webs/main.js`:
   - The document title is "Lliuraments · Seguiment de pràctiques", the `h1` is "Lliuraments", the `h2` of the table section is "Taula de lliuraments" and the footer reads "Seguiment de lliuraments de pràctiques".
   - The data comes from `GET /api/data`, requested with `fetch` and `cache: "no-store"`.
   - The table has one row per student and one column per practice. Students are ordered by name and practices by due date. The first column header is "Alumne" and the second is "Grup". Each practice header shows its title and due date.
   - Each practice cell shows a badge with "Lliurat", "Tard" or "Pendent". Cells with a delivery also show its date. Dates are shown as `DD/MM/YYYY`.
   - While loading, the page shows "S'estan carregant les dades…". If the request fails or returns an error, it shows "No s'han pogut carregar les dades."
   - With no students, it shows "Encara no hi ha cap alumne." instead of the table. With no practices, it shows "Encara no hi ha cap pràctica."
   - The page has no buttons or forms.

4. **Tests.** `npm test` passes and includes the tests listed under "Tests".

## Tests

`tests/lliuraments.test.mjs`:

- `getDeliveryStatus`: no delivery, delivery before the due date, on the due date and after it.
- `getStatusLabel`: the three statuses.
- `formatDate`: a date with a one-digit day and month, such as `2026-03-05`.
- `sortStudentsByName`: names with accents and unchanged input.
- `sortPracticesByDueDate`: unordered due dates and unchanged input.

`tests/api.test.mjs`, with `createServer` on port 0 and a temporary copy of the data:

- `GET /api/data` responds `200` with the content of the data file.
- A change made to the temporary file appears in the next `GET /api/data`.
- `GET /` responds `200` with HTML.
- An unknown API route and `GET /..%2fpackage.json` respond `404` with an `error` message.
- A path with invalid percent-encoding, such as `/%E0%A4%A`, responds `400` with an `error` message.
