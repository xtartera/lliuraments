import assert from 'node:assert/strict';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { createServer } from '../server.js';

describe('API', () => {
  let directory;
  let dataFile;
  let server;
  let baseUrl;

  before(async () => {
    directory = await mkdtemp(join(tmpdir(), 'lliuraments-'));
    dataFile = join(directory, 'data.json');
    server = createServer(dataFile);
    await new Promise((resolve) => server.listen(0, resolve));
    baseUrl = `http://localhost:${server.address().port}`;
  });

  beforeEach(async () => {
    await copyFile(new URL('../data/lliuraments.json', import.meta.url), dataFile);
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await rm(directory, { recursive: true });
  });

  async function readData() {
    return JSON.parse(await readFile(dataFile, 'utf8'));
  }

  async function assertError(path, statusCode) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, statusCode);
    const body = await response.json();
    assert.equal(typeof body.error, 'string');
  }

  async function write(method, path, body) {
    const text = typeof body === 'string' ? body : JSON.stringify(body);
    const response = await fetch(`${baseUrl}${path}`, { method, body: text });
    return { status: response.status, body: await response.json() };
  }

  async function assertSaved(method, path, body) {
    const result = await write(method, path, body);
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, await readData());
    return result.body;
  }

  async function assertRejected(method, path, body, statusCode) {
    const unchanged = await readFile(dataFile, 'utf8');
    const result = await write(method, path, body);
    assert.equal(result.status, statusCode, `${method} ${path} ${String(JSON.stringify(body)).slice(0, 80)}`);
    assert.equal(typeof result.body.error, 'string');
    assert.equal(await readFile(dataFile, 'utf8'), unchanged);
  }

  const oversizedBody = JSON.stringify({ id: 1, name: 'x'.repeat(100_001), group: 'A' });
  const badBodies = ['{', '[]', 'null', '"text"', oversizedBody];

  test('POST, PUT and DELETE /api/students save and respond with the data', async () => {
    const added = await assertSaved('POST', '/api/students', { name: ' New ', group: 'B' });
    assert.deepEqual(added.students.at(-1), { id: 6, name: 'New', group: 'B' });
    const changed = await assertSaved('PUT', '/api/students', { id: 6, name: 'Changed', group: 'C' });
    assert.deepEqual(changed.students.at(-1), { id: 6, name: 'Changed', group: 'C' });
    const removed = await assertSaved('DELETE', '/api/students', { id: 1 });
    assert.equal(removed.students.some((student) => student.id === 1), false);
    assert.equal(removed.deliveries.some((delivery) => delivery.studentId === 1), false);
  });

  test('invalid student requests respond 400', async () => {
    for (const method of ['POST', 'PUT', 'DELETE']) {
      for (const body of badBodies) {
        await assertRejected(method, '/api/students', body, 400);
      }
    }
    await assertRejected('POST', '/api/students', { name: ' ', group: 'A' }, 400);
    await assertRejected('POST', '/api/students', { name: 'Name' }, 400);
    await assertRejected('PUT', '/api/students', { id: 1, name: 'Name', group: '' }, 400);
    for (const id of [undefined, 0, -1, 1.5, '1']) {
      await assertRejected('PUT', '/api/students', { id, name: 'Name', group: 'A' }, 400);
      await assertRejected('DELETE', '/api/students', { id }, 400);
    }
  });

  test('unknown students respond 404', async () => {
    await assertRejected('PUT', '/api/students', { id: 99, name: 'Name', group: 'A' }, 404);
    await assertRejected('DELETE', '/api/students', { id: 99 }, 404);
  });

  test('POST, PUT and DELETE /api/practices save and respond with the data', async () => {
    const added = await assertSaved('POST', '/api/practices', { title: ' New ', dueDate: '2026-12-30' });
    assert.deepEqual(added.practices.at(-1), { id: 4, title: 'New', dueDate: '2026-12-30' });
    const changed = await assertSaved('PUT', '/api/practices', { id: 4, title: 'Changed', dueDate: '2027-01-15' });
    assert.deepEqual(changed.practices.at(-1), { id: 4, title: 'Changed', dueDate: '2027-01-15' });
    const removed = await assertSaved('DELETE', '/api/practices', { id: 1 });
    assert.equal(removed.practices.some((practice) => practice.id === 1), false);
    assert.equal(removed.deliveries.some((delivery) => delivery.practiceId === 1), false);
  });

  test('invalid practice requests respond 400', async () => {
    const valid = { title: 'Title', dueDate: '2026-12-30' };
    for (const method of ['POST', 'PUT', 'DELETE']) {
      for (const body of badBodies) {
        await assertRejected(method, '/api/practices', body, 400);
      }
    }
    await assertRejected('POST', '/api/practices', { ...valid, title: ' ' }, 400);
    await assertRejected('POST', '/api/practices', { title: 'Title' }, 400);
    await assertRejected('PUT', '/api/practices', { id: 1, ...valid, dueDate: '2026-02-31' }, 400);
    for (const id of [undefined, 0, 1.5, '1']) {
      await assertRejected('PUT', '/api/practices', { id, ...valid }, 400);
      await assertRejected('DELETE', '/api/practices', { id }, 400);
    }
  });

  test('unknown practices respond 404', async () => {
    await assertRejected('PUT', '/api/practices', { id: 99, title: 'Title', dueDate: '2026-12-30' }, 404);
    await assertRejected('DELETE', '/api/practices', { id: 99 }, 404);
  });

  test('submissions can be recorded and removed', async () => {
    const delivery = { studentId: 4, practiceId: 1, date: '2026-12-01' };
    const added = await assertSaved('POST', '/api/deliveries', { ...delivery });
    assert.deepEqual(added.deliveries.at(-1), delivery);
    const removed = await assertSaved('DELETE', '/api/deliveries/4/1', '');
    assert.equal(removed.deliveries.some((item) => item.studentId === 4), false);
  });

  test('invalid and duplicate submissions respond 400', async () => {
    const valid = { studentId: 4, practiceId: 1, date: '2026-12-01' };
    for (const body of badBodies) {
      await assertRejected('POST', '/api/deliveries', body, 400);
    }
    for (const fields of [{ studentId: 0 }, { practiceId: '1' }, { date: '2026-02-31' }, { studentId: 1 }]) {
      await assertRejected('POST', '/api/deliveries', { ...valid, ...fields }, 400);
    }
    for (const path of ['/api/deliveries/0/1', '/api/deliveries/1/x', '/api/deliveries/1.5/1']) {
      await assertRejected('DELETE', path, '', 400);
    }
  });

  test('unknown students, practices and submissions respond 404', async () => {
    await assertRejected('POST', '/api/deliveries', { studentId: 99, practiceId: 1, date: '2026-12-01' }, 404);
    await assertRejected('POST', '/api/deliveries', { studentId: 1, practiceId: 99, date: '2026-12-01' }, 404);
    await assertRejected('DELETE', '/api/deliveries/4/1', '', 404);
  });

  test('GET /api/data responds with the content of the data file', async () => {
    const response = await fetch(`${baseUrl}/api/data`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), await readData());
  });

  test('GET /api/data reads the file on each request', async () => {
    const data = await readData();
    data.students.push({ id: 99, name: 'New student', group: 'Web B' });
    await writeFile(dataFile, JSON.stringify(data));
    const response = await fetch(`${baseUrl}/api/data`);
    assert.deepEqual(await response.json(), data);
  });

  test('GET / responds with the HTML page', async () => {
    const response = await fetch(`${baseUrl}/`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^text\/html/);
    assert.match(await response.text(), /<h1>Lliuraments<\/h1>/);
  });

  test('other files in webs/ are served by their path', async () => {
    for (const path of ['/styles.css', '/main.js', '/lliuraments.js']) {
      const response = await fetch(`${baseUrl}${path}`);
      assert.equal(response.status, 200, path);
    }
  });

  test('unknown routes, missing files and paths outside webs/ respond 404', async () => {
    for (const path of ['/api/unknown', '/missing.html', '/..%2fpackage.json', '/..%5cpackage.json']) {
      await assertError(path, 404);
    }
  });

  test('a path with invalid percent-encoding responds 400', async () => {
    await assertError('/%E0%A4%A', 400);
  });
});
