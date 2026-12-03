import { TOOL_DEFINITIONS } from './tools.js';

// The environment is read inside the function, because app.js loads settings.env after the imports.
export async function callModel(messages) {
  const { OPENAI_BASE_URL, OPENAI_API_KEY, OPENAI_MODEL, TEMPERATURE, MAX_TOKENS } = process.env;
  if (!OPENAI_BASE_URL || !OPENAI_MODEL) {
    throw new Error('Missing configuration: set OPENAI_BASE_URL and OPENAI_MODEL in cli/settings.env');
  }

  const headers = { 'Content-Type': 'application/json' };
  if (OPENAI_API_KEY) {
    headers.Authorization = `Bearer ${OPENAI_API_KEY}`;
  }
  const body = {
    model: OPENAI_MODEL,
    messages,
    tools: TOOL_DEFINITIONS,
    tool_choice: 'auto',
    temperature: Number(TEMPERATURE),
    max_tokens: Number(MAX_TOKENS),
  };

  console.log('REQUEST SENT TO MODEL');
  console.log(JSON.stringify(body, null, 2));
  const response = await fetch(OPENAI_BASE_URL, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!response.ok) {
    throw new Error(`Model request failed with status ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  const { message } = data.choices[0];
  console.log('MODEL RESPONSE');
  console.log(JSON.stringify(message, null, 2));
  return message;
}
