# T02 · Manage students

Depends on: T01

## Goal

The teacher can add, change and delete students.

## Context

- Build order item 2 in `PLAN.md`. See also its "Data model" and "JSON API" sections.
- T01 provides the server, `GET /api/data`, `webs/lliuraments.js` and the read-only table.
- The design rules are in the `project-design` skill.

## Do not

- Do not implement adding, changing or deleting practices (T03).
- Do not implement recording or undoing submissions, per-student counts, per-practice percentages or days remaining. They belong to later work.
- Do not add dependencies or a build step.
- Do not edit `data/lliuraments.json` by hand, and do not edit `PLAN.md`, `AGENTS.md`, `tasks/` or `.agents/`.

## Acceptance criteria

1. **Server.**
   - `POST /api/students` with `{ "name": "…", "group": "…" }` adds a student.
   - `PUT /api/students` with `{ "id": 1, "name": "…", "group": "…" }` changes that student.
   - `DELETE /api/students` with `{ "id": 1 }` removes that student and their deliveries.
   - Each successful request saves the data file, writing a temporary file and then renaming it, and responds `200` with the whole updated data.
   - Malformed JSON, a body that is not an object, a body over 100 kB, a missing or empty `name` or `group`, or an `id` that is not a positive integer responds `400`. A positive integer `id` that does not exist responds `404`. Both have the body `{ "error": "message" }` and leave the data file unchanged.

2. **Logic.** `webs/lliuraments.js` also exports these pure functions, which do not modify their arguments:
   - `isValidStudent(fields)` returns `true` if `fields.name` and `fields.group` are strings that are not empty after trimming, and `false` otherwise.
   - `addStudent(data, fields)` takes valid fields and returns new data with the student added, with trimmed `name` and `group` and an `id` one higher than the highest student `id` (1 if there are no students).
   - `updateStudent(data, student)` takes `{ id, name, group }` with valid fields and returns new data with that student changed and the values trimmed, or `null` if the `id` does not exist.
   - `removeStudent(data, id)` returns new data without that student and without their deliveries, or `null` if the `id` does not exist.

3. **Page.**
   - After the table there is a section with the `h2` "Afegeix un alumne", a form with the fields labelled "Nom" and "Grup", and the button "Afegeix l'alumne".
   - Each student row has the buttons "Edita" and "Esborra" next to the name.
   - "Edita" fills the form with the student's values, changes the `h2` to "Edita l'alumne" and shows the buttons "Desa els canvis" and "Cancel·la". "Cancel·la" returns the empty form for adding.
   - "Esborra" asks "Vols esborrar l'alumne {name} i els seus lliuraments?" and deletes only if the teacher confirms.
   - After a successful change, the table is redrawn with the data in the response, without reloading the page, and the form returns empty for adding.
   - If a field is empty, the page shows "Cal omplir el nom i el grup." If the server does not respond or returns an error, it shows "No s'han pogut desar els canvis."

4. **Tests.** `npm test` passes and includes the tests listed under "Tests".

## Tests

`tests/lliuraments.test.mjs`:

- `isValidStudent`: valid fields, and missing, empty, blank and non-string values.
- `addStudent`: new `id`, trimmed values, empty student list and unchanged input.
- `updateStudent`: existing and unknown `id`.
- `removeStudent`: the student and their deliveries are removed, other data is kept, and an unknown `id` returns `null`.

`tests/api.test.mjs`, with a temporary copy of the data:

- `POST`, `PUT` and `DELETE /api/students` respond `200` with the updated data and save it to the file.
- Invalid fields, an invalid `id`, malformed JSON, a non-object body and a body over 100 kB respond `400`.
- `PUT` and `DELETE` with an unknown `id` respond `404`.
- Error responses have an `error` message and leave the file unchanged.
