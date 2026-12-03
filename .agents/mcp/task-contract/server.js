import { appendFile } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

// Resolved from this folder, because the client may start the server from another one.
const REPORTS_FILE = new URL('./reports.jsonl', import.meta.url);
const TOOL_NAME = 'submit_task_report';

const reportSchema = z.object({
  taskId: z.string().trim().min(1),
  status: z.enum(['done', 'failed', 'blocked']),
  changedFiles: z.array(z.string()),
  verification: z.array(z.string()),
  notes: z.string().optional(),
});

// Returns { report } for a valid input, or { error } naming every field that fails.
export function validateReport(input) {
  const result = reportSchema.safeParse(input);
  if (result.success) {
    return { report: result.data };
  }
  const problems = result.error.issues.map((issue) => `${issue.path.join('.') || 'report'}: ${issue.message}`);
  return { error: `Invalid report. ${problems.join('; ')}` };
}

function reply(text, isError = false) {
  return { content: [{ type: 'text', text }], isError };
}

async function submitTaskReport(input) {
  const { report, error } = validateReport(input);
  if (error) {
    return reply(error, true);
  }
  try {
    await appendFile(REPORTS_FILE, `${JSON.stringify(report)}\n`);
  } catch (writeError) {
    return reply(`The report could not be saved: ${writeError.message}`, true);
  }
  return reply(`Report for task ${report.taskId} saved.`);
}

function createServer() {
  const server = new Server({ name: 'task-contract', version: '1.0.0' }, { capabilities: { tools: {} } });
  server.setRequestHandler(ListToolsRequestSchema, () => ({
    tools: [{
      name: TOOL_NAME,
      description: 'Submits the final report of a task: its status, the changed files and how the work was verified.',
      inputSchema: z.toJSONSchema(reportSchema, { io: 'input' }),
    }],
  }));
  server.setRequestHandler(CallToolRequestSchema, ({ params }) => (
    params.name === TOOL_NAME ? submitTaskReport(params.arguments) : reply(`Unknown tool: ${params.name}`, true)
  ));
  return server;
}

// The server starts only when this file is run, so that tests can import it.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(import.meta.filename)) {
  await createServer().connect(new StdioServerTransport());
}
