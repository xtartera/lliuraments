import assert from 'node:assert/strict';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { createServer } from '../server.js';

describe('API', () => {
  let directory;
  let dataFile;
  let server;
  let baseUrl;

  before(async () => {
    directory = await mkdtemp(join(tmpdir(), 'lliuraments-'));
    dataFile = join(directory, 'data.json');
    await copyFile(new URL('../data/lliuraments.json', import.meta.url), dataFile);
    server = createServer(dataFile);
    await new Promise((resolve) => server.listen(0, resolve));
    baseUrl = `http://localhost:${server.address().port}`;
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
