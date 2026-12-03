# T04 · Record and undo submissions

Depends on: T03

## Goal

The teacher can record a submission with its date and undo a recorded submission after confirming.

## Context

- Build order item 4 in `PLAN.md`. See also its "Data model" and "JSON API" sections.
- T01 provides the table, which already shows each status through `getDeliveryStatus`.
- T03 provides `parseDate` in `webs/lliuraments.js`.
- The design rules are in the `project-design` skill.

## Do not

- Do not change student management (T02) or practice management (T03).
- Do not implement per-student counts (T05), or per-practice percentages and days remaining (T06).
- Do not add dependencies or a build step.
- Do not edit `data/lliuraments.json` by hand, and do not edit `PLAN.md`, `AGENTS.md`, `tasks/` or `.agents/`.

## Acceptance criteria

1. **Server.**
   - `POST /api/deliveries` with `{ "studentId": 1, "practiceId": 1, "date": "YYYY-MM-DD" }` records a submission.
   - `DELETE /api/deliveries/:studentId/:practiceId`, without a body, removes that submission.
   - Each successful request saves the data file, writing a temporary file and then renaming it, and responds `200` with the whole updated data.
   - Malformed JSON, a body that is not an object, a body over 100 kB, a `studentId` or `practiceId` that is not a positive integer (in the body or in the path), a `date` that is not a real date in `YYYY-MM-DD` format, or a submission that is already recorded responds `400`. A student or practice that does not exist, or a `DELETE` of a submission that is not recorded, responds `404`. Both have the body `{ "error": "message" }` and leave the data file unchanged.

2. **Logic.** `webs/lliuraments.js` also exports these pure functions, which do not modify their arguments:
   - `isValidDelivery(fields)` returns `true` if `fields.studentId` and `fields.practiceId` are positive integers and `fields.date` is a real date in `YYYY-MM-DD` format, and `false` otherwise.
   - `hasDelivery(data, studentId, practiceId)` returns `true` if that submission is recorded, and `false` otherwise.
   - `addDelivery(data, fields)` takes valid fields of a submission that is not recorded and returns new data with it added, or `null` if the student or the practice does not exist.
   - `removeDelivery(data, studentId, practiceId)` returns new data without that submission, or `null` if it is not recorded.

3. **Page.**
   - After the table there is a section with the `h2` "Registra un lliurament" and a form with a list labelled "Alumne" (first option "Tria un alumne"), a list labelled "Pràctica" (first option "Tria una pràctica"), a text field labelled "Data de lliurament (DD/MM/AAAA)" and the button "Registra el lliurament". Students are listed by name and practices by due date.
   - Each cell with a submission has the button "Desfés" next to its status and date. A recorded submission has no way to be edited.
   - "Desfés" asks "Vols desfer el lliurament de {name} a la pràctica {title}?" and removes it only if the teacher confirms.
   - After a successful change, the table is redrawn with the data in the response, without reloading the page, and the form is emptied.
   - If a field is missing or the date is not valid, the page shows "Cal triar un alumne i una pràctica i indicar una data vàlida (DD/MM/AAAA)." If the submission is already recorded, it shows "Aquest lliurament ja està registrat." If the server does not respond or returns an error, it shows "No s'han pogut desar els canvis."

4. **Tests.** `npm test` passes and includes the tests listed under "Tests".

## Tests

`tests/lliuraments.test.mjs`:

- `isValidDelivery`: valid fields, an invalid `studentId` and `practiceId`, and a badly formatted or non-existent date.
- `hasDelivery`: a recorded and a missing submission.
- `addDelivery`: the submission is added, an unknown student or practice returns `null` and the input is unchanged.
- `removeDelivery`: only that submission is removed, a missing one returns `null` and the input is unchanged.

`tests/api.test.mjs`, with a temporary copy of the data:

- `POST /api/deliveries` and `DELETE /api/deliveries/:studentId/:practiceId` respond `200` with the updated data and save it to the file.
- Invalid fields, invalid path IDs, a duplicate submission, malformed JSON, a non-object body and a body over 100 kB respond `400`.
- An unknown student or practice and the removal of a missing submission respond `404`.
- Error responses have an `error` message and leave the file unchanged.
