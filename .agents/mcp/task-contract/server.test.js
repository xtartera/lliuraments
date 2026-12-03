import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateReport } from './server.js';

const validReport = {
  taskId: 'T01',
  status: 'done',
  changedFiles: ['server.js'],
  verification: ['npm test: all tests pass'],
};

test('accepts a valid report', () => {
  assert.deepEqual(validateReport(validReport), { report: validReport });
});

test('rejects an invalid report and names the failing fields', () => {
  const { report, error } = validateReport({ ...validReport, status: 'finished', changedFiles: 'server.js' });
  assert.equal(report, undefined);
  assert.match(error, /status:/);
  assert.match(error, /changedFiles:/);
  assert.doesNotMatch(error, /taskId:/);
});
