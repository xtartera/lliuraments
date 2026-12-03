import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  addStudent,
  formatDate,
  getDeliveryStatus,
  getStatusLabel,
  isValidStudent,
  removeStudent,
  sortPracticesByDueDate,
  sortStudentsByName,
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
