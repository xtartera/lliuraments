import { readFileSync } from 'node:fs';
import { callModel } from './llm.js';
import { TOOLS } from './tools.js';

const SETTINGS_FILE = new URL('../settings.env', import.meta.url);

const MAX_MODEL_CALLS = 5;

const SYSTEM_MESSAGE = {
  role: 'system',
  content: 'You are an assistant for a teacher using a command-line tool about assignment deliveries. The user may write in Catalan, Spanish, or English. Always answer in the same language as the user. You cannot access the data directly. You can only request the available functions. Use function calling when you need information about students, their deliveries or their pending assignments. Never invent data.',
};

// Reads the VARIABLE=value lines of cli/settings.env into process.env.
function loadEnvSettings() {
  for (const rawLine of readFileSync(SETTINGS_FILE, 'utf8').split('\n')) {
    const line = rawLine.trim();
    const separator = line.indexOf('=');
    if (line.startsWith('#') || separator === -1) {
      continue;
    }
    const name = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();
    process.env[name] = value.replace(/^(["'])(.*)\1$/, '$2');
  }
}

function executeToolCall({ name, arguments: text }) {
  let args;
  try {
    args = JSON.parse(text);
  } catch {
    return { error: 'invalid JSON arguments' };
  }
  return Object.hasOwn(TOOLS, name) ? TOOLS[name](args) : { error: 'unknown function' };
}

const question = process.argv.slice(2).join(' ');
if (question.trim() === '') {
  console.error('Usage: npm start -- "question"');
  process.exit(1);
}

const messages = [SYSTEM_MESSAGE, { role: 'user', content: question }];

loadEnvSettings();
console.log('Lliuraments CLI');
console.log('USER MESSAGE');
console.log(question);

let finalMessage = null;
for (let modelCalls = 0; modelCalls < MAX_MODEL_CALLS; modelCalls += 1) {
  const message = await callModel(messages);
  if (!message.tool_calls?.length) {
    finalMessage = message;
    break;
  }
  messages.push(message);
  for (const toolCall of message.tool_calls) {
    console.log('TOOL CALL DETECTED');
    console.log(toolCall.function.name, toolCall.function.arguments);
    const result = executeToolCall(toolCall.function);
    console.log('FUNCTION EXECUTED');
    console.log(JSON.stringify(result, null, 2));
    const toolMessage = { role: 'tool', tool_call_id: toolCall.id, content: JSON.stringify(result) };
    messages.push(toolMessage);
    console.log('TOOL RESULT SENT BACK TO MODEL');
    console.log(JSON.stringify(toolMessage, null, 2));
  }
}

if (finalMessage) {
  console.log('FINAL MODEL RESPONSE');
  console.log(finalMessage.content);
} else {
  console.error(`Error: no final answer after ${MAX_MODEL_CALLS} model calls`);
  process.exitCode = 1;
}
