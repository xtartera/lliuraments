# T05 · Student summary

Depends on: T01

## Goal

The teacher can see how many practices each student has submitted, submitted late and still pending.

## Context

- Build order item 5 in `PLAN.md`. Counts are derived, not stored.
- T01 provides the table and `getDeliveryStatus`.
- The design rules are in the `project-design` skill, including those for summary columns.

## Do not

- Do not implement or change student management (T02), practice management (T03) or recording submissions (T04).
- Do not implement per-practice percentages or days remaining (T06).
- Do not add dependencies or a build step.
- Do not edit `data/lliuraments.json`, `PLAN.md`, `AGENTS.md`, `tasks/` or `.agents/`.

## Acceptance criteria

1. **Server.** This task needs no new route and no change to the API. The counts are derived on the page from the response of `GET /api/data`, so there are no new `400` or `404` cases.

2. **Logic.** `webs/lliuraments.js` also exports this pure function, which does not modify its arguments:
   - `getStudentSummary(data, studentId)` returns `{ submitted, late, pending }` over all the practices: `submitted` counts those with a submission, on time or late; `late` counts those submitted late; `pending` counts those without a submission.

3. **Page.**
   - After the practice columns, the table has three columns with the headers "Lliurats", "Tard" and "Pendents".
   - Each student row shows its three counts, and each of these cells has the header of its column as `data-label`.
   - "Lliurats" includes the late submissions.
   - Whenever the table is redrawn, the counts are calculated again from the data received.
   - This task adds no buttons or messages.

4. **Tests.** `npm test` passes and includes the tests listed under "Tests".

## Tests

`tests/lliuraments.test.mjs`:

- `getStudentSummary`: a student with on-time, late and pending practices, a student without submissions, data without practices and unchanged input.

`tests/api.test.mjs`: this task adds no API tests, since it adds no route. The existing ones still pass.
