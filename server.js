import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import {
  addDelivery,
  addPractice,
  addStudent,
  hasDelivery,
  isValidDelivery,
  isValidId,
  isValidPractice,
  isValidStudent,
  removeDelivery,
  removePractice,
  removeStudent,
  updatePractice,
  updateStudent,
} from './webs/lliuraments.js';

const WEB_ROOT = `${import.meta.dirname}/webs`;
const DATA_FILE = `${import.meta.dirname}/data/lliuraments.json`;
const DEFAULT_PORT = 3000;
const MAX_BODY_BYTES = 100_000;
const DELIVERY_PATH = /^\/api\/deliveries\/([^/]*)\/([^/]*)$/;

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

class RequestError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function requireValid(isValid) {
  if (!isValid) {
    throw new RequestError(400, 'Invalid data');
  }
}

function requireFound(data) {
  if (data === null) {
    throw new RequestError(404, 'Not found');
  }
  return data;
}

// Each write route receives the current data and the request body, and returns the new data.
const WRITE_ROUTES = {
  'POST /api/students': (data, body) => {
    requireValid(isValidStudent(body));
    return addStudent(data, body);
  },
  'PUT /api/students': (data, body) => {
    requireValid(isValidId(body.id) && isValidStudent(body));
    return requireFound(updateStudent(data, body));
  },
  'DELETE /api/students': (data, body) => {
    requireValid(isValidId(body.id));
    return requireFound(removeStudent(data, body.id));
  },
  'POST /api/practices': (data, body) => {
    requireValid(isValidPractice(body));
    return addPractice(data, body);
  },
  'PUT /api/practices': (data, body) => {
    requireValid(isValidId(body.id) && isValidPractice(body));
    return requireFound(updatePractice(data, body));
  },
  'DELETE /api/practices': (data, body) => {
    requireValid(isValidId(body.id));
    return requireFound(removePractice(data, body.id));
  },
  'POST /api/deliveries': (data, body) => {
    requireValid(isValidDelivery(body) && !hasDelivery(data, body.studentId, body.practiceId));
    return requireFound(addDelivery(data, body));
  },
};

function toId(text) {
  return /^\d+$/.test(text) ? Number(text) : null;
}

// Returns the change that a request asks for, or null if it is not a write route.
async function findChange(request, path) {
  const route = `${request.method} ${path}`;
  if (Object.hasOwn(WRITE_ROUTES, route)) {
    const body = parseObject(await readBody(request));
    return (data) => WRITE_ROUTES[route](data, body);
  }
  const match = request.method === 'DELETE' && DELIVERY_PATH.exec(path);
  if (match) {
    const [studentId, practiceId] = match.slice(1).map(toId);
    requireValid(isValidId(studentId) && isValidId(practiceId));
    return (data) => requireFound(removeDelivery(data, studentId, practiceId));
  }
  return null;
}

// An oversized body is read to the end, so that the client can receive the error response.
async function readBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= MAX_BODY_BYTES) {
      chunks.push(chunk);
    }
  }
  if (size > MAX_BODY_BYTES) {
    throw new RequestError(400, 'Request body too large');
  }
  return Buffer.concat(chunks).toString('utf8');
}

function parseObject(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new RequestError(400, 'Malformed JSON');
  }
  requireValid(typeof value === 'object' && value !== null && !Array.isArray(value));
  return value;
}

// Reading and saving are synchronous, so two requests cannot overwrite each other's changes.
function changeData(dataFile, change) {
  const data = change(JSON.parse(readFileSync(dataFile, 'utf8')));
  const temporaryFile = `${dataFile}.tmp`;
  writeFileSync(temporaryFile, `${JSON.stringify(data, null, 2)}\n`);
  renameSync(temporaryFile, dataFile);
  return data;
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
    return;
  }
  const change = await findChange(request, path);
  if (change) {
    sendJson(response, 200, changeData(dataFile, change));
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
    handleRequest(request, response, dataFile).catch((error) => {
      if (error instanceof RequestError) {
        sendError(response, error.statusCode, error.message);
      } else {
        sendError(response, 500, 'The request could not be completed');
      }
    });
  });
}

if (process.argv[1] === import.meta.filename) {
  createServer(DATA_FILE).listen(process.env.PORT || DEFAULT_PORT);
}
