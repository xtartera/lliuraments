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
