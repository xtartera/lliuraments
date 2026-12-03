# T06 · Practice summary

Depends on: T01

## Goal

The teacher can see the progress of each practice: its submission percentage and the days remaining until its due date.

## Context

- Build order item 6 in `PLAN.md`. Percentages and days remaining are derived, not stored.
- T01 provides the table, with the title and due date in each practice header.
- The design rules are in the `project-design` skill, including those for practice headers and the footer row.

## Do not

- Do not implement or change student management (T02), practice management (T03), recording submissions (T04) or per-student counts (T05).
- Do not add dependencies or a build step.
- Do not edit `data/lliuraments.json`, `PLAN.md`, `AGENTS.md`, `tasks/` or `.agents/`.

## Acceptance criteria

1. **Server.** This task needs no new route and no change to the API. The values are derived on the page from the response of `GET /api/data`, so there are no new `400` or `404` cases.

2. **Logic.** `webs/lliuraments.js` also exports these pure functions, which do not modify their arguments:
   - `getSubmissionPercentage(data, practiceId)` returns the percentage of students with a submission for that practice, on time or late, rounded to an integer. Without students it returns `0`.
   - `toIsoDate(date)` takes a `Date` and returns its local calendar day as `YYYY-MM-DD`.
   - `getDaysRemaining(dueDate, today)` takes two `YYYY-MM-DD` strings and returns the number of calendar days from `today` to `dueDate`: `0` on the due date and a negative number after it.
   - `getDaysLabel(days)` returns `"Queden {days} dies"` if `days` is greater than 1, `"Queda 1 dia"` if it is 1, `"Venç avui"` if it is 0 and `"Termini vençut"` if it is negative.

3. **Page.**
   - Each practice header shows, next to the due date, the text of `getDaysLabel` for the current day.
   - When there are practices, the table has a footer row whose row header is "Percentatge lliurat". Under each practice it shows the percentage as `{percentage} %`, in a cell with the practice title as `data-label`. The footer cells of other columns are empty.
   - Whenever the table is redrawn, both values are calculated again from the data received.
   - This task adds no buttons or messages.

4. **Tests.** `npm test` passes and includes the tests listed under "Tests".

## Tests

`tests/lliuraments.test.mjs`:

- `getSubmissionPercentage`: none, some and all students, a value that needs rounding, late submissions and no students.
- `toIsoDate`: a date with a one-digit day and month.
- `getDaysRemaining`: before, on and after the due date, across a change of month and of year, and across a daylight saving time change.
- `getDaysLabel`: more than one day, one day, zero and a negative number.

`tests/api.test.mjs`: this task adds no API tests, since it adds no route. The existing ones still pass.
