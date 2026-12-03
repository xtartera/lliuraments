# task-contract

A small MCP server, over stdio, that records the reports of the tasks. It requires Node.js 20.11 or later.

## Tool: `submit_task_report`

| Field | Type | Required |
|---|---|---|
| `taskId` | non-empty string | yes |
| `status` | `"done"`, `"failed"` or `"blocked"` | yes |
| `changedFiles` | array of strings | yes |
| `verification` | array of strings | yes |
| `notes` | string | no |

A valid report is appended as one JSON line to `reports.jsonl`, in the folder of `server.js`, and the tool returns a success message. Otherwise it returns an error that names the failing fields, and nothing is written. `reports.jsonl` is ignored by git.

## Install and test

From the root of the repository:

```bash
npm --prefix .agents/mcp/task-contract install
npm --prefix .agents/mcp/task-contract test
```

## OpenCode

The server is registered in `opencode.json` as a local MCP server:

```json
"mcp": {
  "servers": {
    "task-contract": {
      "type": "local",
      "command": ["node", ".agents/mcp/task-contract/server.js"]
    }
  }
}
```
