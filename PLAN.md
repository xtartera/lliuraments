# Lliuraments — implementation plan

## Objective

Build a polished, responsive, accessible web app for one teacher to track a class’s practice submissions. It runs locally with Node.js, uses only built-in `node:http` and `node:fs` on the server, requires no dependencies or build step, and stores its data in `data/lliuraments.json`.

## Folder structure

```text
.
├── server.js                 # Static file server and JSON API
├── package.json              # npm start and Node test scripts
├── data/
│   └── lliuraments.json      # Persisted application data
├── webs/
│   ├── index.html
│   ├── styles.css
│   ├── main.js               # DOM code and API calls
│   └── lliuraments.js        # Pure app logic, an ES module shared by page and server
└── tests/
    ├── lliuraments.test.mjs
    └── api.test.mjs
```

## Data model

Store exactly three lists in `data/lliuraments.json`:

```json
{
  "practices": [
    { "id": 1, "title": "Practice title", "dueDate": "2026-12-15" }
  ],
  "students": [
    { "id": 1, "name": "Student name", "group": "Group name" }
  ],
  "deliveries": [
    { "studentId": 1, "practiceId": 1, "date": "2026-12-14" }
  ]
}
```

IDs are positive integers; dates use `YYYY-MM-DD`. A submission dated on or before the due date is on time; one dated after it is late. Statuses, counts, percentages, and days remaining are derived rather than stored.

## JSON API

- `GET /api/data` — return the whole data (the three lists). The page requests it with `fetch` and `cache: "no-store"`, and derives statuses and summaries with `webs/lliuraments.js`. The page never reads the JSON file directly and has no data hard-coded in its code or HTML.
- `POST`, `PUT`, and `DELETE /api/students` — add, update, and remove students.
- `POST`, `PUT`, and `DELETE /api/practices` — add, update, and remove practices.
- `POST /api/deliveries` — record a submission with its date; reject duplicate or invalid submissions.
- `DELETE /api/deliveries/:studentId/:practiceId` — remove a recorded submission after the UI’s confirmation step.
- Every successful write is persisted to the JSON data file and responds `200` with the whole updated data.
- Invalid data or malformed JSON gets a `400`, and a route or ID that does not exist gets a `404`, always with the body `{ "error": "message" }` and without changing anything. Request bodies over 100 kB are not accepted.

## Test strategy

**Automated, using Node’s built-in test runner (`node --test`):**

- Test the pure domain rules for pending/on-time/late status, due-date boundaries, days remaining, per-student counts, and per-practice completion percentages.
- Test validation of IDs and dates, duplicate submissions, and removal behavior.
- Exercise API success and error responses, and verify that changes persist to the data file.

**Manual review:**

- Check the table and editing flows at desktop and mobile sizes.
- Use keyboard-only navigation to check focus order, controls, and status communication; inspect contrast and screen-reader labels.
- Confirm that a recorded submission cannot be edited in place and that undo requires explicit confirmation.

## Build order

1. The teacher can start the server with `npm start`, open `http://localhost:3000`, and see a read-only table with students as rows and practices as columns.
2. The teacher can add, change, and delete students.
3. The teacher can add, change, and delete practices, including their due dates.
4. The teacher can record a submission date and see whether each cell is pending, on time, or late; undoing a recorded submission requires confirmation.
5. The teacher can see each student’s submitted, late, and pending practice counts.
6. The teacher can see each practice’s submission percentage and the days remaining until its due date.

## Tasks

- 1:[done] T01 · Read-only submissions table — tasks/T01-submissions-table.md
- 2:[done] T02 · Manage students — tasks/T02-manage-students.md
- 3:[done] T03 · Manage practices — tasks/T03-manage-practices.md
- 4:[done] T04 · Record and undo submissions — tasks/T04-record-submissions.md
- 5:[done] T05 · Student summary — tasks/T05-student-summary.md
- 6:[done] T06 · Practice summary — tasks/T06-practice-summary.md
- 7:[done] T07 · Filter students by name — tasks/T07-filter-students-by-name.md
- 8:[ready] T08 · Late total in the header — tasks/T08-late-total-header.md
