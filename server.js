import { readFile } from 'node:fs/promises';
import http from 'node:http';

const WEB_ROOT = `${import.meta.dirname}/webs`;
const DATA_FILE = `${import.meta.dirname}/data/lliuraments.json`;
const DEFAULT_PORT = 3000;

const CONTENT_TYPES = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
};
const JSON_TYPE = 'application/json; charset=utf-8';

function send(response, statusCode, contentType, body) {
  response.writeHead(statusCode, { 'Content-Type': contentType });
  response.end(body);
}

function sendJson(response, statusCode, value) {
  send(response, statusCode, JSON_TYPE, JSON.stringify(value));
}

function sendError(response, statusCode, message) {
  sendJson(response, statusCode, { error: message });
}

function decodePath(url) {
  try {
    return decodeURIComponent(url.split('?')[0]);
  } catch {
    return null;
  }
}

// Segments starting with a dot are rejected, so a path can never leave webs/.
function isSafePath(path) {
  return path.startsWith('/') && !path.split(/[/\\]/).some((segment) => segment.startsWith('.'));
}

async function serveFile(response, path) {
  const filePath = path === '/' ? '/index.html' : path;
  let content;
  try {
    content = await readFile(`${WEB_ROOT}${filePath}`);
  } catch {
    sendError(response, 404, 'Not found');
    return;
  }
  const extension = filePath.split('.').pop();
  send(response, 200, CONTENT_TYPES[extension] ?? 'application/octet-stream', content);
}

async function handleRequest(request, response, dataFile) {
  const path = decodePath(request.url);
  if (path === null) {
    sendError(response, 400, 'Invalid request path');
  } else if (request.method !== 'GET') {
    sendError(response, 404, 'Not found');
  } else if (path === '/api/data') {
    sendJson(response, 200, JSON.parse(await readFile(dataFile, 'utf8')));
  } else if (path.startsWith('/api/') || !isSafePath(path)) {
    sendError(response, 404, 'Not found');
  } else {
    await serveFile(response, path);
  }
}

export function createServer(dataFile) {
  return http.createServer((request, response) => {
    handleRequest(request, response, dataFile).catch(() => {
      sendError(response, 500, 'The data could not be read');
    });
  });
}

if (process.argv[1] === import.meta.filename) {
  createServer(DATA_FILE).listen(process.env.PORT || DEFAULT_PORT);
}
