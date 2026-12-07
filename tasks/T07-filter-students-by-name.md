# T07 · Filter students by name

Depends on: T01

## Goal

The teacher can filter the submissions table by student name.

## Context

- This feature is not in the build order of `PLAN.md`. It comes from the request "Filtrar la taula d'alumnes pel nom". It is tracked in GitHub issue #1, which was created after the implementation.
- The table is drawn by `webs/main.js` from the response of `GET /api/data`.
- The design rules are in the `project-design` skill.

## Do not

- Do not add filters by group, practice or status.
- Do not change the API, the data file or the other features.
- Do not add dependencies or a build step.
- Do not edit `data/lliuraments.json`, `PLAN.md`, `AGENTS.md`, `tasks/` or `.agents/`.

## Acceptance criteria

1. **Server.** This task needs no new route and no change to the API, so there are no new `400` or `404` cases.

2. **Logic.** `webs/lliuraments.js` also exports this pure function, which does not modify its arguments:
   - `filterStudentsByName(students, text)` returns a new array with the students whose name contains `text`, ignoring case, accents and the spaces at the start and end of `text`, in the order received. With an empty or blank `text` it returns all of them.

3. **Page.**
   - In the table section, above the table, there is a text field labelled "Filtra per nom".
   - While the teacher types, the table shows only the matching students, without pressing any button and without reloading the page.
   - If there are students but none matches, the page shows "Cap alumne coincideix amb la cerca." instead of the table, and the field stays visible.
   - The filter is still applied when the table is redrawn after a change.
   - The "Percentatge lliurat" row is still calculated over all the students, and the "Alumne" list of the submission form still shows all of them.

4. **Tests.** `npm test` passes and includes the tests listed under "Tests".

## Tests

`tests/lliuraments.test.mjs`:

- `filterStudentsByName`: empty and blank text, a partial match, different case, accents, surrounding spaces, no match and unchanged input.

`tests/api.test.mjs`: this task adds no API tests, since it adds no route. The existing ones still pass.
