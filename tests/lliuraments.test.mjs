import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { formatDate, getDeliveryStatus, getStatusLabel } from '../webs/lliuraments.js';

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
