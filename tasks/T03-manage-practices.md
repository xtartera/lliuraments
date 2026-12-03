# T03 · Manage practices

Depends on: T01

## Goal

The teacher can add, change and delete practices, including their due dates.

## Context

- Build order item 3 in `PLAN.md`. See also its "Data model" and "JSON API" sections.
- T01 provides the server, `GET /api/data`, `webs/lliuraments.js` and the table.
- Statuses are derived from the due date, so changing it can change them.
- The design rules are in the `project-design` skill.

## Do not

- Do not implement or change student management (T02).
- Do not implement recording or undoing submissions, per-student counts, per-practice percentages or days remaining. They belong to later work.
- Do not add dependencies or a build step.
- Do not edit `data/lliuraments.json` by hand, and do not edit `PLAN.md`, `AGENTS.md`, `tasks/` or `.agents/`.

## Acceptance criteria

1. **Server.**
   - `POST /api/practices` with `{ "title": "…", "dueDate": "YYYY-MM-DD" }` adds a practice.
   - `PUT /api/practices` with `{ "id": 1, "title": "…", "dueDate": "YYYY-MM-DD" }` changes that practice.
   - `DELETE /api/practices` with `{ "id": 1 }` removes that practice and its deliveries.
   - Each successful request saves the data file, writing a temporary file and then renaming it, and responds `200` with the whole updated data.
   - Malformed JSON, a body that is not an object, a body over 100 kB, a missing or empty `title`, a `dueDate` that is not a real date in `YYYY-MM-DD` format, or an `id` that is not a positive integer responds `400`. A positive integer `id` that does not exist responds `404`. Both have the body `{ "error": "message" }` and leave the data file unchanged.

2. **Logic.** `webs/lliuraments.js` also exports these pure functions, which do not modify their arguments:
   - `parseDate(text)` takes a `DD/MM/YYYY` string and returns it as `YYYY-MM-DD`, or `null` if the format is wrong or the date does not exist.
   - `isValidPractice(fields)` returns `true` if `fields.title` is a string that is not empty after trimming and `fields.dueDate` is a real date in `YYYY-MM-DD` format, and `false` otherwise.
   - `addPractice(data, fields)` takes valid fields and returns new data with the practice added, with a trimmed `title` and an `id` one higher than the highest practice `id` (1 if there are no practices).
   - `updatePractice(data, practice)` takes `{ id, title, dueDate }` with valid fields and returns new data with that practice changed and the title trimmed, or `null` if the `id` does not exist.
   - `removePractice(data, id)` returns new data without that practice and without its deliveries, or `null` if the `id` does not exist.

3. **Page.**
   - After the table there is a section with the `h2` "Afegeix una pràctica", a form with the fields labelled "Títol" and "Data límit (DD/MM/AAAA)" (a text field), and the button "Afegeix la pràctica".
   - Each practice header has the buttons "Edita" and "Esborra".
   - "Edita" fills the form with the practice's values, with the date as `DD/MM/YYYY`, changes the `h2` to "Edita la pràctica" and shows the buttons "Desa els canvis" and "Cancel·la". "Cancel·la" returns the empty form for adding.
   - "Esborra" asks "Vols esborrar la pràctica {title} i els seus lliuraments?" and deletes only if the teacher confirms.
   - After a successful change, the table, including its statuses, is redrawn with the data in the response, without reloading the page, and the form returns empty for adding.
   - If the title is empty or the date is not valid, the page shows "Cal indicar un títol i una data límit vàlida (DD/MM/AAAA)." If the server does not respond or returns an error, it shows "No s'han pogut desar els canvis."

4. **Tests.** `npm test` passes and includes the tests listed under "Tests".

## Tests

`tests/lliuraments.test.mjs`:

- `parseDate`: a valid date, a wrong format and a date that does not exist, such as `31/02/2026`.
- `isValidPractice`: valid fields, a blank or non-string title, and a badly formatted or non-existent due date.
- `addPractice`: new `id`, trimmed title, empty practice list and unchanged input.
- `updatePractice`: existing and unknown `id`, and a new due date that changes a delivery status.
- `removePractice`: the practice and its deliveries are removed, other data is kept, and an unknown `id` returns `null`.

`tests/api.test.mjs`, with a temporary copy of the data:

- `POST`, `PUT` and `DELETE /api/practices` respond `200` with the updated data and save it to the file.
- Invalid fields, an invalid `id`, malformed JSON, a non-object body and a body over 100 kB respond `400`.
- `PUT` and `DELETE` with an unknown `id` respond `404`.
- Error responses have an `error` message and leave the file unchanged.
