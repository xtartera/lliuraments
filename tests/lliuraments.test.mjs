import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  addDelivery,
  addPractice,
  addStudent,
  filterStudentsByName,
  formatDate,
  getDaysLabel,
  getDaysRemaining,
  getDeliveryStatus,
  getLateTotal,
  getStatusLabel,
  getStudentSummary,
  getSubmissionPercentage,
  hasDelivery,
  isValidDelivery,
  isValidPractice,
  isValidStudent,
  parseDate,
  removeDelivery,
  removePractice,
  removeStudent,
  sortPracticesByDueDate,
  sortStudentsByName,
  toIsoDate,
  updatePractice,
  updateStudent,
} from '../webs/lliuraments.js';

function dataWithDelivery(date) {
  return {
    practices: [{ id: 1, title: 'Practice', dueDate: '2026-12-10' }],
    students: [{ id: 1, name: 'Student', group: 'Group' }],
    deliveries: date ? [{ studentId: 1, practiceId: 1, date }] : [],
  };
}

describe('getDeliveryStatus', () => {
  test('is pending without a delivery', () => {
    assert.deepEqual(getDeliveryStatus(dataWithDelivery(null), 1, 1), { status: 'pending', date: null });
  });

  const cases = [
    ['before the due date', '2026-12-09', 'on-time'],
    ['on the due date', '2026-12-10', 'on-time'],
    ['after the due date', '2026-12-11', 'late'],
  ];
  for (const [name, date, status] of cases) {
    test(`is ${status} when delivered ${name}`, () => {
      assert.deepEqual(getDeliveryStatus(dataWithDelivery(date), 1, 1), { status, date });
    });
  }
});

test('getStatusLabel returns the Catalan label of each status', () => {
  assert.equal(getStatusLabel('on-time'), 'Lliurat');
  assert.equal(getStatusLabel('late'), 'Tard');
  assert.equal(getStatusLabel('pending'), 'Pendent');
});

test('formatDate keeps the leading zeros of day and month', () => {
  assert.equal(formatDate('2026-03-05'), '05/03/2026');
});

test('sortStudentsByName orders names with accents without changing the input', () => {
  const students = [{ name: 'Marc' }, { name: 'Èric' }, { name: 'Aina' }, { name: 'Fina' }];
  const sorted = sortStudentsByName(students);
  assert.deepEqual(sorted.map((student) => student.name), ['Aina', 'Èric', 'Fina', 'Marc']);
  assert.equal(students[0].name, 'Marc');
});

test('sortPracticesByDueDate orders by due date without changing the input', () => {
  const practices = [{ dueDate: '2026-12-18' }, { dueDate: '2026-11-28' }, { dueDate: '2026-12-10' }];
  const sorted = sortPracticesByDueDate(practices);
  assert.deepEqual(sorted.map((practice) => practice.dueDate), ['2026-11-28', '2026-12-10', '2026-12-18']);
  assert.equal(practices[0].dueDate, '2026-12-18');
});

test('isValidStudent requires a name and a group with text', () => {
  assert.equal(isValidStudent({ name: 'Name', group: 'Group' }), true);
  for (const value of [undefined, '', '   ', 5]) {
    assert.equal(isValidStudent({ name: value, group: 'Group' }), false);
    assert.equal(isValidStudent({ name: 'Name', group: value }), false);
  }
});

describe('student changes', () => {
  const data = {
    practices: [],
    students: [{ id: 1, name: 'First', group: 'A' }, { id: 4, name: 'Second', group: 'A' }],
    deliveries: [{ studentId: 1, practiceId: 1, date: '2026-01-01' }, { studentId: 4, practiceId: 1, date: '2026-01-02' }],
  };
  const original = structuredClone(data);

  test('addStudent uses the next id and trims the values', () => {
    assert.deepEqual(addStudent(data, { name: ' New ', group: ' B ' }).students.at(-1), { id: 5, name: 'New', group: 'B' });
    assert.equal(addStudent({ ...data, students: [] }, { name: 'New', group: 'B' }).students[0].id, 1);
    assert.deepEqual(data, original);
  });

  test('updateStudent changes an existing student only', () => {
    const updated = updateStudent(data, { id: 4, name: ' Changed ', group: 'B' });
    assert.deepEqual(updated.students, [data.students[0], { id: 4, name: 'Changed', group: 'B' }]);
    assert.equal(updateStudent(data, { id: 9, name: 'Changed', group: 'B' }), null);
    assert.deepEqual(data, original);
  });

  test('removeStudent removes the student and their deliveries', () => {
    const updated = removeStudent(data, 1);
    assert.deepEqual(updated.students, [data.students[1]]);
    assert.deepEqual(updated.deliveries, [data.deliveries[1]]);
    assert.equal(removeStudent(data, 9), null);
    assert.deepEqual(data, original);
  });
});

test('parseDate accepts only existing dates as DD/MM/YYYY', () => {
  assert.equal(parseDate('05/03/2026'), '2026-03-05');
  for (const text of ['2026-03-05', '5/3/2026', '31/02/2026', '01/13/2026', '']) {
    assert.equal(parseDate(text), null, text);
  }
});

test('isValidPractice requires a title and an existing due date', () => {
  assert.equal(isValidPractice({ title: 'Title', dueDate: '2026-03-05' }), true);
  for (const title of [undefined, '  ', 5]) {
    assert.equal(isValidPractice({ title, dueDate: '2026-03-05' }), false);
  }
  for (const dueDate of [undefined, null, '05/03/2026', '2026-02-31', '2026-13-01']) {
    assert.equal(isValidPractice({ title: 'Title', dueDate }), false);
  }
});

describe('practice changes', () => {
  const data = {
    practices: [{ id: 1, title: 'First', dueDate: '2026-01-10' }, { id: 3, title: 'Second', dueDate: '2026-02-10' }],
    students: [{ id: 1, name: 'Student', group: 'A' }],
    deliveries: [{ studentId: 1, practiceId: 1, date: '2026-01-09' }, { studentId: 1, practiceId: 3, date: '2026-02-09' }],
  };
  const original = structuredClone(data);
  const fields = { title: ' New ', dueDate: '2026-03-01' };

  test('addPractice uses the next id and trims the title', () => {
    assert.deepEqual(addPractice(data, fields).practices.at(-1), { id: 4, title: 'New', dueDate: '2026-03-01' });
    assert.equal(addPractice({ ...data, practices: [] }, fields).practices[0].id, 1);
    assert.deepEqual(data, original);
  });

  test('updatePractice changes an existing practice, and with it the status', () => {
    const updated = updatePractice(data, { id: 1, title: ' First ', dueDate: '2026-01-01' });
    assert.deepEqual(updated.practices[0], { id: 1, title: 'First', dueDate: '2026-01-01' });
    assert.equal(getDeliveryStatus(updated, 1, 1).status, 'late');
    assert.equal(updatePractice(data, { id: 9, ...fields }), null);
    assert.deepEqual(data, original);
  });

  test('removePractice removes the practice and its deliveries', () => {
    const updated = removePractice(data, 1);
    assert.deepEqual(updated.practices, [data.practices[1]]);
    assert.deepEqual(updated.deliveries, [data.deliveries[1]]);
    assert.equal(removePractice(data, 9), null);
    assert.deepEqual(data, original);
  });
});

test('isValidDelivery requires two ids and an existing date', () => {
  const valid = { studentId: 1, practiceId: 2, date: '2026-03-05' };
  assert.equal(isValidDelivery(valid), true);
  for (const id of [undefined, 0, 1.5, '1']) {
    assert.equal(isValidDelivery({ ...valid, studentId: id }), false);
    assert.equal(isValidDelivery({ ...valid, practiceId: id }), false);
  }
  for (const date of [undefined, null, '05/03/2026', '2026-02-31']) {
    assert.equal(isValidDelivery({ ...valid, date }), false);
  }
});

describe('delivery changes', () => {
  const data = {
    practices: [{ id: 1, title: 'First', dueDate: '2026-01-10' }, { id: 2, title: 'Second', dueDate: '2026-02-10' }],
    students: [{ id: 1, name: 'Student', group: 'A' }],
    deliveries: [{ studentId: 1, practiceId: 1, date: '2026-01-09' }],
  };
  const original = structuredClone(data);
  const fields = { studentId: 1, practiceId: 2, date: '2026-02-09' };

  test('hasDelivery finds recorded submissions only', () => {
    assert.equal(hasDelivery(data, 1, 1), true);
    assert.equal(hasDelivery(data, 1, 2), false);
  });

  test('addDelivery adds the submission of an existing student and practice', () => {
    assert.deepEqual(addDelivery(data, fields).deliveries, [...data.deliveries, fields]);
    assert.equal(addDelivery(data, { ...fields, studentId: 9 }), null);
    assert.equal(addDelivery(data, { ...fields, practiceId: 9 }), null);
    assert.deepEqual(data, original);
  });

  test('removeDelivery removes only that submission', () => {
    const two = addDelivery(data, fields);
    assert.deepEqual(removeDelivery(two, 1, 1).deliveries, [fields]);
    assert.equal(removeDelivery(data, 1, 2), null);
    assert.deepEqual(data, original);
  });
});

describe('getStudentSummary', () => {
  const data = {
    practices: [1, 2, 3].map((id) => ({ id, title: 'Practice', dueDate: '2026-01-10' })),
    students: [{ id: 1, name: 'First', group: 'A' }, { id: 2, name: 'Second', group: 'A' }],
    deliveries: [{ studentId: 1, practiceId: 1, date: '2026-01-09' }, { studentId: 1, practiceId: 2, date: '2026-01-11' }],
  };
  const original = structuredClone(data);

  test('counts submitted, late and pending practices', () => {
    assert.deepEqual(getStudentSummary(data, 1), { submitted: 2, late: 1, pending: 1 });
    assert.deepEqual(getStudentSummary(data, 2), { submitted: 0, late: 0, pending: 3 });
    assert.deepEqual(data, original);
  });

  test('is all zeros without practices', () => {
    assert.deepEqual(getStudentSummary({ ...data, practices: [] }, 1), { submitted: 0, late: 0, pending: 0 });
  });
});

test('getSubmissionPercentage rounds the share of students who submitted', () => {
  const students = [1, 2, 3].map((id) => ({ id, name: 'Student', group: 'A' }));
  const data = {
    practices: [{ id: 1, title: 'Practice', dueDate: '2026-01-10' }],
    students,
    deliveries: [],
  };
  const deliveries = students.map((student) => ({ studentId: student.id, practiceId: 1, date: '2026-02-01' }));
  assert.equal(getSubmissionPercentage(data, 1), 0);
  assert.equal(getSubmissionPercentage({ ...data, deliveries: deliveries.slice(0, 1) }, 1), 33);
  assert.equal(getSubmissionPercentage({ ...data, deliveries: deliveries.slice(0, 2) }, 1), 67);
  assert.equal(getSubmissionPercentage({ ...data, deliveries }, 1), 100);
  assert.equal(getSubmissionPercentage({ ...data, students: [] }, 1), 0);
});

test('toIsoDate returns the local calendar day', () => {
  assert.equal(toIsoDate(new Date(2026, 2, 5, 23, 30)), '2026-03-05');
});

test('getDaysRemaining counts calendar days', () => {
  assert.equal(getDaysRemaining('2026-12-10', '2026-12-03'), 7);
  assert.equal(getDaysRemaining('2026-12-10', '2026-12-10'), 0);
  assert.equal(getDaysRemaining('2026-12-10', '2026-12-12'), -2);
  assert.equal(getDaysRemaining('2026-03-02', '2026-02-27'), 3);
  assert.equal(getDaysRemaining('2027-01-02', '2026-12-30'), 3);
  assert.equal(getDaysRemaining('2026-03-30', '2026-03-28'), 2);
});

test('getDaysLabel describes the days remaining', () => {
  assert.equal(getDaysLabel(7), 'Queden 7 dies');
  assert.equal(getDaysLabel(1), 'Queda 1 dia');
  assert.equal(getDaysLabel(0), 'Venç avui');
  assert.equal(getDaysLabel(-1), 'Termini vençut');
});

describe('filterStudentsByName', () => {
  const students = [{ name: 'Júlia Ferrer' }, { name: 'Aina Soler' }, { name: 'Marc Vidal' }];
  const original = structuredClone(students);
  const names = (text) => filterStudentsByName(students, text).map((student) => student.name);

  test('returns all the students for empty or blank text', () => {
    assert.deepEqual(filterStudentsByName(students, ''), students);
    assert.deepEqual(filterStudentsByName(students, '   '), students);
    assert.notEqual(filterStudentsByName(students, ''), students);
  });

  test('matches part of the name, ignoring case, accents and surrounding spaces', () => {
    assert.deepEqual(names('ol'), ['Aina Soler']);
    assert.deepEqual(names('MARC'), ['Marc Vidal']);
    assert.deepEqual(names('julia'), ['Júlia Ferrer']);
    assert.deepEqual(names('  vidal '), ['Marc Vidal']);
    assert.deepEqual(names('er'), ['Júlia Ferrer', 'Aina Soler']);
  });

  test('returns nothing without a match and does not modify the input', () => {
    assert.deepEqual(names('xyz'), []);
    assert.deepEqual(students, original);
  });
});

describe('getLateTotal', () => {
  const practices = [
    { id: 1, title: 'First', dueDate: '2026-01-10' },
    { id: 2, title: 'Second', dueDate: '2026-02-10' },
  ];
  const students = [
    { id: 1, name: 'Aina', group: 'A' },
    { id: 2, name: 'Marc', group: 'A' },
  ];

  test('returns 0 with no deliveries', () => {
    const data = { practices, students, deliveries: [] };
    assert.equal(getLateTotal(data), 0);
  });

  test('returns 0 with only on-time deliveries', () => {
    const data = {
      practices,
      students,
      deliveries: [
        { studentId: 1, practiceId: 1, date: '2026-01-09' },
        { studentId: 2, practiceId: 2, date: '2026-02-10' },
      ],
    };
    assert.equal(getLateTotal(data), 0);
  });

  test('counts one late delivery', () => {
    const data = {
      practices,
      students,
      deliveries: [{ studentId: 1, practiceId: 1, date: '2026-01-11' }],
    };
    assert.equal(getLateTotal(data), 1);
  });

  test('counts a delivery on the due date as on time', () => {
    const data = {
      practices,
      students,
      deliveries: [{ studentId: 1, practiceId: 1, date: '2026-01-10' }],
    };
    assert.equal(getLateTotal(data), 0);
  });

  test('counts several late deliveries from different students', () => {
    const data = {
      practices,
      students,
      deliveries: [
        { studentId: 1, practiceId: 1, date: '2026-01-11' },
        { studentId: 2, practiceId: 1, date: '2026-01-12' },
        { studentId: 1, practiceId: 2, date: '2026-02-09' },
      ],
    };
    assert.equal(getLateTotal(data), 2);
  });

  test('does not modify its input', () => {
    const data = {
      practices,
      students,
      deliveries: [
        { studentId: 1, practiceId: 1, date: '2026-01-11' },
        { studentId: 2, practiceId: 2, date: '2026-02-10' },
      ],
    };
    const original = structuredClone(data);
    assert.equal(getLateTotal(data), 1);
    assert.deepEqual(data, original);
  });
});
