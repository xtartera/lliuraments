# T08 · Late total in the header

Depends on: T01

## Goal

The page header shows how many deliveries were handed in late, counting all students and all practices.

## Context

- This is a small task made to compare models (see `docs/models.md`). It is not part of the original build order.
- A delivery is late when its date is after the due date of its practice. `getDeliveryStatus` in `webs/lliuraments.js` already returns `late` for it.
- The page is drawn by `webs/main.js` from the response of `GET /api/data`.
- The design rules are in the `project-design` skill.

## Do not

- Do not change the API, the data file or the existing columns of the table.
- Do not add filters, new routes or dependencies, or a build step.
- Do not edit `data/lliuraments.json`, `PLAN.md`, `AGENTS.md`, `tasks/` or `.agents/`.

## Acceptance criteria

1. **Server.** This task needs no new route and no change to the API, so there are no new `400` or `404` cases.

2. **Logic.** `webs/lliuraments.js` also exports this pure function, which does not modify its argument:
   - `getLateTotal(data)` returns the number of deliveries of `data.deliveries` whose status is `late`. With no deliveries it returns `0`.

3. **Page.**
   - The `<header>` shows, next to the title, the text "Lliuraments tard: N", where `N` is the result of `getLateTotal`.
   - The number is updated when the data change (a delivery is added or removed) without reloading the page.
   - While the data are loading, or if they fail to load, the header shows no number.

4. **Tests.** `npm test` passes and includes the tests listed under "Tests".

## Tests

`tests/lliuraments.test.mjs`:

- `getLateTotal`: no deliveries, only on-time deliveries, one late delivery, a delivery on the due date (on time), several late deliveries from different students, and unchanged input.

`tests/api.test.mjs`: this task adds no API tests, since it adds no route. The existing ones still pass.
